import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  CORS_ORIGIN: z.string().optional(),
  DATABASE_URL: z.string().min(1).optional(),
  JWT_SECRET: z.string().min(16).optional(),
});

const parsed = envSchema.parse(process.env);

export const env = {
  ...parsed,
  ALLOWED_ORIGINS: parsed.CORS_ORIGIN
    ? parsed.CORS_ORIGIN.split(",")
        .map((origin) => origin.trim())
        .filter(Boolean)
    : ["http://localhost:5173"],
};
