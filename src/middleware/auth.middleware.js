import jwt from "jsonwebtoken";
import env from "../config/env.js";
import User from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";
import { AUTH_COOKIE_NAME } from "../modules/auth/auth.service.js";

export async function authenticate(req, _res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) {
      throw new ApiError(401, "Authentication required");
    }

    const decoded = jwt.verify(token, env.JWT_SECRET);
    const userId = decoded?.sub;
    if (!userId) {
      throw new ApiError(401, "Invalid authentication token");
    }

    const user = await User.findById(userId).select("_id").lean();
    if (!user) {
      throw new ApiError(401, "User associated with this token no longer exists");
    }

    req.user = {
      _id: user._id,
      id: user._id.toString(),
    };

    next();
  } catch (error) {
    next(error);
  }
}
