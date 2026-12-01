import { APIError, toFile } from "@imagekit/nodejs";
import imagekit from "../config/imagekit.js";
import ApiError from "../utils/ApiError.js";

const FOLDERS = {
  AUDIO: "/audio",
  COVERS: "/covers",
};

function sanitizeFileName(fileName, fallbackName) {
  const rawName = (fileName || fallbackName).trim();
  const sanitized = rawName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return sanitized || fallbackName;
}

function toStorageError(error, action) {
  if (error instanceof ApiError) {
    return error;
  }

  if (error instanceof APIError) {
    const statusCode =
      typeof error.status === "number" && error.status >= 400 && error.status < 500
        ? error.status
        : 502;
    return new ApiError(statusCode, `ImageKit ${action} failed: ${error.message}`);
  }

  return new ApiError(502, `ImageKit ${action} failed`);
}

async function uploadToFolder({ buffer, fileName, mimeType, folder }) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new ApiError(400, "Cannot upload an empty file buffer");
  }

  const safeName = sanitizeFileName(fileName, "upload");

  try {
    const uploadable = await toFile(buffer, safeName, mimeType ? { type: mimeType } : undefined);
    const result = await imagekit.files.upload({
      file: uploadable,
      fileName: safeName,
      folder,
      useUniqueFileName: true,
      isPrivateFile: false,
    });

    if (!result?.url || !result?.fileId) {
      throw new ApiError(502, "ImageKit upload response did not include file URL or fileId");
    }

    return {
      url: result.url,
      fileId: result.fileId,
      name: result.name,
      filePath: result.filePath,
      size: result.size,
    };
  } catch (error) {
    throw toStorageError(error, "upload");
  }
}

export async function uploadAudio({ buffer, fileName, mimeType }) {
  return uploadToFolder({
    buffer,
    fileName: fileName || "audio-track.mp3",
    mimeType,
    folder: FOLDERS.AUDIO,
  });
}

export async function uploadCover({ buffer, fileName, mimeType }) {
  return uploadToFolder({
    buffer,
    fileName: fileName || "cover-art.jpg",
    mimeType,
    folder: FOLDERS.COVERS,
  });
}

export async function deleteFile(fileId) {
  if (!fileId || typeof fileId !== "string") {
    throw new ApiError(400, "Valid ImageKit fileId is required for deletion");
  }

  try {
    await imagekit.files.delete(fileId);
  } catch (error) {
    throw toStorageError(error, `delete (${fileId})`);
  }
}
