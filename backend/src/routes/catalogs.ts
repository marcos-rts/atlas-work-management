import { Router } from "express";
import { getPool } from "../db/pool.js";
import { requireAuth, requireRoles, type AuthenticatedRequest } from "../middleware/auth.js";
import {
  catalogInputSchema,
  createCatalog,
  deleteCatalog,
  listCatalog,
  updateCatalog,
  type CatalogKind,
} from "../domain/catalogs.js";

export const catalogsRouter = Router();
catalogsRouter.use(requireAuth);

function kindFromParam(value: string | string[]): CatalogKind | null {
  if (typeof value !== "string") return null;
  return value === "categories" || value === "types" ? value : null;
}

function idFromParam(value: string | string[]) {
  return Array.isArray(value) ? (value[0] ?? "") : value;
}

catalogsRouter.get("/:kind", async (req, res) => {
  const pool = getPool();
  const kind = kindFromParam(req.params.kind);
  if (!kind) return res.status(404).json({ error: { message: "Catalog not found", status: 404 } });
  if (!pool)
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  return res.json({ data: await listCatalog(pool, kind) });
});

catalogsRouter.post("/:kind", requireRoles("admin", "gestor"), async (req, res) => {
  const pool = getPool();
  const kind = kindFromParam(req.params.kind);
  if (!kind) return res.status(404).json({ error: { message: "Catalog not found", status: 404 } });
  if (!pool)
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  const auth = (req as AuthenticatedRequest).auth;
  const id = await createCatalog(
    pool,
    kind,
    catalogInputSchema.parse(req.body),
    auth?.userId ?? null,
  );
  return res.status(201).json({ id });
});

catalogsRouter.patch("/:kind/:id", requireRoles("admin", "gestor"), async (req, res) => {
  const pool = getPool();
  const kind = kindFromParam(req.params.kind);
  if (!kind) return res.status(404).json({ error: { message: "Catalog not found", status: 404 } });
  if (!pool)
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  const updated = await updateCatalog(
    pool,
    kind,
    idFromParam(req.params.id),
    catalogInputSchema.parse(req.body),
  );
  if (!updated)
    return res.status(404).json({ error: { message: "Catalog item not found", status: 404 } });
  return res.json({ updated: true });
});

catalogsRouter.delete("/:kind/:id", requireRoles("admin"), async (req, res) => {
  const pool = getPool();
  const kind = kindFromParam(req.params.kind);
  if (!kind) return res.status(404).json({ error: { message: "Catalog not found", status: 404 } });
  if (!pool)
    return res.status(503).json({ error: { message: "Database not configured", status: 503 } });
  const removed = await deleteCatalog(pool, kind, idFromParam(req.params.id));
  if (!removed)
    return res.status(404).json({ error: { message: "Catalog item not found", status: 404 } });
  return res.status(204).send();
});
