import ApiResponse from "../../utils/ApiResponse.js";
import {
  createSong,
  deleteUserSong,
  getUserSongById,
  listUserSongs,
  updateUserSong,
} from "./song.service.js";

export async function uploadSong(req, res) {
  const song = await createSong({
    ownerId: req.user._id,
    metadata: req.body,
    audioFile: req.uploadedFiles.audio,
    coverFile: req.uploadedFiles.cover,
  });

  return res
    .status(201)
    .json(new ApiResponse(201, { song }, "Song uploaded successfully"));
}

export async function listSongs(req, res) {
  const result = await listUserSongs({
    ownerId: req.user._id,
    ...req.validated.query,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, result, "Songs fetched successfully"));
}

export async function getSong(req, res) {
  const song = await getUserSongById({
    ownerId: req.user._id,
    songId: req.validated.params.songId,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, { song }, "Song fetched successfully"));
}

export async function updateSong(req, res) {
  const song = await updateUserSong({
    ownerId: req.user._id,
    songId: req.validated.params.songId,
    updates: req.body,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, { song }, "Song updated successfully"));
}

export async function deleteSong(req, res) {
  const deleted = await deleteUserSong({
    ownerId: req.user._id,
    songId: req.validated.params.songId,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, deleted, "Song deleted successfully"));
}
