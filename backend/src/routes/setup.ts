import { randomBytes, timingSafeEqual } from "node:crypto";
import { chmod, mkdir, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import mysql from "mysql2/promise";
import { isIP } from "node:net";
import { Router, type Request } from "express";
import { z } from "zod";
import { env } from "../config/env.js";
import { configureDatabase } from "../db/pool.js";

export const setupRouter = Router();

let installToken: string | null = env.DATABASE_URL ? null : randomBytes(32).toString("hex");
let setupInProgress = false;

export function getInstallTokenForStartup() {
  return installToken;
}

const databaseConfigSchema = z.object({
  token: z.string().length(64),
  host: z
    .string()
    .trim()
    .min(1)
    .max(255)
    .refine((host) => isIP(host) > 0 || /^[A-Za-z0-9.-]+$/.test(host)),
  port: z.coerce.number().int().min(1).max(65535),
  database: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-]{1,64}$/),
  user: z.string().trim().min(1).max(128),
  password: z.string().max(1024),
});

function sameInstallToken(candidate: string) {
  if (!installToken || candidate.length !== installToken.length) return false;
  return timingSafeEqual(Buffer.from(candidate), Buffer.from(installToken));
}

function originMatchesHost(req: Request) {
  const origin = req.get("origin");
  if (!origin) return true;

  try {
    const forwardedHost = req.get("x-forwarded-host")?.split(",")[0]?.trim();
    const requestHost = forwardedHost || req.get("host");
    return new URL(origin).host === requestHost;
  } catch {
    return false;
  }
}

function buildDatabaseUrl(input: z.infer<typeof databaseConfigSchema>) {
  const host =
    input.host.includes(":") && !input.host.startsWith("[") ? `[${input.host}]` : input.host;
  return `mysql://${encodeURIComponent(input.user)}:${encodeURIComponent(input.password)}@${host}:${input.port}/${input.database}`;
}

async function saveConfigFile(databaseUrl: string, jwtSecret: string) {
  const temporaryPath = `${env.CONFIG_PATH}.${process.pid}.${randomBytes(6).toString("hex")}.tmp`;
  await mkdir(dirname(env.CONFIG_PATH), { recursive: true, mode: 0o700 });
  await chmod(dirname(env.CONFIG_PATH), 0o700).catch(() => undefined);
  await writeFile(
    temporaryPath,
    `${JSON.stringify({ DATABASE_URL: databaseUrl, JWT_SECRET: jwtSecret }, null, 2)}\n`,
    {
      encoding: "utf8",
      mode: 0o600,
      flag: "wx",
    },
  );
  await chmod(temporaryPath, 0o600).catch(() => undefined);
  await rename(temporaryPath, env.CONFIG_PATH);
  await chmod(env.CONFIG_PATH, 0o600).catch(() => undefined);
}

setupRouter.get("/status", (_req, res) => {
  res.json({ required: !env.DATABASE_URL });
});

setupRouter.post("/database", async (req, res) => {
  if (env.DATABASE_URL || !installToken || setupInProgress) {
    return res
      .status(409)
      .json({ error: { message: "Initial setup is already complete", status: 409 } });
  }
  if (!originMatchesHost(req)) {
    return res.status(403).json({ error: { message: "Invalid request origin", status: 403 } });
  }
  if (env.NODE_ENV === "production" && !req.secure) {
    return res
      .status(400)
      .json({ error: { message: "HTTPS is required for initial setup", status: 400 } });
  }

  const parsed = databaseConfigSchema.safeParse(req.body);
  if (!parsed.success || !sameInstallToken(parsed.data.token)) {
    return res
      .status(403)
      .json({ error: { message: "Invalid installation code or database settings", status: 403 } });
  }

  setupInProgress = true;
  const { token: _token, ...input } = parsed.data;
  const databaseUrl = buildDatabaseUrl(parsed.data);
  let connection: mysql.Connection | undefined;
  try {
    connection = await mysql.createConnection({
      host: input.host,
      port: input.port,
      database: input.database,
      user: input.user,
      password: input.password,
      connectTimeout: 5000,
    });
    await connection.query("SELECT 1");
    await connection.end();
    connection = undefined;

    const jwtSecret = env.JWT_SECRET ?? randomBytes(48).toString("base64url");
    await saveConfigFile(databaseUrl, jwtSecret);
    configureDatabase(databaseUrl);
    env.JWT_SECRET = jwtSecret;
    installToken = null;
    return res.status(200).json({ saved: true, database: input.database });
  } catch {
    if (connection) await connection.end().catch(() => undefined);
    return res.status(400).json({
      error: {
        message: "Could not connect to the database or save the settings file",
        status: 400,
      },
    });
  } finally {
    setupInProgress = false;
  }
});
