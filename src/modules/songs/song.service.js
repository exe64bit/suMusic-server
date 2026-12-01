import Song from "../../models/song.model.js";
import ApiError from "../../utils/ApiError.js";
import {
  deleteFile,
  uploadAudio,
  uploadCover,
} from "../../services/imagekit.service.js";

const SORT_OPTIONS = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  title: { title: 1, createdAt: -1, _id: -1 },
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function cleanupUploadedFiles(fileIds) {
  const validIds = fileIds.filter(Boolean);
  if (validIds.length === 0) {
    return;
  }

  const results = await Promise.allSettled(validIds.map((fileId) => deleteFile(fileId)));
  const failures = results
    .map((result, index) => ({ result, fileId: validIds[index] }))
    .filter((item) => item.result.status === "rejected");

  if (failures.length > 0) {
    const failedIds = failures.map((item) => item.fileId).join(", ");
    console.error(`Cleanup failed for ImageKit file(s): ${failedIds}`);
  }
}

export async function createSong({ ownerId, metadata, audioFile, coverFile }) {
  const uploadedAudio = await uploadAudio({
    buffer: audioFile.buffer,
    fileName: audioFile.originalname,
    mimeType: audioFile.mimetype,
  });

  let uploadedCover = null;
  if (coverFile) {
    try {
      uploadedCover = await uploadCover({
        buffer: coverFile.buffer,
        fileName: coverFile.originalname,
        mimeType: coverFile.mimetype,
      });
    } catch (coverError) {
      await cleanupUploadedFiles([uploadedAudio.fileId]);
      throw coverError;
    }
  }

  try {
    const song = await Song.create({
      title: metadata.title,
      artist: metadata.artist,
      album: metadata.album,
      duration: metadata.duration,
      audioUrl: uploadedAudio.url,
      audioFileId: uploadedAudio.fileId,
      coverImageUrl: uploadedCover?.url ?? null,
      coverImageFileId: uploadedCover?.fileId ?? null,
      owner: ownerId,
    });

    return song;
  } catch (dbError) {
    await cleanupUploadedFiles([uploadedAudio.fileId, uploadedCover?.fileId]);
    throw dbError;
  }
}

export async function listUserSongs({ ownerId, page, limit, search, sort }) {
  const filter = { owner: ownerId };

  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ title: pattern }, { artist: pattern }];
  }

  const sortOrder = SORT_OPTIONS[sort] || SORT_OPTIONS.newest;
  const skip = (page - 1) * limit;

  const [songs, total] = await Promise.all([
    Song.find(filter).sort(sortOrder).skip(skip).limit(limit).lean(),
    Song.countDocuments(filter),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    songs: songs.map(({ __v, ...rest }) => rest),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1 && totalPages > 0,
    },
  };
}

export async function getUserSongById({ ownerId, songId }) {
  const song = await Song.findById(songId);
  if (!song) {
    throw new ApiError(404, "Song not found");
  }

  if (song.owner.toString() !== ownerId.toString()) {
    throw new ApiError(403, "You do not have permission to access this song");
  }

  return song;
}

export async function updateUserSong({ ownerId, songId, updates }) {
  const song = await getUserSongById({ ownerId, songId });

  if (updates.title !== undefined) {
    song.title = updates.title;
  }
  if (updates.artist !== undefined) {
    song.artist = updates.artist;
  }
  if (updates.album !== undefined) {
    song.album = updates.album;
  }

  await song.save();
  return song;
}

async function deleteFileForSongRemoval(fileId) {
  try {
    await deleteFile(fileId);
  } catch (error) {
    // A 404 from ImageKit indicates the file is already absent (e.g., partial retry).
    if (error instanceof ApiError && error.statusCode === 404) {
      return;
    }
    throw error;
  }
}

export async function deleteUserSong({ ownerId, songId }) {
  const song = await getUserSongById({ ownerId, songId });

  const fileIdsToDelete = [song.audioFileId];
  if (song.coverImageFileId) {
    fileIdsToDelete.push(song.coverImageFileId);
  }

  const deletionFailures = [];
  for (const fileId of fileIdsToDelete) {
    try {
      await deleteFileForSongRemoval(fileId);
    } catch (error) {
      deletionFailures.push({
        fileId,
        message: error.message || "ImageKit deletion failed",
      });
    }
  }

  if (deletionFailures.length > 0) {
    throw new ApiError(
      502,
      "Failed to delete associated media files from ImageKit; song record preserved for retry",
      deletionFailures
    );
  }

  await song.deleteOne();

  return {
    id: song._id.toString(),
    title: song.title,
  };
}
