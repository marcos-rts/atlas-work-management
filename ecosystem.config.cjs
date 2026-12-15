const path = require("node:path");

const home = process.env.HOME || process.env.USERPROFILE;
if (!home) throw new Error("Run PM2 as the dedicated Atlas service user.");

module.exports = {
  apps: [
    {
      name: "atlas-api",
      cwd: __dirname,
      script: "backend/dist/index.js",
      exec_mode: "fork",
      instances: 1,
      env: {
        NODE_ENV: "production",
        PORT: "4000",
        ATLAS_CONFIG_PATH: path.join(home, ".atlas", "config.cfg"),
      },
      max_restarts: 10,
      min_uptime: "10s",
      time: true,
    },
    {
      name: "atlas-web",
      cwd: __dirname,
      script: ".output/server/index.mjs",
      exec_mode: "fork",
      instances: 1,
      env: {
        NODE_ENV: "production",
        HOST: "127.0.0.1",
        PORT: "3000",
        NITRO_HOST: "127.0.0.1",
        NITRO_PORT: "3000",
      },
      max_restarts: 10,
      min_uptime: "10s",
      max_memory_restart: "700M",
      time: true,
    },
  ],
};
