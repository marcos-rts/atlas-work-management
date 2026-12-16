import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from "node:crypto";
import { Router, type Request, type Response } from "express";
import type { ExecuteValues, Pool, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { z } from "zod";
import { env, githubIssueSyncModeSchema } from "../config/env.js";
import { savePrivateConfig } from "../config/store.js";
import { getPool } from "../db/pool.js";
import { listProjects } from "../domain/repository.js";
import { activityBaseSchema } from "../domain/schemas.js";
import { attachGithubIssue, visibleGithubActivityLinks } from "../domain/github-activities.js";
import { githubAppSigningKey } from "../github/installations.js";
import { requireAuth, requireRoles, type AuthenticatedRequest } from "../middleware/auth.js";
import { rateLimit } from "../middleware/rate-limit.js";

export const personalRouter = Router();
personalRouter.use(requireAuth);
export const githubRouter = Router();
githubRouter.use(requireAuth);

const noteInputSchema = z.object({
  title: z.string().trim().max(255).default(""),
  body: z.string().trim().min(1).max(5_000),
});

const githubConfigSchema = z.object({
  client_id: z.string().trim().min(1).max(255),
  client_secret: z.string().trim().max(500).optional(),
  redirect_uri: z.string().trim().url().max(500),
  webhook_secret: z.string().trim().min(1).max(500).optional(),
  private_key: z.string().trim().min(1).max(16_384).optional(),
  issue_sync_mode: githubIssueSyncModeSchema.optional(),
});

const githubItemsQuerySchema = z.object({
  kind: z.enum(["issues", "pulls"]).default("issues"),
  scope: z.enum(["assigned", "created"]).default("assigned"),
  state: z.enum(["open", "closed", "all"]).default("open"),
});

const githubIssueParams = z.object({
  owner: z.string().regex(/^[\w-]{1,100}$/),
  repo: z
    .string()
    .regex(/^[\w.-]{1,100}$/)
    .refine((value) => value !== "." && value !== ".."),
  number: z.coerce.number().int().positive().safe(),
});

const githubIssueLinkSchema = z.union([
  z.object({ activity_id: z.string().uuid() }).strict(),
  z
    .object({
      activity: activityBaseSchema.pick({ name: true, description: true, project_id: true }),
    })
    .strict(),
]);

const githubIssueDetailsSchema = z.object({
  id: z.number().int().positive().safe(),
  number: z.number().int().positive().safe(),
  html_url: z.string().url(),
  repository_url: z.string().url(),
  title: z.string(),
  body: z.string().nullish(),
  closed_at: z.string().datetime({ offset: true }).nullish(),
  pull_request: z.unknown().optional(),
});

type PersonalNoteRow = RowDataPacket & {
  id: string;
  title: string;
  body: string;
  created_at: Date | string;
  updated_at: Date | string;
};

type GithubConnectionRow = RowDataPacket & {
  user_id: string;
  github_user_id: string | number;
  github_login: string;
  avatar_url: string | null;
  access_token_encrypted: string;
  refresh_token_encrypted: string | null;
  access_token_expires_at: Date | string | null;
  refresh_token_expires_at: Date | string | null;
  connected_at: Date | string;
};

type OAuthStateRow = RowDataPacket & {
  user_id: string;
  code_verifier: string;
};

type GithubTokenResponse = {
  access_token?: string;
  expires_in?: number;
  refresh_token?: string;
  refresh_token_expires_in?: number;
  error?: string;
};

type GithubSearchResult = {
  total_count?: number;
  incomplete_results?: boolean;
  items?: Array<{
    id: number;
    number: number;
    title: string;
    state: "open" | "closed";
    html_url: string;
    repository_url?: string;
    user?: { login?: string };
    labels?: Array<{ name: string }>;
    comments?: number;
    updated_at: string;
    pull_request?: { url: string };
  }>;
};

function authOf(req: Request) {
  return (req as AuthenticatedRequest).auth!;
}

function getPoolOrRespond(res: Response) {
  const pool = getPool();
  if (!pool) {
    res.status(503).json({ error: { message: "Database not configured", status: 503 } });
    return null;
  }
  return pool;
}

function encryptionKey() {
  if (!env.JWT_SECRET) throw new Error("JWT_SECRET is required to protect GitHub credentials");
  return createHash("sha256").update(`atlas:github-token:v1:${env.JWT_SECRET}`).digest();
}

function encryptToken(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), ciphertext].map((part) => part.toString("base64url")).join(".");
}

function decryptToken(value: string) {
  const [encodedIv, encodedTag, encodedCiphertext] = value.split(".");
  if (!encodedIv || !encodedTag || !encodedCiphertext) throw new Error("Invalid encrypted token");
  const decipher = createDecipheriv(
    "aes-256-gcm",
    encryptionKey(),
    Buffer.from(encodedIv, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(encodedTag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(encodedCiphertext, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function getRedirectUri(req: Request) {
  if (env.GITHUB_APP_REDIRECT_URI) return env.GITHUB_APP_REDIRECT_URI;
  const host = req.get("x-forwarded-host")?.split(",")[0]?.trim() || req.get("host");
  if (!host) throw new Error("Could not determine GitHub callback URL");
  const protocol = req.get("x-forwarded-proto")?.split(",")[0]?.trim() || req.protocol;
  return `${protocol}://${host}/api/github/callback`;
}

function getFrontendUrl(req: Request, result: "connected" | "error" | "denied") {
  const host = req.get("x-forwarded-host")?.split(",")[0]?.trim() || req.get("host");
  const protocol = req.get("x-forwarded-proto")?.split(",")[0]?.trim() || req.protocol;
  const base = env.PUBLIC_APP_URL || (host ? `${protocol}://${host}` : "http://localhost:5173");
  const url = new URL("/github", base);
  url.searchParams.set("github", result);
  return url.toString();
}

function isGithubAppConfigured() {
  return Boolean(env.GITHUB_APP_CLIENT_ID && env.GITHUB_APP_CLIENT_SECRET);
}

async function exchangeGithubToken(params: URLSearchParams): Promise<GithubTokenResponse> {
  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
    body: params,
    signal: AbortSignal.timeout(15_000),
  });
  const payload = (await response.json().catch(() => ({}))) as GithubTokenResponse;
  if (!response.ok || payload.error || !payload.access_token) {
    throw new Error("GitHub could not authorize this account");
  }
  return payload;
}

async function getGithubConnection(pool: Pool, userId: string) {
  const [rows] = await pool.execute<GithubConnectionRow[]>(
    `SELECT user_id, github_user_id, github_login, avatar_url, access_token_encrypted,
            refresh_token_encrypted, access_token_expires_at, refresh_token_expires_at, connected_at
       FROM user_github_connections WHERE user_id = ? LIMIT 1`,
    [userId],
  );
  return rows[0] ?? null;
}

function dateMillis(value: Date | string | null) {
  if (!value) return null;
  const time = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isFinite(time) ? time : null;
}

async function getValidGithubToken(pool: Pool, userId: string) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<GithubConnectionRow[]>(
      `SELECT user_id, github_user_id, github_login, avatar_url, access_token_encrypted,
              refresh_token_encrypted, access_token_expires_at, refresh_token_expires_at, connected_at
         FROM user_github_connections WHERE user_id = ? LIMIT 1 FOR UPDATE`,
      [userId],
    );
    const stored = rows[0];
    if (!stored) {
      await connection.rollback();
      return null;
    }

    const expiry = dateMillis(stored.access_token_expires_at);
    if (!expiry || expiry > Date.now() + 90_000) {
      const token = decryptToken(stored.access_token_encrypted);
      await connection.commit();
      return { token, login: stored.github_login };
    }

    const refreshExpiry = dateMillis(stored.refresh_token_expires_at);
    if (!stored.refresh_token_encrypted || (refreshExpiry && refreshExpiry <= Date.now())) {
      await connection.rollback();
      return null;
    }

    const response = await exchangeGithubToken(
      new URLSearchParams({
        client_id: env.GITHUB_APP_CLIENT_ID!,
        client_secret: env.GITHUB_APP_CLIENT_SECRET!,
        grant_type: "refresh_token",
        refresh_token: decryptToken(stored.refresh_token_encrypted),
      }),
    );
    const nextAccessExpiry = response.expires_in
      ? new Date(Date.now() + response.expires_in * 1000)
      : null;
    const nextRefreshExpiry = response.refresh_token_expires_in
      ? new Date(Date.now() + response.refresh_token_expires_in * 1000)
      : null;
    await connection.execute(
      `UPDATE user_github_connections
          SET access_token_encrypted = ?, refresh_token_encrypted = ?,
              access_token_expires_at = ?, refresh_token_expires_at = ?
        WHERE user_id = ?`,
      [
        encryptToken(response.access_token!),
        response.refresh_token ? encryptToken(response.refresh_token) : null,
        nextAccessExpiry,
        nextRefreshExpiry,
        userId,
      ],
    );
    await connection.commit();
    return { token: response.access_token!, login: stored.github_login };
  } catch (error) {
    await connection.rollback().catch(() => undefined);
    throw error;
  } finally {
    connection.release();
  }
}

async function githubApi<T>(token: string, url: string): Promise<T> {
  const response = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
    },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    if (response.status === 401) {
      throw Object.assign(new Error("Reconecte sua conta GitHub para continuar."), { status: 409 });
    }
    if (
      response.status === 429 ||
      (response.status === 403 && response.headers.get("x-ratelimit-remaining") === "0")
    ) {
      throw Object.assign(
        new Error("Limite de consultas do GitHub atingido. Tente novamente mais tarde."),
        { status: 429 },
      );
    }
    if (response.status === 403 || response.status === 404) {
      throw Object.assign(new Error("Item indisponível para esta conta GitHub."), { status: 404 });
    }
    throw new Error("GitHub could not load these items");
  }
  return (await response.json()) as T;
}

function repositoryName(repositoryUrl?: string) {
  if (!repositoryUrl) return "";
  const match = repositoryUrl.match(/\/repos\/([^/]+\/[^/]+)$/i);
  return match?.[1]?.replace(/\.git$/i, "").toLowerCase() ?? "";
}

function repositoryFromProjectUrl(repositoryUrl: string | null) {
  if (!repositoryUrl) return "";
  const sshMatch = repositoryUrl.match(/^(?:git@)?github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?$/i);
  if (sshMatch) return sshMatch[1].replace(/\.git$/i, "").toLowerCase();
  try {
    const parsed = new URL(repositoryUrl);
    if (parsed.hostname.toLowerCase() !== "github.com") return "";
    return parsed.pathname
      .split("/")
      .filter(Boolean)
      .slice(0, 2)
      .join("/")
      .replace(/\.git$/i, "")
      .toLowerCase();
  } catch {
    return "";
  }
}

function gitHubFailureRedirect(req: Request, res: Response) {
  return res.redirect(302, getFrontendUrl(req, "error"));
}

async function loadGithubIssue(req: Request, pool: Pool) {
  const { owner, repo, number } = githubIssueParams.parse(req.params);
  const connected = await getValidGithubToken(pool, authOf(req).userId);
  if (!connected) {
    throw Object.assign(new Error("Conecte novamente sua conta GitHub para continuar."), {
      status: 409,
    });
  }
  const url = `https://api.github.com/repos/${owner}/${repo}/issues/${number}`;
  const issue = githubIssueDetailsSchema.parse(await githubApi(connected.token, url));
  const repository = repositoryName(issue.repository_url);
  if (issue.pull_request || !repository) {
    throw Object.assign(new Error("Issue do GitHub não encontrada."), { status: 404 });
  }
  return {
    id: issue.id,
    number: issue.number,
    title: issue.title.slice(0, 255),
    description: issue.body?.slice(0, 5000) ?? "",
    description_truncated: (issue.body?.length ?? 0) > 5000,
    repository,
    url: issue.html_url,
    repoUrl: `https://github.com/${repository}`,
    closedAt: issue.closed_at ? new Date(issue.closed_at) : null,
  };
}

githubRouter.get("/app-config", requireRoles("admin"), (_req, res) => {
  return res.json({
    configured: isGithubAppConfigured(),
    client_id: env.GITHUB_APP_CLIENT_ID ?? "",
    client_secret_configured: Boolean(env.GITHUB_APP_CLIENT_SECRET),
    webhook_secret_configured: Boolean(env.GITHUB_WEBHOOK_SECRET),
    private_key_configured: Boolean(env.GITHUB_APP_PRIVATE_KEY),
    issue_sync_mode: env.GITHUB_ISSUE_SYNC_MODE,
    redirect_uri:
      env.GITHUB_APP_REDIRECT_URI ??
      (env.PUBLIC_APP_URL ? `${env.PUBLIC_APP_URL.replace(/\/$/, "")}/api/github/callback` : ""),
  });
});

githubRouter.put("/app-config", requireRoles("admin"), async (req, res, next) => {
  try {
    const config = githubConfigSchema.parse(req.body);
    const secret = config.client_secret || env.GITHUB_APP_CLIENT_SECRET;
    const changedApp = Boolean(
      env.GITHUB_APP_CLIENT_ID && config.client_id !== env.GITHUB_APP_CLIENT_ID,
    );
    if (!secret) {
      return res.status(400).json({
        error: { message: "Informe o segredo da GitHub App", status: 400 },
      });
    }
    if (changedApp && !config.client_secret) {
      return res.status(400).json({
        error: { message: "Informe o segredo ao trocar o Client ID", status: 400 },
      });
    }
    const callback = new URL(config.redirect_uri);
    if (env.NODE_ENV === "production" && callback.protocol !== "https:") {
      return res.status(400).json({
        error: { message: "HTTPS é obrigatório para conectar ao GitHub em produção", status: 400 },
      });
    }
    const mode = config.issue_sync_mode ?? env.GITHUB_ISSUE_SYNC_MODE;
    const key = config.private_key ?? (changedApp ? undefined : env.GITHUB_APP_PRIVATE_KEY);
    if (config.private_key || mode === "polling") {
      try {
        githubAppSigningKey(key ?? "");
      } catch {
        return res.status(400).json({
          error: {
            message: "Selecione um arquivo PEM válido com a chave privada da GitHub App.",
            status: 400,
          },
        });
      }
    }
    await savePrivateConfig({
      GITHUB_APP_CLIENT_ID: config.client_id,
      GITHUB_APP_CLIENT_SECRET: secret,
      GITHUB_APP_REDIRECT_URI: callback.toString(),
      GITHUB_ISSUE_SYNC_MODE: mode,
      ...(config.private_key || changedApp ? { GITHUB_APP_PRIVATE_KEY: key ?? "" } : {}),
      ...(config.webhook_secret ? { GITHUB_WEBHOOK_SECRET: config.webhook_secret } : {}),
    });
    return res.json({ saved: true });
  } catch (error) {
    return next(error);
  }
});

githubRouter.get("/connection", async (req, res, next) => {
  const pool = getPoolOrRespond(res);
  if (!pool) return;
  try {
    const auth = authOf(req);
    const connection = await getGithubConnection(pool, auth.userId);
    return res.json({
      app_configured: Boolean(env.GITHUB_APP_CLIENT_ID && env.GITHUB_APP_CLIENT_SECRET),
      connected: Boolean(connection),
      login: connection?.github_login ?? null,
      avatar_url: connection?.avatar_url ?? null,
      connected_at: connection?.connected_at ?? null,
    });
  } catch (error) {
    return next(error);
  }
});

githubRouter.post(
  "/connect",
  rateLimit({ key: "github-connect", limit: 5, windowMs: 15 * 60_000 }),
  async (req, res, next) => {
    const pool = getPoolOrRespond(res);
    if (!pool) return;
    if (!env.GITHUB_APP_CLIENT_ID || !env.GITHUB_APP_CLIENT_SECRET) {
      return res.status(503).json({
        error: {
          message: "A integração do GitHub ainda não foi configurada pelo administrador",
          status: 503,
        },
      });
    }
    try {
      const auth = authOf(req);
      const state = randomBytes(32).toString("base64url");
      const verifier = randomBytes(48).toString("base64url");
      const challenge = createHash("sha256").update(verifier).digest("base64url");
      await pool.execute(
        "DELETE FROM github_oauth_states WHERE expires_at <= CURRENT_TIMESTAMP(3)",
      );
      await pool.execute(
        "INSERT INTO github_oauth_states (state_hash, user_id, code_verifier, expires_at) VALUES (?, ?, ?, DATE_ADD(CURRENT_TIMESTAMP(3), INTERVAL 10 MINUTE))",
        [sha256(state), auth.userId, verifier],
      );
      const url = new URL("https://github.com/login/oauth/authorize");
      url.searchParams.set("client_id", env.GITHUB_APP_CLIENT_ID);
      url.searchParams.set("redirect_uri", getRedirectUri(req));
      url.searchParams.set("state", state);
      url.searchParams.set("code_challenge", challenge);
      url.searchParams.set("code_challenge_method", "S256");
      url.searchParams.set("scope", "offline_access");
      return res.json({ authorization_url: url.toString() });
    } catch (error) {
      return next(error);
    }
  },
);

githubRouter.get("/callback", async (req, res) => {
  const auth = authOf(req);
  const pool = getPool();
  if (!pool || !env.GITHUB_APP_CLIENT_ID || !env.GITHUB_APP_CLIENT_SECRET) {
    return gitHubFailureRedirect(req, res);
  }
  const state = typeof req.query.state === "string" ? req.query.state : "";
  const code = typeof req.query.code === "string" ? req.query.code : "";
  if (req.query.error) {
    if (state)
      await pool
        .execute("DELETE FROM github_oauth_states WHERE state_hash = ? AND user_id = ?", [
          sha256(state),
          auth.userId,
        ])
        .catch(() => undefined);
    return res.redirect(302, getFrontendUrl(req, "denied"));
  }
  if (!state || !code) return gitHubFailureRedirect(req, res);

  let verifier: string | null = null;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<OAuthStateRow[]>(
      "SELECT user_id, code_verifier FROM github_oauth_states WHERE state_hash = ? AND expires_at > CURRENT_TIMESTAMP(3) LIMIT 1 FOR UPDATE",
      [sha256(state)],
    );
    await connection.execute("DELETE FROM github_oauth_states WHERE state_hash = ?", [
      sha256(state),
    ]);
    if (rows[0]?.user_id === auth.userId) verifier = rows[0].code_verifier;
    await connection.commit();
  } catch {
    await connection.rollback().catch(() => undefined);
    return gitHubFailureRedirect(req, res);
  } finally {
    connection.release();
  }
  if (!verifier) return gitHubFailureRedirect(req, res);

  try {
    const tokenResponse = await exchangeGithubToken(
      new URLSearchParams({
        client_id: env.GITHUB_APP_CLIENT_ID,
        client_secret: env.GITHUB_APP_CLIENT_SECRET,
        code,
        redirect_uri: getRedirectUri(req),
        code_verifier: verifier,
      }),
    );
    const githubUser = await githubApi<{ id: number; login: string; avatar_url?: string }>(
      tokenResponse.access_token!,
      "https://api.github.com/user",
    );
    if (!Number.isSafeInteger(githubUser.id) || !githubUser.login) {
      return gitHubFailureRedirect(req, res);
    }
    const accessExpiry = tokenResponse.expires_in
      ? new Date(Date.now() + tokenResponse.expires_in * 1000)
      : null;
    const refreshExpiry = tokenResponse.refresh_token_expires_in
      ? new Date(Date.now() + tokenResponse.refresh_token_expires_in * 1000)
      : null;
    await pool.execute(
      `INSERT INTO user_github_connections (
         user_id, github_user_id, github_login, avatar_url, access_token_encrypted,
         refresh_token_encrypted, access_token_expires_at, refresh_token_expires_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE github_user_id = VALUES(github_user_id),
         github_login = VALUES(github_login), avatar_url = VALUES(avatar_url),
         access_token_encrypted = VALUES(access_token_encrypted),
         refresh_token_encrypted = VALUES(refresh_token_encrypted),
         access_token_expires_at = VALUES(access_token_expires_at),
         refresh_token_expires_at = VALUES(refresh_token_expires_at)`,
      [
        auth.userId,
        githubUser.id,
        githubUser.login,
        githubUser.avatar_url ?? null,
        encryptToken(tokenResponse.access_token!),
        tokenResponse.refresh_token ? encryptToken(tokenResponse.refresh_token) : null,
        accessExpiry,
        refreshExpiry,
      ],
    );
    return res.redirect(302, getFrontendUrl(req, "connected"));
  } catch {
    return gitHubFailureRedirect(req, res);
  }
});

githubRouter.delete("/connection", async (req, res, next) => {
  const pool = getPoolOrRespond(res);
  if (!pool) return;
  try {
    const auth = authOf(req);
    const connection = await getGithubConnection(pool, auth.userId);
    if (connection && env.GITHUB_APP_CLIENT_ID && env.GITHUB_APP_CLIENT_SECRET) {
      try {
        const token = decryptToken(connection.access_token_encrypted);
        await fetch(
          `https://api.github.com/applications/${encodeURIComponent(env.GITHUB_APP_CLIENT_ID)}/token`,
          {
            method: "DELETE",
            headers: {
              Accept: "application/vnd.github+json",
              Authorization: `Basic ${Buffer.from(`${env.GITHUB_APP_CLIENT_ID}:${env.GITHUB_APP_CLIENT_SECRET}`).toString("base64")}`,
              "Content-Type": "application/json",
              "X-GitHub-Api-Version": "2022-11-28",
            },
            body: JSON.stringify({ access_token: token }),
            signal: AbortSignal.timeout(10_000),
          },
        );
      } catch {
        // Local disconnection still removes the only stored copy of this user's credentials.
      }
    }
    await pool.execute("DELETE FROM user_github_connections WHERE user_id = ?", [auth.userId]);
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

githubRouter.get(
  "/items",
  rateLimit({
    key: "github-items",
    limit: 30,
    windowMs: 60_000,
    identityKey: (req) => (req as AuthenticatedRequest).auth?.userId,
  }),
  async (req, res, next) => {
    const pool = getPoolOrRespond(res);
    if (!pool) return;
    try {
      const query = githubItemsQuerySchema.parse(req.query);
      const auth = authOf(req);
      const connected = await getValidGithubToken(pool, auth.userId);
      if (!connected) {
        return res.status(409).json({
          error: { message: "Conecte novamente sua conta GitHub para continuar", status: 409 },
        });
      }

      const terms = [
        `is:${query.kind === "pulls" ? "pr" : "issue"}`,
        query.scope === "assigned" ? `assignee:${connected.login}` : `author:${connected.login}`,
        ...(query.state === "all" ? [] : [`state:${query.state}`]),
      ];
      const searchUrl = new URL("https://api.github.com/search/issues");
      searchUrl.searchParams.set("q", terms.join(" "));
      searchUrl.searchParams.set("sort", "updated");
      searchUrl.searchParams.set("order", "desc");
      searchUrl.searchParams.set("per_page", "100");
      const search = await githubApi<GithubSearchResult>(connected.token, searchUrl.toString());
      const linkedActivities = await visibleGithubActivityLinks(
        pool,
        (search.items ?? []).filter((item) => !item.pull_request).map((item) => item.id),
        auth,
      );

      const canManageAll = auth.roles.includes("admin") || auth.roles.includes("gestor");
      const projectResult = await listProjects(
        pool,
        { limit: 100, offset: 0 },
        auth.userId,
        auth.email,
        canManageAll,
      );
      const projectByRepo = new Map<string, string>();
      for (const project of projectResult.data) {
        const repo = repositoryFromProjectUrl(project.github_repo_url);
        if (repo && !projectByRepo.has(repo)) projectByRepo.set(repo, project.name);
      }
      const items = (search.items ?? []).map((item) => {
        const repo = repositoryName(item.repository_url);
        return {
          id: item.id,
          number: item.number,
          title: item.title,
          state: item.state,
          url: item.html_url,
          repository: repo,
          project_name: projectByRepo.get(repo) ?? null,
          author: item.user?.login ?? null,
          labels: (item.labels ?? []).map((label) => label.name),
          comments: item.comments ?? 0,
          updated_at: item.updated_at,
          is_pull_request: Boolean(item.pull_request),
          activity_id: linkedActivities.get(item.id) ?? null,
        };
      });
      return res.json({
        data: items,
        total: search.total_count ?? items.length,
        incomplete: Boolean(search.incomplete_results),
      });
    } catch (error) {
      return next(error);
    }
  },
);

githubRouter.get("/issues/:owner/:repo/:number", async (req, res) => {
  const pool = getPoolOrRespond(res);
  if (!pool) return;
  const issue = await loadGithubIssue(req, pool);
  const auth = authOf(req);
  const canManageAll = auth.roles.includes("admin") || auth.roles.includes("gestor");
  let offset = 0;
  let projectId: string | null = null;
  while (!projectId) {
    const projects = await listProjects(
      pool,
      { limit: 100, offset },
      auth.userId,
      auth.email,
      canManageAll,
    );
    projectId =
      projects.data.find(
        (project) => repositoryFromProjectUrl(project.github_repo_url) === issue.repository,
      )?.id ?? null;
    offset += projects.data.length;
    if (!projects.data.length || offset >= projects.total) break;
  }
  return res.json({
    title: issue.title,
    description: issue.description,
    description_truncated: issue.description_truncated,
    repository: issue.repository,
    url: issue.url,
    number: issue.number,
    project_id: projectId,
  });
});

githubRouter.post("/issues/:owner/:repo/:number/activity", async (req, res) => {
  const pool = getPoolOrRespond(res);
  if (!pool) return;
  const input = githubIssueLinkSchema.parse(req.body);
  const issue = await loadGithubIssue(req, pool);
  const auth = authOf(req);
  if ("activity" in input && input.activity.project_id) {
    const projects = await listProjects(
      pool,
      { id: input.activity.project_id, limit: 1, offset: 0 },
      auth.userId,
      auth.email,
      auth.roles.includes("admin") || auth.roles.includes("gestor"),
    );
    if (!projects.data.length) {
      return res.status(404).json({ error: { message: "Projeto não encontrado.", status: 404 } });
    }
  }
  const result = await attachGithubIssue(
    pool,
    issue,
    "activity" in input ? { activity: activityBaseSchema.parse(input.activity) } : input,
    auth,
  );
  return res.status("activity" in input && !result.already_linked ? 201 : 200).json(result);
});

personalRouter.get("/notes", async (req, res, next) => {
  const pool = getPoolOrRespond(res);
  if (!pool) return;
  try {
    const auth = authOf(req);
    const search =
      typeof req.query.search === "string" ? req.query.search.trim().slice(0, 255) : "";
    const values: ExecuteValues[] = [auth.userId];
    let filter = "user_id = ?";
    if (search) {
      filter += " AND (title LIKE ? OR body LIKE ?)";
      values.push(`%${search}%`, `%${search}%`);
    }
    const [rows] = await pool.execute<PersonalNoteRow[]>(
      `SELECT id, title, body, created_at, updated_at FROM personal_notes
        WHERE ${filter} ORDER BY updated_at DESC LIMIT 200`,
      values,
    );
    return res.json({ data: rows });
  } catch (error) {
    return next(error);
  }
});

personalRouter.post("/notes", async (req, res, next) => {
  const pool = getPoolOrRespond(res);
  if (!pool) return;
  try {
    const auth = authOf(req);
    const note = noteInputSchema.parse(req.body);
    const id = randomUUID();
    await pool.execute(
      "INSERT INTO personal_notes (id, user_id, title, body) VALUES (?, ?, ?, ?)",
      [id, auth.userId, note.title, note.body],
    );
    return res.status(201).json({ id });
  } catch (error) {
    return next(error);
  }
});

personalRouter.patch("/notes/:id", async (req, res, next) => {
  const pool = getPoolOrRespond(res);
  if (!pool) return;
  try {
    const auth = authOf(req);
    const note = noteInputSchema.parse(req.body);
    const [result] = await pool.execute<ResultSetHeader>(
      "UPDATE personal_notes SET title = ?, body = ? WHERE id = ? AND user_id = ?",
      [note.title, note.body, req.params.id, auth.userId],
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: { message: "Nota não encontrada", status: 404 } });
    }
    return res.json({ updated: true });
  } catch (error) {
    return next(error);
  }
});

personalRouter.delete("/notes/:id", async (req, res, next) => {
  const pool = getPoolOrRespond(res);
  if (!pool) return;
  try {
    const auth = authOf(req);
    const [result] = await pool.execute<ResultSetHeader>(
      "DELETE FROM personal_notes WHERE id = ? AND user_id = ?",
      [req.params.id, auth.userId],
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: { message: "Nota não encontrada", status: 404 } });
    }
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});
