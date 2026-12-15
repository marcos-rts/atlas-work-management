import { Router } from "express";
import { getPool } from "../db/pool.js";
import { requireAuth, type AuthenticatedRequest } from "../middleware/auth.js";
import {
  createActivity,
  deleteActivity,
  listActivities,
  updateActivity,
} from "../domain/repository.js";
import {
  activityBaseSchema,
  activityCommentSchema,
  listActivitiesQuerySchema,
} from "../domain/schemas.js";
import {
  createActivityComment,
  createActivityEvent,
  canAccessActivity,
  listActivityComments,
  listActivityEvents,
  listOperationalAttention,
} from "../domain/operational.js";

export const activitiesRouter = Router();

activitiesRouter.use(requireAuth);

activitiesRouter.get("/attention", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }

  const auth = (req as AuthenticatedRequest).auth;
  if (!auth) return res.status(401).json({ error: { message: "Unauthorized", status: 401 } });
  const canManageAll = auth.roles.includes("admin") || auth.roles.includes("gestor");
  const result = await listOperationalAttention(pool, auth.userId, auth.email, 8, canManageAll);
  return res.json(result);
});

activitiesRouter.get("/", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }

  const query = listActivitiesQuerySchema.parse(req.query);
  const auth = (req as AuthenticatedRequest).auth;
  if (!auth) return res.status(401).json({ error: { message: "Unauthorized", status: 401 } });
  const canManageAll = auth.roles.includes("admin") || auth.roles.includes("gestor");
  const result = await listActivities(pool, query, auth.userId, auth.email, canManageAll);
  return res.json(result);
});

activitiesRouter.get("/:id/comments", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }

  const auth = (req as AuthenticatedRequest).auth!;
  if (
    !(await canAccessActivity(
      pool,
      req.params.id,
      auth.userId,
      auth.email,
      auth.roles.includes("admin") || auth.roles.includes("gestor"),
    ))
  ) {
    return res.status(404).json({ error: { message: "Activity not found", status: 404 } });
  }

  const result = await listActivityComments(pool, req.params.id);
  return res.json(result);
});

activitiesRouter.get("/:id/history", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }

  const auth = (req as AuthenticatedRequest).auth!;
  if (
    !(await canAccessActivity(
      pool,
      req.params.id,
      auth.userId,
      auth.email,
      auth.roles.includes("admin") || auth.roles.includes("gestor"),
    ))
  ) {
    return res.status(404).json({ error: { message: "Activity not found", status: 404 } });
  }

  const result = await listActivityEvents(pool, req.params.id);
  return res.json(result);
});

activitiesRouter.post("/:id/comments", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }

  const payload = activityCommentSchema.parse(req.body);
  const auth = (req as AuthenticatedRequest).auth;
  if (!auth) {
    return res.status(401).json({ error: { message: "Unauthorized", status: 401 } });
  }

  if (
    !(await canAccessActivity(
      pool,
      req.params.id,
      auth.userId,
      auth.email,
      auth.roles.includes("admin") || auth.roles.includes("gestor"),
    ))
  ) {
    return res.status(404).json({ error: { message: "Activity not found", status: 404 } });
  }

  const id = await createActivityComment(pool, {
    activityId: req.params.id,
    authorId: auth.userId,
    content: payload.content,
  });

  await createActivityEvent(pool, {
    activityId: req.params.id,
    actorId: auth.userId,
    eventType: "comment_added",
    summary: "Comentário adicionado",
    details: JSON.stringify({ comment_id: id }),
  });

  return res.status(201).json({ id });
});

activitiesRouter.post("/", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }

  const payload = activityBaseSchema.parse(req.body);
  const auth = (req as AuthenticatedRequest).auth;
  const id = await createActivity(pool, payload, auth?.userId ?? null);

  await createActivityEvent(pool, {
    activityId: id,
    actorId: auth?.userId ?? null,
    eventType: "created",
    summary: "Atividade criada",
    details: JSON.stringify({ status: payload.status, due_at: payload.due_at }),
  });

  return res.status(201).json({ id });
});

activitiesRouter.patch("/:id", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }

  const payload = activityBaseSchema.parse(req.body);
  const auth = (req as AuthenticatedRequest).auth!;
  const updated = await updateActivity(
    pool,
    req.params.id,
    payload,
    auth.userId,
    auth.roles.includes("admin") || auth.roles.includes("gestor"),
  );
  if (!updated) {
    return res.status(404).json({ error: { message: "Activity not found", status: 404 } });
  }

  await createActivityEvent(pool, {
    activityId: req.params.id,
    actorId: auth.userId,
    eventType: "updated",
    summary: "Atividade atualizada",
    details: JSON.stringify({
      status: payload.status,
      priority: payload.priority,
      due_at: payload.due_at,
    }),
  });

  return res.json({ updated: true });
});

activitiesRouter.delete("/:id", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }

  const auth = (req as AuthenticatedRequest).auth;
  const removed = await deleteActivity(
    pool,
    req.params.id,
    (req as AuthenticatedRequest).auth!.userId,
    (req as AuthenticatedRequest).auth!.roles.includes("admin") ||
      (req as AuthenticatedRequest).auth!.roles.includes("gestor"),
  );
  if (!removed) {
    return res.status(404).json({ error: { message: "Activity not found", status: 404 } });
  }

  await createActivityEvent(pool, {
    activityId: req.params.id,
    actorId: auth?.userId ?? null,
    eventType: "deleted",
    summary: "Atividade removida",
  });

  return res.status(204).send();
});
