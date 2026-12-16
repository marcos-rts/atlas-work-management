import dotenv from "dotenv";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { existsSync, readFileSync } from "node:fs";
import { z } from "zod";

if (process.env.NODE_ENV !== "test") {
  dotenv.config({ path: "backend/.env" });
  dotenv.config();
}

const configPath = resolve(
  process.env.ATLAS_CONFIG_PATH || join(homedir(), ".atlas", "config.cfg"),
);

if (process.env.NODE_ENV !== "test" && existsSync(configPath)) {
  const savedConfig = JSON.parse(readFileSync(configPath, "utf8")) as Record<string, unknown>;
  for (const key of [
    "DATABASE_URL",
    "JWT_SECRET",
    "CORS_ORIGIN",
    "SESSION_COOKIE_NAME",
    "ACCESS_TOKEN_TTL",
    "RESEND_API_KEY",
    "MAIL_FROM",
    "PUBLIC_APP_URL",
    "GITHUB_APP_CLIENT_ID",
    "GITHUB_APP_CLIENT_SECRET",
    "GITHUB_APP_REDIRECT_URI",
    "GITHUB_APP_PRIVATE_KEY",
    "GITHUB_ISSUE_SYNC_MODE",
    "GITHUB_WEBHOOK_SECRET",
  ]) {
    const value = savedConfig[key];
    if (process.env[key] === undefined && typeof value === "string") {
      process.env[key] = value;
    }
  }
}

export const githubIssueSyncModeSchema = z.enum(["webhook", "polling"]);

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  CORS_ORIGIN: z.string().optional(),
  DATABASE_URL: z.string().min(1).optional(),
  JWT_SECRET: z.string().min(16).optional(),
  SESSION_COOKIE_NAME: z.string().default("atlas_session"),
  ACCESS_TOKEN_TTL: z.string().default("7d"),
  RESEND_API_KEY: z.string().optional(),
  MAIL_FROM: z.string().optional(),
  PUBLIC_APP_URL: z.string().url().optional(),
  GITHUB_APP_CLIENT_ID: z.string().trim().min(1).optional(),
  GITHUB_APP_CLIENT_SECRET: z.string().trim().min(1).optional(),
  GITHUB_APP_REDIRECT_URI: z.string().url().optional(),
  GITHUB_APP_PRIVATE_KEY: z.string().trim().max(16_384).optional(),
  GITHUB_ISSUE_SYNC_MODE: githubIssueSyncModeSchema.default("webhook"),
  GITHUB_WEBHOOK_SECRET: z.string().trim().min(1).optional(),
});

const parsed = envSchema.parse(process.env);

const DEFAULT_ALLOWED_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:8080",
  "http://127.0.0.1:8080",
  "http://localhost:8081",
  "http://127.0.0.1:8081",
];
export const env = {
  ...parsed,
  CONFIG_PATH: configPath,
  ALLOWED_ORIGINS: parsed.CORS_ORIGIN
    ? parsed.CORS_ORIGIN.split(",")
        .map((origin) => origin.trim())
        .filter(Boolean)
    : DEFAULT_ALLOWED_ORIGINS,
};

export function setDatabaseUrl(databaseUrl: string) {
  env.DATABASE_URL = databaseUrl;
}
