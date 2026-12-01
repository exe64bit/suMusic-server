import { ZodError } from "zod";
import mongoose from "mongoose";
import ApiError from "../utils/ApiError.js";
import env from "../config/env.js";

export function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

function normalizeError(err) {
  if (err instanceof ApiError) {
    return err;
  }

  if (err instanceof ZodError) {
    const errors = err.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    return new ApiError(400, "Validation failed", errors);
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    return new ApiError(400, "Database validation failed", errors);
  }

  if (err instanceof mongoose.Error.CastError) {
    return new ApiError(400, `Invalid ${err.path}: ${err.value}`);
  }

  if (err?.code === 11000) {
    const duplicateFields = Object.keys(err.keyPattern || err.keyValue || {});
    const fieldLabel = duplicateFields.length > 0 ? duplicateFields.join(", ") : "field";
    return new ApiError(409, `Duplicate value for ${fieldLabel}`, [
      { field: fieldLabel, message: `An account or record with this ${fieldLabel} already exists` },
    ]);
  }

  if (err?.name === "MulterError") {
    const statusCode = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    return new ApiError(statusCode, err.message);
  }

  if (err?.name === "JsonWebTokenError" || err?.name === "TokenExpiredError") {
    return new ApiError(401, "Invalid or expired authentication token");
  }

  const statusCode =
    Number.isInteger(err?.statusCode) && err.statusCode >= 400 && err.statusCode < 600
      ? err.statusCode
      : 500;

  const message =
    statusCode >= 500 && env.NODE_ENV === "production"
      ? "Internal server error"
      : err?.message || "Internal server error";

  return new ApiError(statusCode, message);
}

export function errorHandler(err, req, res, _next) {
  const apiError = normalizeError(err);

  if (apiError.statusCode >= 500) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl} -> ${apiError.statusCode}: ${err?.message}`);
    if (env.NODE_ENV === "development" && err?.stack) {
      console.error(err.stack);
    }
  }

  const payload = {
    success: false,
    message: apiError.message,
    errors: apiError.errors,
  };

  if (env.NODE_ENV === "development" && apiError.statusCode >= 500 && err?.stack) {
    payload.stack = err.stack;
  }

  return res.status(apiError.statusCode).json(payload);
}
