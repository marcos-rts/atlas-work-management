import type { RowDataPacket } from "mysql2/promise";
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

const statusLabels: Record<string, string> = {
  backlog: "A fazer",
  planejada: "Planejada",
  em_desenvolvimento: "Em andamento",
  em_homologacao: "Em revisão",
  bloqueada: "Bloqueada",
  concluida: "Concluída",
  cancelada: "Cancelada",
};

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
  const manageAll = auth.roles.includes("admin") || auth.roles.includes("gestor");
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<RowDataPacket[]>(
      "SELECT status FROM activities WHERE id = ? AND (created_by = ? OR ? = 1) FOR UPDATE",
      [req.params.id, auth.userId, manageAll ? 1 : 0],
    );
    if (!rows[0]) {
      await connection.rollback();
      return res.status(404).json({ error: { message: "Activity not found", status: 404 } });
    }
    const previous = rows[0].status as string;
    const changed = previous !== payload.status;
    const reason = typeof req.body.status_reason === "string" ? req.body.status_reason.trim() : "";
    if (changed && (reason.length < 10 || reason.length > 1000)) {
      await connection.rollback();
      return res.status(400).json({
        error: { message: "Explique a mudança de status em 10 a 1000 caracteres.", status: 400 },
      });
    }
    await updateActivity(connection, req.params.id, payload, auth.userId, manageAll);
    const transition =
      "Status alterado de " +
      (statusLabels[previous] ?? previous) +
      " para " +
      (statusLabels[payload.status] ?? payload.status);
    if (changed) {
      await createActivityComment(connection, {
        activityId: req.params.id,
        authorId: auth.userId,
        content: transition + ". Motivo: " + reason,
      });
    }
    await createActivityEvent(connection, {
      activityId: req.params.id,
      actorId: auth.userId,
      eventType: "updated",
      summary: changed ? transition : "Atividade atualizada",
      details: JSON.stringify({
        ...(changed && { previous_status: previous, reason }),
        status: payload.status,
        priority: payload.priority,
        due_at: payload.due_at,
      }),
    });
    await connection.commit();
    return res.json({ updated: true });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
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
