import { randomUUID } from "node:crypto";
import type { Pool, PoolConnection, ResultSetHeader } from "mysql2/promise";
import type { ActivityRow, DashboardSummary, ProjectRow, RequesterRow } from "./types.js";
import type {
  ActivityInput,
  ProjectInput,
  RequesterInput,
  ListActivitiesQuery,
  ListProjectsQuery,
  ListRequestersQuery,
} from "./schemas.js";

async function queryRows<T>(pool: Pool | PoolConnection, sql: string, values: unknown[] = []) {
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

async function queryCount(pool: Pool, sql: string, values: unknown[] = []) {
  const rows = await queryRows<{ total?: number }>(pool, sql, values);
  return Number(rows[0]?.total ?? 0);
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

function serializeStringArray(value: unknown): string {
  const list = Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : [];
  return JSON.stringify(list);
}

function toDateValue(value: unknown) {
  if (value === null || value === undefined || value === "") return null;
  if (value instanceof Date) return value;
  if (typeof value === "string") {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? value : parsed;
  }
  return value;
}

function toDateOnlyValue(value: unknown) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string") return value;
  return value.slice(0, 10);
}

function normalizeGithubText(value: unknown) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function normalizeGithubArray(value: unknown) {
  const items = normalizeStringArray(value);
  return items.length ? items : [];
}

async function findProjectGithubById(pool: Pool | PoolConnection, projectId: string) {
  const rows = await queryRows<{
    has_github: number | boolean;
    github_repo_url: string | null;
    github_collaborators: string[] | string | null;
  }>(
    pool,
    "SELECT has_github, github_repo_url, github_collaborators FROM projects WHERE id = ? LIMIT 1",
    [projectId],
  );

  const project = rows[0];
  if (!project) return null;

  return {
    has_github: Boolean(project.has_github),
    github_repo_url: project.github_repo_url,
    github_collaborators: normalizeStringArray(project.github_collaborators),
  };
}

export async function listProjects(
  pool: Pool,
  params: ListProjectsQuery,
  userId: string,
  userEmail: string,
  canManageAll = false,
) {
  const where: string[] = canManageAll
    ? []
    : [
        "(created_by = ? OR JSON_CONTAINS(COALESCE(shared_with, JSON_ARRAY()), JSON_QUOTE(?)) OR JSON_CONTAINS(COALESCE(shared_with, JSON_ARRAY()), JSON_QUOTE(?)))",
      ];
  const values: unknown[] = canManageAll ? [] : [userId, userId, userEmail];

  if (params.status) {
    where.push("status = ?");
    values.push(params.status);
  }

  if (params.id) {
    where.push("id = ?");
    values.push(params.id);
  }

  const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const data = (
    await queryRows<ProjectRow>(
      pool,
      `SELECT * FROM projects ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...values, params.limit, params.offset],
    )
  ).map((row) => ({
    ...row,
    has_github: Boolean(row.has_github),
    github_repo_url: row.github_repo_url,
    github_collaborators: normalizeStringArray(row.github_collaborators),
    tags: normalizeStringArray(row.tags),
    shared_with: normalizeStringArray(row.shared_with),
  }));
  const total = await queryCount(
    pool,
    `SELECT COUNT(*) AS total FROM projects ${whereClause}`,
    values,
  );

  return { data, total };
}

export async function createProject(pool: Pool, input: ProjectInput, createdBy: string | null) {
  const id = randomUUID();
  await execute(
    pool,
    `INSERT INTO projects (
      id, name, description, project_type, parent_id, owner_id, status,
      start_date, end_date_planned, end_date_actual, has_github, github_repo_url, github_collaborators, tags, shared_with, notes, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.name ?? null,
      input.description ?? null,
      input.project_type ?? null,
      input.parent_id ?? null,
      input.owner_id ?? null,
      input.status ?? "planejado",
      toDateOnlyValue(input.start_date),
      toDateOnlyValue(input.end_date_planned),
      toDateOnlyValue(input.end_date_actual),
      Boolean(
        input.has_github ||
        normalizeGithubText(input.github_repo_url) ||
        normalizeGithubArray(input.github_collaborators).length,
      ),
      normalizeGithubText(input.github_repo_url),
      serializeStringArray(input.github_collaborators),
      serializeStringArray(input.tags),
      serializeStringArray(input.shared_with),
      input.notes ?? null,
      createdBy,
    ],
  );
  return id;
}

export async function updateProject(
  pool: Pool,
  id: string,
  input: ProjectInput,
  userId: string,
  canManageAll = false,
) {
  const [result] = await execute(
    pool,
    `UPDATE projects SET
      name = ?, description = ?, project_type = ?, parent_id = ?, owner_id = ?, status = ?,
      start_date = ?, end_date_planned = ?, end_date_actual = ?, has_github = ?, github_repo_url = ?, github_collaborators = ?, tags = ?, shared_with = ?, notes = ?
    WHERE id = ? AND (created_by = ? OR ? = 1)`,
    [
      input.name ?? null,
      input.description ?? null,
      input.project_type ?? null,
      input.parent_id ?? null,
      input.owner_id ?? null,
      input.status ?? "planejado",
      toDateOnlyValue(input.start_date),
      toDateOnlyValue(input.end_date_planned),
      toDateOnlyValue(input.end_date_actual),
      Boolean(
        input.has_github ||
        normalizeGithubText(input.github_repo_url) ||
        normalizeGithubArray(input.github_collaborators).length,
      ),
      normalizeGithubText(input.github_repo_url),
      serializeStringArray(input.github_collaborators),
      serializeStringArray(input.tags),
      serializeStringArray(input.shared_with),
      input.notes ?? null,
      id,
      userId,
      canManageAll ? 1 : 0,
    ],
  );
  return result.affectedRows;
}

export async function deleteProject(pool: Pool, id: string, userId: string, canManageAll = false) {
  const [result] = await execute(
    pool,
    "DELETE FROM projects WHERE id = ? AND (created_by = ? OR ? = 1)",
    [id, userId, canManageAll ? 1 : 0],
  );
  return result.affectedRows;
}

export async function listRequesters(
  pool: Pool,
  params: ListRequestersQuery,
  userId: string,
  canManageAll = false,
) {
  const where: string[] = canManageAll ? [] : ["created_by = ?"];
  const values: unknown[] = canManageAll ? [] : [userId];

  if (params.search) {
    where.push("name LIKE ?");
    values.push(`%${params.search}%`);
  }

  const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const data = await queryRows<RequesterRow>(
    pool,
    `SELECT * FROM requesters ${whereClause} ORDER BY name ASC LIMIT ? OFFSET ?`,
    [...values, params.limit, params.offset],
  );
  const total = await queryCount(
    pool,
    `SELECT COUNT(*) AS total FROM requesters ${whereClause}`,
    values,
  );

  return { data, total };
}

export async function createRequester(pool: Pool, input: RequesterInput, createdBy: string | null) {
  const id = randomUUID();
  await execute(
    pool,
    `INSERT INTO requesters (id, name, email, area, phone, notes, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.name ?? null,
      input.email ?? null,
      input.area ?? null,
      input.phone ?? null,
      input.notes ?? null,
      createdBy,
    ],
  );
  return id;
}

export async function updateRequester(
  pool: Pool,
  id: string,
  input: RequesterInput,
  userId: string,
  canManageAll = false,
) {
  const [result] = await execute(
    pool,
    `UPDATE requesters SET name = ?, email = ?, area = ?, phone = ?, notes = ? WHERE id = ? AND (created_by = ? OR ? = 1)`,
    [
      input.name ?? null,
      input.email ?? null,
      input.area ?? null,
      input.phone ?? null,
      input.notes ?? null,
      id,
      userId,
      canManageAll ? 1 : 0,
    ],
  );
  return result.affectedRows;
}

export async function deleteRequester(
  pool: Pool,
  id: string,
  userId: string,
  canManageAll = false,
) {
  const [result] = await execute(
    pool,
    "DELETE FROM requesters WHERE id = ? AND (created_by = ? OR ? = 1)",
    [id, userId, canManageAll ? 1 : 0],
  );
  return result.affectedRows;
}

export async function listActivities(
  pool: Pool,
  params: ListActivitiesQuery,
  userId: string,
  userEmail: string,
  canManageAll = false,
) {
  const where: string[] = canManageAll
    ? []
    : [
        params.editable_only
          ? "created_by = ?"
          : "(created_by = ? OR JSON_CONTAINS(COALESCE(shared_with, JSON_ARRAY()), JSON_QUOTE(?)) OR JSON_CONTAINS(COALESCE(shared_with, JSON_ARRAY()), JSON_QUOTE(?)))",
      ];
  const values: unknown[] = canManageAll ? [] : [userId];
  if (!canManageAll && !params.editable_only) values.push(userId, userEmail);

  if (params.status) {
    where.push("status = ?");
    values.push(params.status);
  }
  if (params.priority) {
    where.push("priority = ?");
    values.push(params.priority);
  }
  if (params.project_id) {
    where.push("project_id = ?");
    values.push(params.project_id);
  }
  if (params.requester_id) {
    where.push("requester_id = ?");
    values.push(params.requester_id);
  }
  if (params.search) {
    where.push("name LIKE ?");
    values.push("%" + params.search + "%");
  }
  if (params.start_from) {
    where.push("start_at >= ?");
    values.push(params.start_from + " 00:00:00");
  }
  if (params.start_to) {
    where.push("start_at < DATE_ADD(?, INTERVAL 1 DAY)");
    values.push(params.start_to);
  }
  if (params.due_from) {
    where.push("due_at >= ?");
    values.push(params.due_from + " 00:00:00");
  }
  if (params.due_to) {
    where.push("due_at < DATE_ADD(?, INTERVAL 1 DAY)");
    values.push(params.due_to);
  }

  const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const rows = await queryRows<ActivityRow>(
    pool,
    `SELECT * FROM activities ${whereClause} ORDER BY priority_score DESC, created_at DESC LIMIT ? OFFSET ?`,
    [...values, params.limit, params.offset],
  );
  const data = rows.map((row) => ({
    ...row,
    has_github: Boolean(row.has_github),
    github_collaborators: normalizeStringArray(row.github_collaborators),
    tags: normalizeStringArray(row.tags),
    shared_with: normalizeStringArray(row.shared_with),
  }));
  const total = await queryCount(
    pool,
    `SELECT COUNT(*) AS total FROM activities ${whereClause}`,
    values,
  );

  return { data, total };
}

export async function createActivity(
  pool: Pool | PoolConnection,
  input: ActivityInput,
  createdBy: string | null,
) {
  const id = randomUUID();
  const tags = Array.isArray(input.tags)
    ? input.tags.filter((tag): tag is string => typeof tag === "string")
    : [];
  const projectGithub = input.project_id
    ? await findProjectGithubById(pool, String(input.project_id))
    : null;
  const githubRepoUrl =
    normalizeGithubText(input.github_repo_url) ?? projectGithub?.github_repo_url ?? null;
  const githubCollaborators = normalizeGithubArray(input.github_collaborators);
  const finalGithubCollaborators = githubCollaborators.length
    ? githubCollaborators
    : (projectGithub?.github_collaborators ?? []);
  const hasGithub = Boolean(
    input.has_github ||
    githubRepoUrl ||
    finalGithubCollaborators.length ||
    projectGithub?.has_github,
  );

  await execute(
    pool,
    `INSERT INTO activities (
      id, name, description, category, activity_type, status, external_id, demand_code,
      start_at, due_at, completed_at, estimated_hours, spent_hours, priority, urgency, impact,
      project_id, requester_id, assignee_id, has_github, github_repo_url, github_collaborators, github_issue_number,
      github_issue_url, github_pr_number, github_pr_url, tags, shared_with, notes, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.name ?? null,
      input.description ?? null,
      input.category ?? null,
      input.activity_type ?? null,
      input.status ?? "backlog",
      input.external_id ?? null,
      input.demand_code ?? null,
      toDateValue(input.start_at),
      toDateValue(input.due_at),
      toDateValue(input.completed_at),
      input.estimated_hours ?? null,
      input.spent_hours ?? 0,
      input.priority ?? "media",
      input.urgency ?? "media",
      input.impact ?? "medio",
      input.project_id ?? null,
      input.requester_id ?? null,
      input.assignee_id ?? null,
      hasGithub ? 1 : 0,
      githubRepoUrl,
      serializeStringArray(finalGithubCollaborators),
      input.github_issue_number ?? null,
      input.github_issue_url ?? null,
      input.github_pr_number ?? null,
      input.github_pr_url ?? null,
      serializeStringArray(tags),
      serializeStringArray(input.shared_with),
      input.notes ?? null,
      createdBy,
    ],
  );
  return id;
}

export async function updateActivity(
  pool: Pool | PoolConnection,
  id: string,
  input: ActivityInput,
  userId: string,
  canManageAll = false,
) {
  const tags = Array.isArray(input.tags)
    ? input.tags.filter((tag): tag is string => typeof tag === "string")
    : [];
  const projectGithub = input.project_id
    ? await findProjectGithubById(pool, String(input.project_id))
    : null;
  const githubRepoUrl =
    normalizeGithubText(input.github_repo_url) ?? projectGithub?.github_repo_url ?? null;
  const githubCollaborators = normalizeGithubArray(input.github_collaborators);
  const finalGithubCollaborators = githubCollaborators.length
    ? githubCollaborators
    : (projectGithub?.github_collaborators ?? []);
  const hasGithub = Boolean(
    input.has_github ||
    githubRepoUrl ||
    finalGithubCollaborators.length ||
    projectGithub?.has_github,
  );

  const [result] = await execute(
    pool,
    `UPDATE activities SET
      name = ?, description = ?, category = ?, activity_type = ?, status = ?, external_id = ?, demand_code = ?,
      start_at = ?, due_at = ?, completed_at = ?, estimated_hours = ?, spent_hours = ?, priority = ?, urgency = ?, impact = ?,
      project_id = ?, requester_id = ?, assignee_id = ?, has_github = IF(github_issue_id IS NULL, ?, 1),
      github_repo_url = ?, github_collaborators = ?, github_issue_number = IF(github_issue_id IS NULL, ?, github_issue_number),
      github_issue_url = IF(github_issue_id IS NULL, ?, github_issue_url), github_pr_number = ?, github_pr_url = ?, tags = ?, shared_with = ?, notes = ?
    WHERE id = ? AND (created_by = ? OR ? = 1)`,
    [
      input.name ?? null,
      input.description ?? null,
      input.category ?? null,
      input.activity_type ?? null,
      input.status ?? "backlog",
      input.external_id ?? null,
      input.demand_code ?? null,
      toDateValue(input.start_at),
      toDateValue(input.due_at),
      toDateValue(input.completed_at),
      input.estimated_hours ?? null,
      input.spent_hours ?? 0,
      input.priority ?? "media",
      input.urgency ?? "media",
      input.impact ?? "medio",
      input.project_id ?? null,
      input.requester_id ?? null,
      input.assignee_id ?? null,
      hasGithub ? 1 : 0,
      githubRepoUrl,
      serializeStringArray(finalGithubCollaborators),
      input.github_issue_number ?? null,
      input.github_issue_url ?? null,
      input.github_pr_number ?? null,
      input.github_pr_url ?? null,
      serializeStringArray(tags),
      serializeStringArray(input.shared_with),
      input.notes ?? null,
      id,
      userId,
      canManageAll ? 1 : 0,
    ],
  );
  return result.affectedRows;
}

export async function deleteActivity(pool: Pool, id: string, userId: string, canManageAll = false) {
  const [result] = await execute(
    pool,
    "DELETE FROM activities WHERE id = ? AND (created_by = ? OR ? = 1)",
    [id, userId, canManageAll ? 1 : 0],
  );
  return result.affectedRows;
}

export async function getDashboardSummary(
  pool: Pool,
  userId: string,
  userEmail: string,
  canManageAll = false,
): Promise<DashboardSummary> {
  const activityScope = canManageAll
    ? ""
    : "WHERE created_by = ? OR JSON_CONTAINS(COALESCE(shared_with, JSON_ARRAY()), JSON_QUOTE(?)) OR JSON_CONTAINS(COALESCE(shared_with, JSON_ARRAY()), JSON_QUOTE(?))";
  const scopeValues = canManageAll ? [] : [userId, userId, userEmail];
  const activityRows = await queryRows<{
    total?: number;
    abertas?: number;
    em_andamento?: number;
    concluidas?: number;
    atrasadas?: number;
  }>(
    pool,
    `SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN status IN ('backlog', 'planejada') THEN 1 ELSE 0 END) AS abertas,
      SUM(CASE WHEN status IN ('em_desenvolvimento', 'em_homologacao') THEN 1 ELSE 0 END) AS em_andamento,
      SUM(CASE WHEN status = 'concluida' THEN 1 ELSE 0 END) AS concluidas,
      SUM(CASE WHEN due_at IS NOT NULL AND due_at < NOW() AND status <> 'concluida' THEN 1 ELSE 0 END) AS atrasadas
    FROM activities ${activityScope}`,
    scopeValues,
  );

  const projectRows = await queryRows<{
    total?: number;
    ativos?: number;
    concluidos?: number;
  }>(
    pool,
    `SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN status IN ('planejado', 'em_andamento', 'pausado') THEN 1 ELSE 0 END) AS ativos,
      SUM(CASE WHEN status = 'concluido' THEN 1 ELSE 0 END) AS concluidos
    FROM projects ${activityScope}`,
    scopeValues,
  );

  return {
    activities: {
      total: Number(activityRows[0]?.total ?? 0),
      abertas: Number(activityRows[0]?.abertas ?? 0),
      em_andamento: Number(activityRows[0]?.em_andamento ?? 0),
      concluidas: Number(activityRows[0]?.concluidas ?? 0),
      atrasadas: Number(activityRows[0]?.atrasadas ?? 0),
    },
    projects: {
      total: Number(projectRows[0]?.total ?? 0),
      ativos: Number(projectRows[0]?.ativos ?? 0),
      concluidos: Number(projectRows[0]?.concluidos ?? 0),
    },
  };
}
