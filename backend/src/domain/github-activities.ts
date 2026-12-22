import type { Pool, RowDataPacket } from "mysql2/promise";
import type { AuthenticatedRequest } from "../middleware/auth.js";
import { createActivity } from "./repository.js";
import { canAccessActivity, createActivityComment, createActivityEvent } from "./operational.js";
import type { ActivityInput } from "./schemas.js";

type Actor = NonNullable<AuthenticatedRequest["auth"]>;

type IssueReference = {
  id: number;
  number: number;
  url: string;
  repoUrl: string;
  closedAt: Date | null;
};

type ActivityLink = { activity_id: string } | { activity: ActivityInput };

function canManageAll(actor: Actor) {
  return actor.roles.includes("admin") || actor.roles.includes("gestor");
}

export async function visibleGithubActivityLinks(pool: Pool, issueIds: number[], actor: Actor) {
  if (!issueIds.length) return new Map<number, string>();
  const unrestricted = canManageAll(actor);
  const [rows] = await pool.query<(RowDataPacket & { id: string; github_issue_id: number })[]>(
    `SELECT id, github_issue_id FROM activities WHERE github_issue_id IN (?)
     ${unrestricted ? "" : "AND (created_by = ? OR JSON_CONTAINS(COALESCE(shared_with, JSON_ARRAY()), JSON_QUOTE(?)) OR JSON_CONTAINS(COALESCE(shared_with, JSON_ARRAY()), JSON_QUOTE(?)))"}`,
    unrestricted ? [issueIds] : [issueIds, actor.userId, actor.userId, actor.email],
  );
  return new Map(rows.map((row) => [Number(row.github_issue_id), row.id]));
}

async function findExistingLink(pool: Pool, issueId: number, actor: Actor) {
  const [rows] = await pool.execute<(RowDataPacket & { id: string })[]>(
    "SELECT id FROM activities WHERE github_issue_id = ?",
    [issueId],
  );
  const id = rows[0]?.id;
  if (!id) return null;
  if (!(await canAccessActivity(pool, id, actor.userId, actor.email, canManageAll(actor)))) {
    throw Object.assign(new Error("Esta Issue já está vinculada a uma atividade."), {
      status: 409,
    });
  }
  return { id, already_linked: true };
}

function issueUrlKey(url: string | null) {
  return url?.trim().replace(/\/+$/, "").toLowerCase() ?? "";
}

export async function attachGithubIssue(
  pool: Pool,
  issue: IssueReference,
  input: ActivityLink,
  actor: Actor,
) {
  const existing = await findExistingLink(pool, issue.id, actor);
  if (existing) return existing;

  try {
    return await saveGithubIssueLink(pool, issue, input, actor);
  } catch (error) {
    if ((error as { code?: string }).code === "ER_DUP_ENTRY") {
      const concurrent = await findExistingLink(pool, issue.id, actor);
      if (concurrent) return concurrent;
    }
    throw error;
  }
}

async function saveGithubIssueLink(
  pool: Pool,
  issue: IssueReference,
  input: ActivityLink,
  actor: Actor,
) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const create = "activity" in input;
    const [legacy] = await connection.execute<(RowDataPacket & { id: string })[]>(
      `SELECT id FROM activities WHERE github_issue_id IS NULL
       AND LOWER(TRIM(TRAILING '/' FROM TRIM(github_issue_url))) = ?
       ORDER BY (id = ?) DESC LIMIT 1`,
      [issueUrlKey(issue.url), create ? "" : input.activity_id],
    );
    if (legacy[0] && (create || legacy[0].id !== input.activity_id)) {
      throw Object.assign(new Error("Vincule esta Issue à atividade que já tem sua URL."), {
        status: 409,
      });
    }
    let id: string;
    if (create) {
      id = await createActivity(
        connection,
        { ...input.activity, github_repo_url: issue.repoUrl, has_github: true },
        actor.userId,
      );
    } else {
      const [rows] = await connection.execute<
        (RowDataPacket & { github_issue_id: number | null; github_issue_url: string | null })[]
      >(
        `SELECT github_issue_id, github_issue_url FROM activities
         WHERE id = ? AND (created_by = ? OR ? = 1) FOR UPDATE`,
        [input.activity_id, actor.userId, canManageAll(actor) ? 1 : 0],
      );
      const activity = rows[0];
      if (!activity) {
        throw Object.assign(new Error("Atividade não encontrada para edição."), { status: 404 });
      }
      if (Number(activity.github_issue_id) === issue.id) {
        await connection.commit();
        return { id: input.activity_id, already_linked: true };
      }
      const currentIssueUrl = issueUrlKey(activity.github_issue_url);
      if (
        activity.github_issue_id ||
        (currentIssueUrl && currentIssueUrl !== issueUrlKey(issue.url))
      ) {
        throw Object.assign(new Error("Esta atividade já tem outra Issue vinculada."), {
          status: 409,
        });
      }
      id = input.activity_id;
    }

    const linkedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
    await connection.execute(
      `UPDATE activities SET github_issue_id = ?, github_issue_linked_at = ?,
       github_issue_last_closed_at = ?, has_github = 1, github_issue_number = ?,
       github_issue_url = ?, github_repo_url = COALESCE(NULLIF(TRIM(github_repo_url), ''), ?)
       WHERE id = ?`,
      [issue.id, linkedAt, issue.closedAt, String(issue.number), issue.url, issue.repoUrl, id],
    );
    await createActivityEvent(connection, {
      activityId: id,
      actorId: actor.userId,
      eventType: create ? "created" : "github_issue_linked",
      summary: create
        ? "Atividade criada a partir de Issue do GitHub"
        : "Issue do GitHub vinculada",
      details: JSON.stringify({ github_issue_id: issue.id, github_issue_url: issue.url }),
    });
    await connection.commit();
    return { id, already_linked: false };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

const issueClosureSummaries: Record<string, string> = {
  completed: "Issue fechada no GitHub como concluída",
  not_planned: "Issue fechada no GitHub como não planejada",
  duplicate: "Issue fechada no GitHub como duplicada",
};

export async function recordGithubIssueClosure(
  pool: Pool,
  issue: { id: number; closedAt: Date; reason: string | null },
) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<
      (RowDataPacket & {
        id: string;
        status: string;
        github_issue_linked_at: Date;
        github_issue_last_closed_at: Date | null;
      })[]
    >(
      `SELECT id, status, github_issue_linked_at, github_issue_last_closed_at FROM activities
       WHERE github_issue_id = ? FOR UPDATE`,
      [issue.id],
    );
    const activity = rows[0];
    if (
      activity &&
      issue.closedAt >= activity.github_issue_linked_at &&
      (!activity.github_issue_last_closed_at ||
        issue.closedAt > activity.github_issue_last_closed_at)
    ) {
      const shouldComplete = issue.reason === "completed" && activity.status !== "concluida";
      await connection.execute(
        "UPDATE activities SET github_issue_last_closed_at = ? WHERE id = ?",
        [issue.closedAt, activity.id],
      );
      if (shouldComplete) {
        await connection.execute(
          "UPDATE activities SET status = 'concluida', completed_at = ? WHERE id = ?",
          [issue.closedAt, activity.id],
        );
      }
      const closure = issueClosureSummaries[issue.reason ?? ""] ?? "Issue fechada no GitHub";
      await createActivityComment(connection, {
        activityId: activity.id,
        authorId: null,
        content: closure + (shouldComplete ? ". Atividade concluída automaticamente." : "."),
      });
      await createActivityEvent(connection, {
        activityId: activity.id,
        actorId: null,
        eventType: shouldComplete ? "github_issue_completed" : "github_issue_closed",
        summary: shouldComplete ? "Atividade concluída pelo GitHub" : closure,
        details: JSON.stringify({ github_issue_id: issue.id, state_reason: issue.reason }),
      });
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
