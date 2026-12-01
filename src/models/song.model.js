import mongoose from "mongoose";

const songSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Song title is required"],
      trim: true,
      maxlength: [150, "Song title cannot exceed 150 characters"],
    },
    artist: {
      type: String,
      default: "Unknown Artist",
      trim: true,
      maxlength: [120, "Artist name cannot exceed 120 characters"],
    },
    album: {
      type: String,
      default: "Unknown Album",
      trim: true,
      maxlength: [120, "Album name cannot exceed 120 characters"],
    },
    duration: {
      type: Number,
      default: 0,
      min: [0, "Duration cannot be negative"],
    },
    audioUrl: {
      type: String,
      required: [true, "Audio URL is required"],
    },
    audioFileId: {
      type: String,
      required: [true, "Audio file ID is required"],
    },
    coverImageUrl: {
      type: String,
      default: null,
    },
    coverImageFileId: {
      type: String,
      default: null,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Song owner is required"],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

songSchema.index({ owner: 1, createdAt: -1 });
songSchema.index({ owner: 1, title: 1 });

const Song = mongoose.model("Song", songSchema);

export default Song;
