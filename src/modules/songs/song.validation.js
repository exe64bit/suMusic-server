import { z } from "zod";

const objectIdSchema = z
  .string({ error: "Song ID is required" })
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid song ID format");

const emptyToUndefined = (value) => {
  if (typeof value === "string" && value.trim() === "") {
    return undefined;
  }
  return value;
};

export const songIdParamSchema = {
  params: z.object({
    songId: objectIdSchema,
  }),
};

export const createSongSchema = {
  body: z.object({
    title: z
      .string({ error: "Song title is required" })
      .trim()
      .min(1, "Song title is required")
      .max(150, "Song title cannot exceed 150 characters"),
    artist: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .trim()
        .min(1, "Artist name cannot be empty")
        .max(120, "Artist name cannot exceed 120 characters")
        .optional()
    ),
    album: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .trim()
        .min(1, "Album name cannot be empty")
        .max(120, "Album name cannot exceed 120 characters")
        .optional()
    ),
    duration: z.preprocess(
      emptyToUndefined,
      z.coerce
        .number({ error: "Duration must be a number" })
        .min(0, "Duration cannot be negative")
        .optional()
    ),
  }),
};

export const listSongsQuerySchema = {
  query: z.object({
    page: z.coerce.number().int().min(1, "Page must be at least 1").default(1),
    limit: z.coerce
      .number()
      .int()
      .min(1, "Limit must be at least 1")
      .max(50, "Limit cannot exceed 50")
      .default(10),
    search: z.string().trim().max(100, "Search query cannot exceed 100 characters").optional(),
    sort: z.enum(["newest", "oldest", "title"]).default("newest"),
  }),
};

export const updateSongSchema = {
  params: z.object({
    songId: objectIdSchema,
  }),
  body: z
    .object({
      title: z
        .string()
        .trim()
        .min(1, "Song title cannot be empty")
        .max(150, "Song title cannot exceed 150 characters")
        .optional(),
      artist: z
        .string()
        .trim()
        .min(1, "Artist name cannot be empty")
        .max(120, "Artist name cannot exceed 120 characters")
        .optional(),
      album: z
        .string()
        .trim()
        .min(1, "Album name cannot be empty")
        .max(120, "Album name cannot exceed 120 characters")
        .optional(),
    })
    .strict()
    .refine(
      (data) =>
        data.title !== undefined || data.artist !== undefined || data.album !== undefined,
      "At least one updatable field (title, artist, or album) must be provided"
    ),
};
