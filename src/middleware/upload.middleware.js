import path from "node:path";
import multer from "multer";
import env from "../config/env.js";
import ApiError from "../utils/ApiError.js";

const BYTES_PER_MB = 1024 * 1024;
const MAX_AUDIO_BYTES = Math.floor(env.MAX_AUDIO_SIZE_MB * BYTES_PER_MB);
const MAX_COVER_BYTES = Math.floor(env.MAX_COVER_SIZE_MB * BYTES_PER_MB);

const AUDIO_RULES = {
  mp3: {
    extensions: new Set([".mp3"]),
    mimes: new Set(["audio/mpeg", "audio/mp3"]),
    matchesSignature(buf) {
      if (buf.length < 3) return false;
      const hasId3 = buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33;
      const hasMpegSync = buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0;
      return hasId3 || hasMpegSync;
    },
  },
  wav: {
    extensions: new Set([".wav"]),
    mimes: new Set(["audio/wav", "audio/x-wav", "audio/wave"]),
    matchesSignature(buf) {
      return (
        buf.length >= 12 &&
        buf.subarray(0, 4).toString("ascii") === "RIFF" &&
        buf.subarray(8, 12).toString("ascii") === "WAVE"
      );
    },
  },
  m4a: {
    extensions: new Set([".m4a"]),
    mimes: new Set(["audio/mp4", "audio/x-m4a", "audio/m4a"]),
    matchesSignature(buf) {
      return buf.length >= 8 && buf.subarray(4, 8).toString("ascii") === "ftyp";
    },
  },
  flac: {
    extensions: new Set([".flac"]),
    mimes: new Set(["audio/flac", "audio/x-flac"]),
    matchesSignature(buf) {
      return buf.length >= 4 && buf.subarray(0, 4).toString("ascii") === "fLaC";
    },
  },
};

const COVER_RULES = {
  jpeg: {
    extensions: new Set([".jpg", ".jpeg"]),
    mimes: new Set(["image/jpeg"]),
    matchesSignature(buf) {
      return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    },
  },
  png: {
    extensions: new Set([".png"]),
    mimes: new Set(["image/png"]),
    matchesSignature(buf) {
      return (
        buf.length >= 8 &&
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a
      );
    },
  },
  webp: {
    extensions: new Set([".webp"]),
    mimes: new Set(["image/webp"]),
    matchesSignature(buf) {
      return (
        buf.length >= 12 &&
        buf.subarray(0, 4).toString("ascii") === "RIFF" &&
        buf.subarray(8, 12).toString("ascii") === "WEBP"
      );
    },
  },
};

function findMatchingRule(rules, file) {
  const ext = path.extname(file.originalname || "").toLowerCase();
  const mime = (file.mimetype || "").toLowerCase();

  for (const [format, rule] of Object.entries(rules)) {
    if (rule.extensions.has(ext) && rule.mimes.has(mime)) {
      return { format, rule };
    }
  }
  return null;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: Math.max(MAX_AUDIO_BYTES, MAX_COVER_BYTES),
    files: 2,
  },
  fileFilter(_req, file, callback) {
    if (file.fieldname === "audio") {
      if (!findMatchingRule(AUDIO_RULES, file)) {
        return callback(
          new ApiError(
            400,
            "Invalid audio file. Supported formats: MP3, WAV, M4A, FLAC with matching MIME type and extension"
          )
        );
      }
      return callback(null, true);
    }

    if (file.fieldname === "cover") {
      if (!findMatchingRule(COVER_RULES, file)) {
        return callback(
          new ApiError(
            400,
            "Invalid cover image. Supported formats: JPEG, PNG, WebP with matching MIME type and extension"
          )
        );
      }
      return callback(null, true);
    }

    return callback(new ApiError(400, `Unexpected upload field: ${file.fieldname}`));
  },
});

const multerFields = upload.fields([
  { name: "audio", maxCount: 1 },
  { name: "cover", maxCount: 1 },
]);

function validateFileBuffer({ file, rules, maxBytes, label }) {
  if (!file.buffer || file.buffer.length === 0) {
    throw new ApiError(400, `${label} file cannot be empty`);
  }

  if (file.size > maxBytes) {
    const limitMb = Math.round((maxBytes / BYTES_PER_MB) * 100) / 100;
    throw new ApiError(413, `${label} exceeds maximum allowed size of ${limitMb}MB`);
  }

  const matched = findMatchingRule(rules, file);
  if (!matched || !matched.rule.matchesSignature(file.buffer)) {
    throw new ApiError(
      400,
      `${label} file content does not match a valid ${matched ? matched.format.toUpperCase() : "supported"} file signature`
    );
  }
}

export function uploadSongFiles(req, res, next) {
  multerFields(req, res, (err) => {
    if (err) {
      return next(err);
    }

    try {
      const audioFile = req.files?.audio?.[0];
      if (!audioFile) {
        throw new ApiError(400, "Audio file is required");
      }

      validateFileBuffer({
        file: audioFile,
        rules: AUDIO_RULES,
        maxBytes: MAX_AUDIO_BYTES,
        label: "Audio",
      });

      const coverFile = req.files?.cover?.[0];
      if (coverFile) {
        validateFileBuffer({
          file: coverFile,
          rules: COVER_RULES,
          maxBytes: MAX_COVER_BYTES,
          label: "Cover image",
        });
      }

      req.uploadedFiles = {
        audio: audioFile,
        cover: coverFile || null,
      };

      return next();
    } catch (validationErr) {
      return next(validationErr);
    }
  });
}
