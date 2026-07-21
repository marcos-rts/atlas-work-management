import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { Pool, ResultSetHeader } from "mysql2/promise";

export const catalogInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).nullable().optional(),
});

export type CatalogInput = z.infer<typeof catalogInputSchema>;
export type CatalogKind = "categories" | "types";

function tableFor(kind: CatalogKind) {
  return kind === "categories" ? "activity_categories" : "activity_types";
}

async function queryRows<T>(pool: Pool, sql: string, values: unknown[] = []) {
  const [rows] = await pool.query(sql, values);
  return rows as T[];
}

async function execute(pool: Pool, sql: string, values: unknown[] = []) {
  return (await pool.execute(sql, values as never[])) as [ResultSetHeader, unknown[]];
}

export async function listCatalog(pool: Pool, kind: CatalogKind) {
  return queryRows<{
    id: string;
    name: string;
    description: string | null;
    created_at: string;
    updated_at: string;
  }>(
    pool,
    `SELECT id, name, description, created_at, updated_at FROM ${tableFor(kind)} ORDER BY name ASC`,
  );
}

export async function createCatalog(
  pool: Pool,
  kind: CatalogKind,
  input: CatalogInput,
  createdBy: string | null,
) {
  const id = randomUUID();
  await execute(
    pool,
    `INSERT INTO ${tableFor(kind)} (id, name, description, created_by) VALUES (?, ?, ?, ?)`,
    [id, input.name, input.description ?? null, createdBy],
  );
  return id;
}

export async function updateCatalog(
  pool: Pool,
  kind: CatalogKind,
  id: string,
  input: CatalogInput,
) {
  const [result] = await execute(
    pool,
    `UPDATE ${tableFor(kind)} SET name = ?, description = ? WHERE id = ?`,
    [input.name, input.description ?? null, id],
  );
  return result.affectedRows;
}

export async function deleteCatalog(pool: Pool, kind: CatalogKind, id: string) {
  const [result] = await execute(pool, `DELETE FROM ${tableFor(kind)} WHERE id = ?`, [id]);
  return result.affectedRows;
}
