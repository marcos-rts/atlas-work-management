import { Router } from "express";
import { getDatabaseStatus } from "../db/pool.js";

export const healthRouter = Router();

healthRouter.get("/health", async (_req, res) => {
  const database = await getDatabaseStatus();

  res.json({
    service: "atlas-api",
    status: "ok",
    database,
    timestamp: new Date().toISOString(),
  });
});

healthRouter.get("/ready", async (_req, res) => {
  const database = await getDatabaseStatus();
  const ready = !database.configured || database.reachable;

  res.status(ready ? 200 : 503).json({
    service: "atlas-api",
    status: ready ? "ready" : "degraded",
    database,
    timestamp: new Date().toISOString(),
  });
});
