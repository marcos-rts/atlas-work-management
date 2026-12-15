import "dotenv/config";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { getInstallTokenForStartup } from "./routes/setup.js";

const app = createApp();

const installToken = getInstallTokenForStartup();
if (installToken && env.NODE_ENV !== "test") {
  console.info(`[atlas-api] First-run setup code: ${installToken}`);
}

app.listen(env.PORT, () => {
  console.log(`[atlas-api] listening on port ${env.PORT} (${env.NODE_ENV})`);
});
