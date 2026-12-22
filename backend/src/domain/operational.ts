import { randomUUID } from "node:crypto";
import type { Pool, PoolConnection, ResultSetHeader } from "mysql2/promise";
import type { ActivityRow } from "./types.js";

async function queryRows<T>(pool: Pool, sql: string, values: unknown[] = []) {
  const db = pool as unknown as {
    query: (...args: unknown[]) => Promise<[unknown, unknown]>;
    execute: (...args: unknown[]) => Promise<[unknown, unknown]>;
  };
  const [rows] = await db.query(sql, values);
  return rows as T[];
}

async function execute(pool: Pool | PoolConnection, sql: string, values: unknown[] = []) {
  const db = pool as unknown as {
    query: (...args: unknown[]) => Promise<[unknown, unknown]>;
    execute: (...args: unknown[]) => Promise<[unknown, unknown]>;
  };
  return (await db.execute(sql, values)) as [ResultSetHeader, unknown[]];
}

function normalizeStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter(
      (item): item is string => typeof item === "string" && item.trim().length > 0,
    );
  }
  if (typeof value === "string" && value.trim()) {
    try {
      return normalizeStringArray(JSON.parse(value));
    } catch {
      return [];
    }
  }
  return [];
}

function parseDate(value: string | null) {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatDays(value: number) {
  return value === 1 ? "1 dia" : `${value} dias`;
}

function computeOperationalFacts(activity: ActivityRow) {
  const now = Date.now();
  const createdAt = new Date(activity.created_at).getTime();
  const dueAt = parseDate(activity.due_at);
  const daysOpen = Math.max(0, Math.floor((now - createdAt) / 86_400_000));
  const daysOverdue = dueAt ? Math.max(0, Math.floor((now - dueAt.getTime()) / 86_400_000)) : 0;
  const dueToday =
    dueAt &&
    new Date(dueAt).toISOString().slice(0, 10) === new Date(now).toISOString().slice(0, 10);
  const blocked = activity.status === "bloqueada";
  const overdue = Boolean(dueAt && dueAt.getTime() < now && activity.status !== "concluida");
  const critical = activity.priority_score >= 9 || activity.priority === "critica";

  let severity: "low" | "medium" | "high" = "low";
  if (blocked || overdue) severity = "high";
  else if (critical || dueToday || daysOpen >= 7) severity = "medium";

  const reason = blocked
    ? "Item bloqueado"
    : overdue
      ? `Vencido há ${formatDays(daysOverdue)}`
      : dueToday
        ? "Vence hoje"
        : critical
          ? "Score crítico"
          : daysOpen >= 7
            ? `Aberto há ${formatDays(daysOpen)}`
            : "Dentro do prazo";

  const action = blocked
    ? "Escalonar bloqueio"
    : overdue
      ? "Cobrar responsável"
      : dueToday
        ? "Revisar hoje"
        : critical
          ? "Priorizar execução"
          : "Monitorar";

  const escalation = blocked
    ? "Sinalizar impedimento e remover dependência"
    : overdue
      ? "Abrir alerta de atraso"
      : dueToday
        ? "Confirmar andamento ainda hoje"
        : critical
          ? "Preparar resposta rápida"
          : "Sem escalonamento imediato";

  const attentionScore =
    activity.priority_score * 10 +
    (blocked ? 50 : 0) +
    (overdue ? 40 : 0) +
    (dueToday ? 20 : 0) +
    Math.min(daysOpen, 30);

  return {
    daysOpen,
    daysOverdue,
    dueToday,
    blocked,
    overdue,
    critical,
    severity,
    reason,
    action,
    escalation,
    attentionScore,
  };
}

export async function canAccessActivity(
  pool: Pool,
  activityId: string,
  userId: string,
  userEmail: string,
  canManageAll = false,
) {
  const rows = await queryRows<{ allowed: number }>(
    pool,
    canManageAll
      ? "SELECT 1 AS allowed FROM activities WHERE id = ? LIMIT 1"
      : "SELECT 1 AS allowed FROM activities WHERE id = ? AND (created_by = ? OR JSON_CONTAINS(COALESCE(shared_with, JSON_ARRAY()), JSON_QUOTE(?)) OR JSON_CONTAINS(COALESCE(shared_with, JSON_ARRAY()), JSON_QUOTE(?))) LIMIT 1",
    canManageAll ? [activityId] : [activityId, userId, userId, userEmail],
  );
  return rows.length > 0;
}

export type OperationalAttentionItem = {
  id: string;
  name: string;
  status: ActivityRow["status"];
  priority: ActivityRow["priority"];
  urgency: ActivityRow["urgency"];
  impact: ActivityRow["impact"];
  priority_score: number;
  due_at: string | null;
  created_at: string;
  days_open: number;
  days_overdue: number;
  attention_score: number;
  reason: string;
  action: string;
  escalation: string;
  severity: "low" | "medium" | "high";
  has_github: boolean;
  project_id: string | null;
  requester_id: string | null;
};

export type ActivityCommentRow = {
  id: string;
  activity_id: string;
  author_id: string | null;
  content: string;
  created_at: string;
  updated_at: string;
  author_name: string | null;
  author_email: string | null;
};

export type ActivityEventRow = {
  id: string;
  activity_id: string;
  actor_id: string | null;
  event_type: string;
  summary: string;
  details: string | null;
  created_at: string;
  actor_name: string | null;
  actor_email: string | null;
};

export async function listOperationalAttention(
  pool: Pool,
  userId: string,
  userEmail: string,
  limit = 8,
  canManageAll = false,
) {
  const activities = await queryRows<ActivityRow>(
    pool,
    canManageAll
      ? "SELECT * FROM activities ORDER BY priority_score DESC, created_at DESC LIMIT ?"
      : "SELECT * FROM activities WHERE created_by = ? OR JSON_CONTAINS(COALESCE(shared_with, JSON_ARRAY()), JSON_QUOTE(?)) OR JSON_CONTAINS(COALESCE(shared_with, JSON_ARRAY()), JSON_QUOTE(?)) ORDER BY priority_score DESC, created_at DESC LIMIT ?",
    canManageAll ? [limit * 4] : [userId, userId, userEmail, limit * 4],
  );

  const data = activities
    .map((activity) => {
      const facts = computeOperationalFacts(activity);
      return {
        id: activity.id,
        name: activity.name,
        status: activity.status,
        priority: activity.priority,
        urgency: activity.urgency,
        impact: activity.impact,
        priority_score: activity.priority_score,
        due_at: activity.due_at,
        created_at: activity.created_at,
        days_open: facts.daysOpen,
        days_overdue: facts.daysOverdue,
        attention_score: facts.attentionScore,
        reason: facts.reason,
        action: facts.action,
        escalation: facts.escalation,
        severity: facts.severity,
        has_github: Boolean(activity.has_github),
        project_id: activity.project_id,
        requester_id: activity.requester_id,
      } satisfies OperationalAttentionItem;
    })
    .filter((item) => item.severity !== "low" || item.days_open >= 7 || item.due_at)
    .sort((a, b) => {
      if (a.severity !== b.severity) {
        return a.severity === "high"
          ? -1
          : b.severity === "high"
            ? 1
            : a.severity === "medium"
              ? -1
              : 1;
      }
      return b.attention_score - a.attention_score;
    })
    .slice(0, limit);

  return {
    data,
    total: data.length,
    blocked: data.filter((item) => item.severity === "high" && item.reason === "Item bloqueado")
      .length,
    overdue: data.filter((item) => item.reason.startsWith("Vencido")).length,
    due_today: data.filter((item) => item.reason === "Vence hoje").length,
    aging: data.filter((item) => item.days_open >= 7).length,
  };
}

export async function listActivityComments(pool: Pool, activityId: string) {
  const rows = await queryRows<ActivityCommentRow>(
    pool,
    `SELECT c.id, c.activity_id, c.author_id, c.content, c.created_at, c.updated_at, u.full_name AS author_name, u.email AS author_email
     FROM comments c
     LEFT JOIN users u ON u.id = c.author_id
     WHERE c.activity_id = ?
     ORDER BY c.created_at ASC`,
    [activityId],
  );
  return { data: rows, total: rows.length };
}

export async function createActivityComment(
  pool: Pool | PoolConnection,
  input: { activityId: string; authorId: string | null; content: string },
) {
  const id = randomUUID();
  await execute(
    pool,
    "INSERT INTO comments (id, activity_id, author_id, content) VALUES (?, ?, ?, ?)",
    [id, input.activityId, input.authorId, input.content],
  );
  return id;
}

export async function listActivityEvents(pool: Pool, activityId: string) {
  const rows = await queryRows<ActivityEventRow>(
    pool,
    `SELECT e.id, e.activity_id, e.actor_id, e.event_type, e.summary, e.details, e.created_at, u.full_name AS actor_name, u.email AS actor_email
     FROM activity_events e
     LEFT JOIN users u ON u.id = e.actor_id
     WHERE e.activity_id = ?
     ORDER BY e.created_at DESC`,
    [activityId],
  );
  return { data: rows, total: rows.length };
}

export async function createActivityEvent(
  pool: Pool | PoolConnection,
  input: {
    activityId: string;
    actorId: string | null;
    eventType: string;
    summary: string;
    details?: string | null;
  },
) {
  const id = randomUUID();
  await execute(
    pool,
    "INSERT INTO activity_events (id, activity_id, actor_id, event_type, summary, details) VALUES (?, ?, ?, ?, ?, ?)",
    [id, input.activityId, input.actorId, input.eventType, input.summary, input.details ?? null],
  );
  return id;
}
