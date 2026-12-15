import { Router } from "express";
import { getPool } from "../db/pool.js";
import { requireAuth, type AuthenticatedRequest } from "../middleware/auth.js";
import {
  createRequester,
  deleteRequester,
  listRequesters,
  updateRequester,
} from "../domain/repository.js";
import { listRequestersQuerySchema, requesterBaseSchema } from "../domain/schemas.js";

export const requestersRouter = Router();

requestersRouter.use(requireAuth);

requestersRouter.get("/", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }

  const query = listRequestersQuerySchema.parse(req.query);
  const auth = (req as AuthenticatedRequest).auth!;
  const canManageAll = auth.roles.includes("admin") || auth.roles.includes("gestor");
  const result = await listRequesters(pool, query, auth.userId, canManageAll);
  return res.json(result);
});

requestersRouter.post("/", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }

  const payload = requesterBaseSchema.parse(req.body);
  const auth = (req as AuthenticatedRequest).auth;
  const id = await createRequester(pool, payload, auth?.userId ?? null);
  return res.status(201).json({ id });
});

requestersRouter.patch("/:id", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }

  const payload = requesterBaseSchema.parse(req.body);
  const auth = (req as AuthenticatedRequest).auth!;
  const canManageAll = auth.roles.includes("admin") || auth.roles.includes("gestor");
  const updated = await updateRequester(pool, req.params.id, payload, auth.userId, canManageAll);
  if (!updated) {
    return res.status(404).json({ error: { message: "Requester not found", status: 404 } });
  }
  return res.json({ updated: true });
});

requestersRouter.delete("/:id", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }

  const auth = (req as AuthenticatedRequest).auth!;
  const canManageAll = auth.roles.includes("admin") || auth.roles.includes("gestor");
  const removed = await deleteRequester(pool, req.params.id, auth.userId, canManageAll);
  if (!removed) {
    return res.status(404).json({ error: { message: "Requester not found", status: 404 } });
  }
  return res.status(204).send();
});
