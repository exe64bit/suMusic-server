import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

const envPath = path.resolve(import.meta.dirname, "../../.env");
dotenv.config({ path: envPath });

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  MONGODB_URI: z.string().trim().min(1, "MONGODB_URI is required"),
  JWT_SECRET: z.string().trim().min(1, "JWT_SECRET is required"),
  JWT_EXPIRES_IN: z.string().trim().min(1).default("7d"),
  IMAGEKIT_PUBLIC_KEY: z.string().trim().min(1, "IMAGEKIT_PUBLIC_KEY is required"),
  IMAGEKIT_PRIVATE_KEY: z.string().trim().min(1, "IMAGEKIT_PRIVATE_KEY is required"),
  IMAGEKIT_URL_ENDPOINT: z.string().trim().url("IMAGEKIT_URL_ENDPOINT must be a valid URL"),
  CLIENT_URL: z.string().trim().min(1).default("http://localhost:5173"),
  MAX_AUDIO_SIZE_MB: z.coerce.number().positive().default(25),
  MAX_COVER_SIZE_MB: z.coerce.number().positive().default(5),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const issues = parsedEnv.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  console.error(`Environment validation failed: ${issues}`);
  process.exit(1);
}

const env = Object.freeze(parsedEnv.data);

export default env;
