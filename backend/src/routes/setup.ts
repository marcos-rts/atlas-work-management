import { randomBytes, timingSafeEqual } from "node:crypto";
import { chmod, mkdir, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { join } from "node:path";
import { readFile, readdir } from "node:fs/promises";
import mysql from "mysql2/promise";
import { isIP } from "node:net";
import { Router, type Request } from "express";
import { z } from "zod";
import { env } from "../config/env.js";
import { configureDatabase } from "../db/pool.js";
import { getBootstrapCodeForStartup } from "./auth.js";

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

async function initializeSchema(connection: mysql.Connection, database: string) {
  const escapedDatabase = `\`${database.replaceAll("`", "``")}\``;
  // Create the database when the configured user has permission. If it already
  // exists and the user is scoped to it, selecting it still succeeds.
  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS ${escapedDatabase} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
  } catch {
    // The next command distinguishes an existing scoped database from a real failure.
  }
  await connection.changeUser({ database });

  const migrationsDirectory = join(process.cwd(), "backend", "migrations");
  const migrationFiles = (await readdir(migrationsDirectory))
    .filter((file) => /^\d+.*\.sql$/i.test(file))
    .sort((left, right) => left.localeCompare(right, "en"));

  // The old filenames were already recorded in deployed databases. Keep these
  // aliases so renumbering the files never replays a non-idempotent migration.
  const legacyMigrationNames: Record<string, string> = {
    "003_goals.sql": "002_goals.sql",
    "004_activity_catalogs.sql": "003_activity_catalogs.sql",
    "005_sharing_and_project_tags.sql": "004_sharing_and_project_tags.sql",
    "006_user_security.sql": "005_user_security.sql",
  };

  await connection.query(`
    CREATE TABLE IF NOT EXISTS atlas_schema_migrations (
      filename VARCHAR(255) PRIMARY KEY,
      applied_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ) ENGINE=InnoDB
  `);

  for (const filename of migrationFiles) {
    const [appliedRows] = await connection.execute<mysql.RowDataPacket[]>(
      "SELECT filename FROM atlas_schema_migrations WHERE filename IN (?, ?)",
      [filename, legacyMigrationNames[filename] ?? filename],
    );
    if (appliedRows.length) continue;

    const contents = (await readFile(join(migrationsDirectory, filename), "utf8"))
      .replace(/^\s*CREATE\s+DATABASE\s+IF\s+NOT\s+EXISTS[^;]*;\s*/gim, "")
      .replace(/^\s*USE\s+[^;]+;\s*/gim, "");
    const statements = contents
      .split(";")
      .map((statement) => statement.trim())
      .filter(Boolean);

    for (const statement of statements) await connection.query(statement);
    await connection.execute("INSERT INTO atlas_schema_migrations (filename) VALUES (?)", [
      filename,
    ]);
  }
}

export async function applyConfiguredMigrations() {
  if (!env.DATABASE_URL) return;
  const database = decodeURIComponent(new URL(env.DATABASE_URL).pathname.slice(1));
  const connection = await mysql.createConnection(env.DATABASE_URL);
  try {
    await initializeSchema(connection, database);
  } finally {
    await connection.end();
  }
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
      user: input.user,
      password: input.password,
      connectTimeout: 5000,
    });
    await connection.query("SELECT 1");
    await initializeSchema(connection, input.database);
    await connection.end();
    connection = undefined;

    const jwtSecret = env.JWT_SECRET ?? randomBytes(48).toString("base64url");
    await saveConfigFile(databaseUrl, jwtSecret);
    configureDatabase(databaseUrl);
    env.JWT_SECRET = jwtSecret;
    installToken = null;
    const bootstrapCode = await getBootstrapCodeForStartup();
    if (bootstrapCode) {
      console.info(`[atlas-api] First administrator bootstrap code: ${bootstrapCode}`);
    }
    return res.status(200).json({ saved: true, database: input.database, schemaReady: true });
  } catch (error) {
    if (connection) await connection.end().catch(() => undefined);
    return res.status(400).json({
      error: {
        message:
          error instanceof Error && error.message.includes("ENOENT")
            ? "Database connected, but backend migration files were not found"
            : "Could not connect to the database or initialize its schema. Check the database name and user permissions.",
        status: 400,
      },
    });
  } finally {
    setupInProgress = false;
  }
});
