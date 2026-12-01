import jwt from "jsonwebtoken";
import env from "../../config/env.js";
import User from "../../models/user.model.js";
import ApiError from "../../utils/ApiError.js";

export const AUTH_COOKIE_NAME = "token";

const DURATION_UNITS_MS = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

function parseDurationToMs(duration) {
  if (typeof duration === "number" && Number.isFinite(duration)) {
    return duration * 1000;
  }
  const match = /^(\d+)([smhd])$/i.exec(String(duration).trim());
  if (!match) {
    return 7 * 24 * 60 * 60 * 1000;
  }
  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  return value * DURATION_UNITS_MS[unit];
}

function toSafeUser(user) {
  return {
    id: user._id.toString(),
    username: user.username,
    email: user.email,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function signAuthToken(userId) {
  return jwt.sign({ sub: userId.toString() }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

export function getAuthCookieOptions() {
  const isProduction = env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
    maxAge: parseDurationToMs(env.JWT_EXPIRES_IN),
  };
}

export function getClearCookieOptions() {
  const isProduction = env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
  };
}

export async function registerUser({ username, email, password }) {
  const existingUser = await User.findOne({ email }).select("_id").lean();
  if (existingUser) {
    throw new ApiError(409, "An account with this email already exists");
  }

  const user = await User.create({ username, email, password });
  const token = signAuthToken(user._id);

  return {
    user: toSafeUser(user),
    token,
  };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid email or password");
  }

  const token = signAuthToken(user._id);

  return {
    user: toSafeUser(user),
    token,
  };
}

export async function getCurrentUser(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, "User not found");
  }
  return toSafeUser(user);
}
