import "dotenv/config";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { applyConfiguredMigrations, getInstallTokenForStartup } from "./routes/setup.js";
import { getBootstrapCodeForStartup } from "./routes/auth.js";
import { startGithubIssuePolling } from "./domain/github-issue-polling.js";

const app = createApp();

const installToken = getInstallTokenForStartup();
if (installToken && env.NODE_ENV !== "test") {
  console.info(`[atlas-api] First-run setup code: ${installToken}`);
}

async function start() {
  if (env.DATABASE_URL) {
    try {
      await applyConfiguredMigrations();
      console.log("[atlas-api] database migrations are up to date");
    } catch (error) {
      console.error("[atlas-api] database migration failed during startup", error);
      process.exitCode = 1;
      return;
    }
    const bootstrapCode = await getBootstrapCodeForStartup();
    if (bootstrapCode) {
      console.info(`[atlas-api] First administrator bootstrap code: ${bootstrapCode}`);
    }
  }

  app.listen(env.PORT, () => {
    console.log(`[atlas-api] listening on port ${env.PORT} (${env.NODE_ENV})`);
    startGithubIssuePolling();
  });
}

void start();
