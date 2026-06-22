import { Router } from "express";
import { getPool } from "../db/pool.js";
import { requireAuth, type AuthenticatedRequest } from "../middleware/auth.js";
import {
  createActivity,
  deleteActivity,
  listActivities,
  updateActivity,
} from "../domain/repository.js";
import { activityBaseSchema, listActivitiesQuerySchema } from "../domain/schemas.js";

export const activitiesRouter = Router();

activitiesRouter.use(requireAuth);

activitiesRouter.get("/", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }

  const query = listActivitiesQuerySchema.parse(req.query);
  const result = await listActivities(pool, query);
  return res.json(result);
});

activitiesRouter.post("/", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }

  const payload = activityBaseSchema.parse(req.body);
  const auth = (req as AuthenticatedRequest).auth;
  const id = await createActivity(pool, payload, auth?.userId ?? null);
  return res.status(201).json({ id });
});

activitiesRouter.patch("/:id", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }

  const payload = activityBaseSchema.parse(req.body);
  const updated = await updateActivity(pool, req.params.id, payload);
  if (!updated) {
    return res.status(404).json({ error: { message: "Activity not found", status: 404 } });
  }
  return res.json({ updated: true });
});

activitiesRouter.delete("/:id", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }

  const removed = await deleteActivity(pool, req.params.id);
  if (!removed) {
    return res.status(404).json({ error: { message: "Activity not found", status: 404 } });
  }
  return res.status(204).send();
});
