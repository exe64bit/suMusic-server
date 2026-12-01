import ApiResponse from "../../utils/ApiResponse.js";
import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  getClearCookieOptions,
  getCurrentUser,
  loginUser,
  registerUser,
} from "./auth.service.js";

export async function register(req, res) {
  const { user, token } = await registerUser(req.body);

  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

  return res
    .status(201)
    .json(new ApiResponse(201, { user }, "User registered successfully"));
}

export async function login(req, res) {
  const { user, token } = await loginUser(req.body);

  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

  return res
    .status(200)
    .json(new ApiResponse(200, { user }, "Logged in successfully"));
}

export async function logout(_req, res) {
  res.clearCookie(AUTH_COOKIE_NAME, getClearCookieOptions());

  return res
    .status(200)
    .json(new ApiResponse(200, null, "Logged out successfully"));
}

export async function getMe(req, res) {
  const user = await getCurrentUser(req.user._id);

  return res
    .status(200)
    .json(new ApiResponse(200, { user }, "Current user fetched successfully"));
}
