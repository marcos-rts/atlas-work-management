import { Router } from "express";
import { getPool } from "../db/pool.js";
import { requireAuth, type AuthenticatedRequest } from "../middleware/auth.js";
import { deleteProject, createProject, listProjects, updateProject } from "../domain/repository.js";
import { listProjectsQuerySchema, projectBaseSchema } from "../domain/schemas.js";

export const projectsRouter = Router();

projectsRouter.use(requireAuth);

projectsRouter.get("/", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }

  const query = listProjectsQuerySchema.parse(req.query);
  const auth = (req as AuthenticatedRequest).auth;
  if (!auth) return res.status(401).json({ error: { message: "Unauthorized", status: 401 } });
  const result = await listProjects(pool, query, auth.userId, auth.email);
  return res.json(result);
});

projectsRouter.post("/", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }

  const payload = projectBaseSchema.parse(req.body);
  const auth = (req as AuthenticatedRequest).auth;
  const id = await createProject(pool, payload, auth?.userId ?? null);
  return res.status(201).json({ id });
});

projectsRouter.patch("/:id", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }

  const payload = projectBaseSchema.parse(req.body);
  const updated = await updateProject(
    pool,
    req.params.id,
    payload,
    (req as AuthenticatedRequest).auth!.userId,
  );
  if (!updated) {
    return res.status(404).json({ error: { message: "Project not found", status: 404 } });
  }
  return res.json({ updated: true });
});

projectsRouter.delete("/:id", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  }

  const removed = await deleteProject(
    pool,
    req.params.id,
    (req as AuthenticatedRequest).auth!.userId,
  );
  if (!removed) {
    return res.status(404).json({ error: { message: "Project not found", status: 404 } });
  }
  return res.status(204).send();
});
