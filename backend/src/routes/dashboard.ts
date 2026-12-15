import { Router } from "express";
import { getPool } from "../db/pool.js";
import { requireAuth, type AuthenticatedRequest } from "../middleware/auth.js";
import { getDashboardSummary } from "../domain/repository.js";

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth);

dashboardRouter.get("/summary", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }

  const auth = (req as AuthenticatedRequest).auth;
  if (!auth) return res.status(401).json({ error: { message: "Unauthorized", status: 401 } });
  const canManageAll = auth.roles.includes("admin") || auth.roles.includes("gestor");
  const summary = await getDashboardSummary(pool, auth.userId, auth.email, canManageAll);
  return res.json(summary);
});
