import type { Pool, RowDataPacket } from "mysql2/promise";
import { z } from "zod";
import { env } from "../config/env.js";
import { getPool } from "../db/pool.js";
import {
  createGithubInstallationClient,
  GithubInstallationRequestError,
} from "../github/installations.js";
import { recordGithubIssueClosure } from "./github-activities.js";

const POLL_INTERVAL_MS = 120_000;
const PAGE_SIZE = 100;
const MAX_ETAGS = 5000;

const issueSchema = z.object({
  id: z.number().int().positive().safe(),
  state: z.enum(["open", "closed"]),
  state_reason: z.string().nullish(),
  closed_at: z.string().datetime({ offset: true }).nullish(),
});

type LinkedIssueRow = RowDataPacket & {
  github_issue_id: number | string;
  github_issue_url: string;
};

type PollingCycle = {
  pool: Pool;
  client: ReturnType<typeof createGithubInstallationClient>;
  installations: Map<string, number | null>;
  etags: Map<string, string>;
  stillActive: () => boolean;
};

function issueLocation(url: string) {
  const match = /^https:\/\/github\.com\/([\w-]+)\/([\w.-]+)\/issues\/([1-9]\d*)\/?$/i.exec(url);
  if (!match || match[2] === "." || match[2] === "..") return null;
  const repository = `${match[1]}/${match[2]}`.toLowerCase();
  return { repository, path: `/repos/${repository}/issues/${match[3]}` };
}

async function checkLinkedIssue(row: LinkedIssueRow, cycle: PollingCycle) {
  const location = issueLocation(row.github_issue_url);
  if (!location) return;
  const { pool, client, installations, etags, stillActive } = cycle;
  if (!installations.has(location.repository)) {
    // A failed installation lookup should not be repeated for every Issue in that repository.
    installations.set(location.repository, null);
    installations.set(location.repository, await client.getInstallationId(location.repository));
  }
  const installation = installations.get(location.repository);
  if (!installation || !stillActive()) return;
  const id = String(row.github_issue_id);
  const response = await client.getIssue(installation, location.path, etags.get(id));
  if (response.status === 304) return;
  const issue = issueSchema.parse(await response.json());
  if (String(issue.id) !== id) throw new Error("A Issue retornada não corresponde ao vínculo.");
  if (!stillActive()) return;
  if (issue.state === "closed" && issue.closed_at) {
    await recordGithubIssueClosure(pool, {
      id: issue.id,
      closedAt: new Date(issue.closed_at),
      reason: issue.state_reason ?? null,
    });
  }
  const etag = response.headers.get("etag");
  etags.delete(id);
  if (etag) etags.set(id, etag);
  if (etags.size > MAX_ETAGS) etags.delete(etags.keys().next().value!);
}

export function createGithubIssuePoller() {
  let current: {
    clientId: string;
    pem: string;
    client: ReturnType<typeof createGithubInstallationClient>;
  } | null = null;
  const etags = new Map<string, string>();
  let running = false;
  let retryAt = 0;
  let cursor = "0";

  return async function pollGithubIssues(pool: Pool) {
    if (running) return;
    const {
      GITHUB_ISSUE_SYNC_MODE: mode,
      GITHUB_APP_CLIENT_ID: clientId,
      GITHUB_APP_PRIVATE_KEY: pem,
    } = env;
    if (mode !== "polling" || !clientId || !pem) {
      current = null;
      etags.clear();
      cursor = "0";
      retryAt = 0;
      return;
    }

    running = true;
    let failures = 0;
    let firstError: unknown;
    try {
      if (current?.clientId !== clientId || current.pem !== pem) {
        current = { clientId, pem, client: createGithubInstallationClient(clientId, pem) };
        etags.clear();
        cursor = "0";
        retryAt = 0;
      }
      if (Date.now() < retryAt) return;

      const stillActive = () =>
        env.GITHUB_ISSUE_SYNC_MODE === "polling" &&
        env.GITHUB_APP_CLIENT_ID === clientId &&
        env.GITHUB_APP_PRIVATE_KEY === pem;
      const cycle = { pool, client: current.client, installations: new Map(), etags, stillActive };

      while (stillActive()) {
        const [rows] = await pool.execute<LinkedIssueRow[]>(
          `SELECT github_issue_id, github_issue_url FROM activities
           WHERE github_issue_id > ? AND github_issue_url IS NOT NULL
           ORDER BY github_issue_id LIMIT ?`,
          [cursor, PAGE_SIZE],
        );
        for (const row of rows) {
          if (!stillActive()) return;
          try {
            await checkLinkedIssue(row, cycle);
          } catch (error) {
            failures++;
            firstError ??= error;
            if (error instanceof GithubInstallationRequestError && error.retryAt) {
              retryAt = error.retryAt;
              return;
            }
          }
          cursor = String(row.github_issue_id);
        }
        if (rows.length < PAGE_SIZE) {
          cursor = "0";
          return;
        }
      }
    } finally {
      running = false;
      if (failures) {
        const cause =
          firstError instanceof GithubInstallationRequestError
            ? `HTTP ${firstError.status}`
            : "erro de rede, dados ou banco";
        console.warn(
          `[atlas-api] GitHub issue polling falhou em ${failures} consulta(s), primeira falha: ${cause}`,
        );
      }
    }
  };
}

export function startGithubIssuePolling() {
  const pollGithubIssues = createGithubIssuePoller();
  function run() {
    const pool = getPool();
    if (pool) {
      void pollGithubIssues(pool).catch(() => {
        console.warn("[atlas-api] Não foi possível executar a consulta periódica do GitHub.");
      });
    }
  }
  void run();
  setInterval(run, POLL_INTERVAL_MS).unref();
}
