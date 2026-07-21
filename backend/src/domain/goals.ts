import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { Pool, ResultSetHeader } from "mysql2/promise";

const idSchema = z.string().uuid();
const goalStatusSchema = z.enum([
  "planejada",
  "em_andamento",
  "concluida",
  "atrasada",
  "cancelada",
]);
const dateSchema = z.preprocess((value) => {
  if (typeof value !== "string") return value;
  const normalized = value.trim();
  return normalized || null;
}, z.string().date());

export const goalInputSchema = z
  .object({
    name: z.string().trim().min(1).max(255),
    description: z.string().trim().max(5000).nullable().optional(),
    unit: z.string().trim().min(1).max(80).default("unidade"),
    target_value: z.coerce.number().positive().max(999999999),
    current_value: z.coerce.number().min(0).max(999999999).default(0),
    period_start: dateSchema,
    period_end: dateSchema,
    status: goalStatusSchema.default("planejada"),
    owner_id: idSchema.nullable().optional(),
    project_id: idSchema.nullable().optional(),
    activity_id: idSchema.nullable().optional(),
    notes: z.string().trim().max(5000).nullable().optional(),
  })
  .refine((value) => value.period_end >= value.period_start, {
    message: "O fim do período deve ser igual ou posterior ao início",
    path: ["period_end"],
  });

export const goalQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(100),
  offset: z.coerce.number().int().min(0).default(0),
  status: goalStatusSchema.optional(),
  owner_id: idSchema.optional(),
  project_id: idSchema.optional(),
  search: z.string().trim().max(255).optional(),
});

export type GoalInput = z.infer<typeof goalInputSchema>;
export type GoalQuery = z.infer<typeof goalQuerySchema>;

type GoalRow = {
  id: string;
  name: string;
  description: string | null;
  unit: string;
  target_value: string | number;
  current_value: string | number;
  progress_percent: string | number;
  period_start: string;
  period_end: string;
  status: string;
  owner_id: string | null;
  owner_name: string | null;
  project_id: string | null;
  project_name: string | null;
  activity_id: string | null;
  activity_name: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

async function queryRows<T>(pool: Pool, sql: string, values: unknown[] = []) {
  const [rows] = await pool.query(sql, values);
  return rows as T[];
}

async function execute(pool: Pool, sql: string, values: unknown[] = []) {
  return (await pool.execute(sql, values as never[])) as [ResultSetHeader, unknown[]];
}

const goalSelect = `
  SELECT g.*, ROUND((g.current_value / NULLIF(g.target_value, 0)) * 100, 2) AS progress_percent,
    u.full_name AS owner_name, p.name AS project_name, a.name AS activity_name
  FROM goals g
  LEFT JOIN users u ON u.id = g.owner_id
  LEFT JOIN projects p ON p.id = g.project_id
  LEFT JOIN activities a ON a.id = g.activity_id`;

export async function listGoals(pool: Pool, params: GoalQuery) {
  const where: string[] = [];
  const values: unknown[] = [];
  if (params.status) {
    where.push("g.status = ?");
    values.push(params.status);
  }
  if (params.owner_id) {
    where.push("g.owner_id = ?");
    values.push(params.owner_id);
  }
  if (params.project_id) {
    where.push("g.project_id = ?");
    values.push(params.project_id);
  }
  if (params.search) {
    where.push("g.name LIKE ?");
    values.push(`%${params.search}%`);
  }
  const whereClause = where.length ? ` WHERE ${where.join(" AND ")}` : "";
  const data = await queryRows<GoalRow>(
    pool,
    `${goalSelect}${whereClause} ORDER BY g.period_end ASC, g.created_at DESC LIMIT ? OFFSET ?`,
    [...values, params.limit, params.offset],
  );
  const count = await queryRows<{ total: number }>(
    pool,
    `SELECT COUNT(*) AS total FROM goals g${whereClause}`,
    values,
  );
  return { data, total: Number(count[0]?.total ?? 0) };
}

export async function createGoal(pool: Pool, input: GoalInput, createdBy: string | null) {
  const id = randomUUID();
  await execute(
    pool,
    `INSERT INTO goals (id, name, description, unit, target_value, current_value, period_start, period_end, status, owner_id, project_id, activity_id, notes, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.name,
      input.description ?? null,
      input.unit,
      input.target_value,
      input.current_value,
      input.period_start,
      input.period_end,
      input.status,
      input.owner_id ?? null,
      input.project_id ?? null,
      input.activity_id ?? null,
      input.notes ?? null,
      createdBy,
    ],
  );
  return id;
}

export async function updateGoal(pool: Pool, id: string, input: GoalInput) {
  const [result] = await execute(
    pool,
    `UPDATE goals SET name = ?, description = ?, unit = ?, target_value = ?, current_value = ?, period_start = ?, period_end = ?, status = ?, owner_id = ?, project_id = ?, activity_id = ?, notes = ? WHERE id = ?`,
    [
      input.name,
      input.description ?? null,
      input.unit,
      input.target_value,
      input.current_value,
      input.period_start,
      input.period_end,
      input.status,
      input.owner_id ?? null,
      input.project_id ?? null,
      input.activity_id ?? null,
      input.notes ?? null,
      id,
    ],
  );
  return result.affectedRows;
}

export async function deleteGoal(pool: Pool, id: string) {
  const [result] = await execute(pool, "DELETE FROM goals WHERE id = ?", [id]);
  return result.affectedRows;
}

export async function getGoalsDashboard(pool: Pool) {
  const [summary] = await queryRows<{
    total: number;
    average_progress: number;
    completed: number;
    in_progress: number;
    overdue: number;
    planned: number;
  }>(
    pool,
    `SELECT COUNT(*) AS total, COALESCE(AVG(LEAST((current_value / NULLIF(target_value, 0)) * 100, 100)), 0) AS average_progress, SUM(status = 'concluida') AS completed, SUM(status = 'em_andamento') AS in_progress, SUM(status = 'atrasada') AS overdue, SUM(status = 'planejada') AS planned FROM goals`,
  );
  const byStatus = await queryRows<{ status: string; total: number }>(
    pool,
    "SELECT status, COUNT(*) AS total FROM goals GROUP BY status ORDER BY status",
  );
  const byMonth = await queryRows<{ month: string; total: number; average_progress: number }>(
    pool,
    "SELECT DATE_FORMAT(period_start, '%Y-%m') AS month, COUNT(*) AS total, COALESCE(AVG(LEAST((current_value / NULLIF(target_value, 0)) * 100, 100)), 0) AS average_progress FROM goals GROUP BY DATE_FORMAT(period_start, '%Y-%m') ORDER BY month",
  );
  return {
    total: Number(summary?.total ?? 0),
    average_progress: Number(summary?.average_progress ?? 0),
    completed: Number(summary?.completed ?? 0),
    in_progress: Number(summary?.in_progress ?? 0),
    overdue: Number(summary?.overdue ?? 0),
    planned: Number(summary?.planned ?? 0),
    by_status: byStatus.map((row) => ({ ...row, total: Number(row.total) })),
    by_month: byMonth.map((row) => ({
      ...row,
      total: Number(row.total),
      average_progress: Number(row.average_progress),
    })),
  };
}
