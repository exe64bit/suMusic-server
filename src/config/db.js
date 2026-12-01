import mongoose from "mongoose";
import env from "./env.js";

export async function connectDB() {
  const connection = await mongoose.connect(env.MONGODB_URI);
  console.info(`MongoDB connected: ${connection.connection.host}`);
  return connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.info("MongoDB connection closed");
  }
}

export function getDBStatus() {
  const states = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };
  return states[mongoose.connection.readyState] ?? "unknown";
}
