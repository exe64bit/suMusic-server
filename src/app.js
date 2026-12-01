import fs from "node:fs";
import path from "node:path";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import env from "./config/env.js";
import { getDBStatus } from "./config/db.js";
import ApiError from "./utils/ApiError.js";
import ApiResponse from "./utils/ApiResponse.js";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware.js";
import authRouter from "./modules/auth/auth.routes.js";
import songRouter from "./modules/songs/song.routes.js";

const app = express();
app.set("trust proxy", 1);

const allowedOrigins = env.CLIENT_URL.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const clientDistPath = path.resolve(import.meta.dirname, "dist");
const clientIndexPath = path.join(clientDistPath, "index.html");

const isProduction = env.NODE_ENV === "production";

app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const durationMs = Date.now() - start;
    console.info(`${req.method} ${req.originalUrl} ${res.statusCode} - ${durationMs}ms`);
  });
  next();
});

app.use(
  helmet({
    hsts: isProduction ? undefined : false,
    crossOriginOpenerPolicy: isProduction ? { policy: "same-origin" } : false,
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "blob:", env.IMAGEKIT_URL_ENDPOINT, "https://ik.imagekit.io"],
        mediaSrc: ["'self'", "blob:", env.IMAGEKIT_URL_ENDPOINT, "https://ik.imagekit.io"],
        connectSrc: ["'self'", env.IMAGEKIT_URL_ENDPOINT, "https://ik.imagekit.io"],
        upgradeInsecureRequests: null,
      },
    },
  })
);

app.use("/api", (req, res, next) => {
  const host = req.get("host");
  const sameOrigin = host ? `${req.protocol}://${host}` : null;

  return cors({
    origin(origin, callback) {
      if (!origin || origin === sameOrigin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new ApiError(403, "Origin not allowed by CORS"));
    },
    credentials: true,
  })(req, res, next);
});

app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(cookieParser());

app.get("/api/v1/health", (_req, res) => {
  const dbStatus = getDBStatus();
  const isHealthy = dbStatus === "connected";
  const statusCode = isHealthy ? 200 : 503;

  return res.status(statusCode).json(
    new ApiResponse(
      statusCode,
      {
        status: isHealthy ? "ok" : "degraded",
        environment: env.NODE_ENV,
        database: dbStatus,
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
      },
      isHealthy ? "Service is healthy" : "Service is degraded"
    )
  );
});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/songs", songRouter);
app.use("/api", notFoundHandler);

if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));

  app.get("/{*splat}", (_req, res, next) => {
    if (fs.existsSync(clientIndexPath)) {
      return res.sendFile(clientIndexPath);
    }
    return next();
  });
}

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
