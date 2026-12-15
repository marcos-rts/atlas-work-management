import { spawn } from "node:child_process";
import { createServer, request as proxyRequest } from "node:http";
import net from "node:net";
import { once } from "node:events";

const host = process.env.HOST || "0.0.0.0";
const port = Number(process.env.PORT || 3000);
const apiPort = Number(process.env.ATLAS_API_PORT || 4000);
const webPort = Number(process.env.ATLAS_WEB_PORT || 3001);
const nodeEnv = process.env.NODE_ENV || "development";
const children = [];

function startChild(label, script, env) {
  const child = spawn(process.execPath, [script], {
    cwd: process.cwd(),
    env: { ...process.env, ...env },
    stdio: ["inherit", "pipe", "pipe"],
  });
  children.push(child);
  child.stdout.on("data", (chunk) => process.stdout.write(`[${label}] ${chunk}`));
  child.stderr.on("data", (chunk) => process.stderr.write(`[${label}] ${chunk}`));
  child.once("error", (error) => {
    console.error(`[atlas] Could not start ${label}:`, error);
    shutdown(1);
  });
  child.once("exit", (code, signal) => {
    if (!stopping) {
      console.error(`[atlas] ${label} exited (${signal || code}); stopping the application.`);
      shutdown(typeof code === "number" && code !== 0 ? code : 1);
    }
  });
  return child;
}

function waitForPort(targetPort, label, child) {
  const deadline = Date.now() + 30_000;
  return new Promise((resolve, reject) => {
    const attempt = () => {
      if (stopping || child.exitCode !== null) {
        reject(new Error(`${label} stopped before becoming ready`));
        return;
      }
      const socket = net.connect({ host: "127.0.0.1", port: targetPort });
      socket.once("connect", () => {
        socket.destroy();
        resolve();
      });
      socket.once("error", () => {
        socket.destroy();
        if (Date.now() >= deadline) {
          reject(new Error(`${label} did not listen on port ${targetPort} within 30 seconds`));
        } else {
          setTimeout(attempt, 250).unref();
        }
      });
    };
    attempt();
  });
}

function waitForExit(child) {
  if (child.pid === undefined || child.exitCode !== null || child.signalCode !== null) {
    return Promise.resolve();
  }
  return once(child, "exit").catch(() => undefined);
}

let stopping = false;
let publicServer;

function shutdown(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  publicServer?.close();
  for (const child of children) child.kill("SIGTERM");
  const forceKill = setTimeout(() => {
    for (const child of children) child.kill("SIGKILL");
  }, 5_000);
  forceKill.unref();
  Promise.all(children.map(waitForExit)).then(() => {
    clearTimeout(forceKill);
    process.exit(exitCode);
  });
}

process.once("SIGINT", () => shutdown(0));
process.once("SIGTERM", () => shutdown(0));

async function main() {
  const api = startChild("api", "backend/dist/index.js", {
    NODE_ENV: nodeEnv,
    PORT: String(apiPort),
  });
  const web = startChild("web", ".output/server/index.mjs", {
    NODE_ENV: "production",
    HOST: "127.0.0.1",
    PORT: String(webPort),
    NITRO_HOST: "127.0.0.1",
    NITRO_PORT: String(webPort),
  });

  await Promise.all([
    waitForPort(apiPort, "API", api),
    waitForPort(webPort, "Web", web),
  ]);
  if (stopping) return;

  publicServer = createServer((incoming, outgoing) => {
    const pathname = new URL(incoming.url || "/", "http://atlas.local").pathname;
    const upstreamPort = pathname === "/api" || pathname.startsWith("/api/") ? apiPort : webPort;
    const forwardedFor = incoming.headers["x-forwarded-for"];
    const headers = {
      ...incoming.headers,
      host: incoming.headers.host,
      "x-forwarded-host": incoming.headers.host,
      "x-forwarded-proto": incoming.socket.encrypted ? "https" : "http",
      "x-forwarded-for": forwardedFor
        ? `${forwardedFor}, ${incoming.socket.remoteAddress || ""}`
        : incoming.socket.remoteAddress || "",
    };
    const upstream = proxyRequest(
      {
        hostname: "127.0.0.1",
        port: upstreamPort,
        method: incoming.method,
        path: incoming.url,
        headers,
      },
      (response) => {
        outgoing.writeHead(response.statusCode || 502, response.headers);
        response.pipe(outgoing);
      },
    );
    upstream.once("error", () => {
      if (!outgoing.headersSent) outgoing.writeHead(502, { "content-type": "text/plain" });
      outgoing.end("Atlas service unavailable");
    });
    incoming.pipe(upstream);
  });

  publicServer.once("error", (error) => {
    console.error("[atlas] Public server failed:", error);
    shutdown(1);
  });
  publicServer.listen(port, host, () => {
    console.log(`[atlas] listening on http://${host}:${port}`);
    console.log(`[atlas] private VM test mode (${nodeEnv}); do not expose this service publicly`);
  });
}

main().catch((error) => {
  console.error("[atlas] Startup failed:", error);
  shutdown(1);
});
