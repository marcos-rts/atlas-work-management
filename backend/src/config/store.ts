import { chmod, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { randomBytes } from "node:crypto";
import { env } from "./env.js";

export async function savePrivateConfig(values: Record<string, string>) {
  let current: Record<string, unknown> = {};
  try {
    current = JSON.parse(await readFile(env.CONFIG_PATH, "utf8")) as Record<string, unknown>;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  const path = env.CONFIG_PATH;
  const temporaryPath = `${path}.${process.pid}.${randomBytes(6).toString("hex")}.tmp`;
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  await chmod(dirname(path), 0o700).catch(() => undefined);
  await writeFile(temporaryPath, `${JSON.stringify({ ...current, ...values }, null, 2)}\n`, {
    encoding: "utf8",
    mode: 0o600,
    flag: "wx",
  });
  await chmod(temporaryPath, 0o600).catch(() => undefined);
  await rename(temporaryPath, path);
  await chmod(path, 0o600).catch(() => undefined);
  for (const [key, value] of Object.entries(values)) {
    if (
      key === "RESEND_API_KEY" ||
      key === "MAIL_FROM" ||
      key === "PUBLIC_APP_URL" ||
      key === "GITHUB_APP_CLIENT_ID" ||
      key === "GITHUB_APP_CLIENT_SECRET" ||
      key === "GITHUB_APP_REDIRECT_URI" ||
      key === "GITHUB_APP_PRIVATE_KEY" ||
      key === "GITHUB_ISSUE_SYNC_MODE" ||
      key === "GITHUB_WEBHOOK_SECRET"
    ) {
      Object.assign(env, { [key]: value });
    }
  }
}
