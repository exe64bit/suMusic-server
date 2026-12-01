import { z } from "zod";

export const registerSchema = {
  body: z.object({
    username: z
      .string({ error: "Username must be a string" })
      .trim()
      .min(3, "Username must be at least 3 characters")
      .max(30, "Username cannot exceed 30 characters"),
    email: z
      .string({ error: "Email must be a string" })
      .trim()
      .email("Please provide a valid email address")
      .transform((value) => value.toLowerCase()),
    password: z
      .string({ error: "Password must be a string" })
      .min(8, "Password must be at least 8 characters")
      .max(72, "Password cannot exceed 72 characters"),
  }),
};

export const loginSchema = {
  body: z.object({
    email: z
      .string({ error: "Email must be a string" })
      .trim()
      .email("Please provide a valid email address")
      .transform((value) => value.toLowerCase()),
    password: z
      .string({ error: "Password must be a string" })
      .min(1, "Password is required"),
  }),
};
