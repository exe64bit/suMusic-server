import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import { uploadSongFiles } from "../../middleware/upload.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import {
  createSongSchema,
  listSongsQuerySchema,
  songIdParamSchema,
  updateSongSchema,
} from "./song.validation.js";
import {
  deleteSong,
  getSong,
  listSongs,
  updateSong,
  uploadSong,
} from "./song.controller.js";

const songRouter = Router();

songRouter.use(authenticate);

songRouter.post("/", uploadSongFiles, validate(createSongSchema), uploadSong);
songRouter.get("/", validate(listSongsQuerySchema), listSongs);
songRouter.get("/:songId", validate(songIdParamSchema), getSong);
songRouter.patch("/:songId", validate(updateSongSchema), updateSong);
songRouter.delete("/:songId", validate(songIdParamSchema), deleteSong);

export default songRouter;
