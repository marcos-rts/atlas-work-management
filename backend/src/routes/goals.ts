import { Router } from "express";
import { getPool } from "../db/pool.js";
import { requireAuth, requireRoles, type AuthenticatedRequest } from "../middleware/auth.js";
import {
  createGoal,
  deleteGoal,
  getGoalsDashboard,
  goalInputSchema,
  goalQuerySchema,
  listGoals,
  updateGoal,
} from "../domain/goals.js";

export const goalsRouter = Router();
goalsRouter.use(requireAuth, requireRoles("admin", "gestor"));

goalsRouter.get("/dashboard", async (_req, res) => {
  const pool = getPool();
  if (!pool)
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  return res.json(await getGoalsDashboard(pool));
});

goalsRouter.get("/", async (req, res) => {
  const pool = getPool();
  if (!pool)
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  return res.json(await listGoals(pool, goalQuerySchema.parse(req.query)));
});

goalsRouter.post("/", async (req, res) => {
  const pool = getPool();
  if (!pool)
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  const auth = (req as AuthenticatedRequest).auth;
  const id = await createGoal(pool, goalInputSchema.parse(req.body), auth?.userId ?? null);
  return res.status(201).json({ id });
});

goalsRouter.patch("/:id", async (req, res) => {
  const pool = getPool();
  if (!pool)
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  const updated = await updateGoal(pool, req.params.id, goalInputSchema.parse(req.body));
  if (!updated) return res.status(404).json({ error: { message: "Goal not found", status: 404 } });
  return res.json({ updated: true });
});

goalsRouter.delete("/:id", async (req, res) => {
  const pool = getPool();
  if (!pool)
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  const removed = await deleteGoal(pool, req.params.id);
  if (!removed) return res.status(404).json({ error: { message: "Goal not found", status: 404 } });
  return res.status(204).send();
});
