import assert from "node:assert/strict";
import {
  createCipheriv,
  createHash,
  createHmac,
  generateKeyPairSync,
  randomBytes,
} from "node:crypto";
import { once } from "node:events";
import { mkdtemp, readFile, rm, rmdir } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import jwt from "jsonwebtoken";

import { activityBaseSchema } from "../src/domain/schemas.js";
import { InMemoryMysqlPool } from "./support/in-memory-pool.js";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-test-secret-test-secret";
process.env.SESSION_COOKIE_NAME = "atlas_session";
process.env.ACCESS_TOKEN_TTL = "7d";
process.env.CORS_ORIGIN = "http://localhost:5173";
const githubWebhookSecret = "integration-tests-webhook";
process.env.GITHUB_WEBHOOK_SECRET = githubWebhookSecret;

const [
  { createApp },
  { clearPoolOverride, getPool, setPoolOverride },
  { env },
  { createGithubIssuePoller },
  { attachGithubIssue },
] = await Promise.all([
  import("../src/app.js"),
  import("../src/db/pool.js"),
  import("../src/config/env.js"),
  import("../src/domain/github-issue-polling.js"),
  import("../src/domain/github-activities.js"),
]);

async function startServer() {
  const pool = new InMemoryMysqlPool();
  setPoolOverride(pool);

  const app = createApp();
  const server = createServer(app);
  server.listen(0);
  await once(server, "listening");

  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("Test server did not expose a port");
  }

  const baseUrl = `http://127.0.0.1:${address.port}`;

  return {
    baseUrl,
    server,
    pool,
    async close() {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      clearPoolOverride();
    },
  };
}

async function withServer<T>(
  run: (context: Awaited<ReturnType<typeof startServer>>) => Promise<T>,
) {
  const context = await startServer();
  try {
    return await run(context);
  } finally {
    await context.close();
  }
}

function parseCookie(setCookie: string | null) {
  if (!setCookie) return "";
  return setCookie.split(";")[0] ?? "";
}

async function jsonResponse(response: Response) {
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

function authHeaders(cookie: string | null = null) {
  return {
    "content-type": "application/json",
    ...(cookie ? { cookie } : {}),
  };
}

function createProjectPayload(overrides: Record<string, unknown> = {}) {
  return {
    name: "Projeto Atlas",
    description: "Projeto principal",
    project_type: "interno",
    parent_id: null,
    owner_id: null,
    status: "planejado",
    start_date: "2026-06-01",
    end_date_planned: "2026-07-01",
    end_date_actual: null,
    has_github: true,
    github_repo_url: "https://github.com/acme/atlas",
    github_collaborators: ["acme/devops"],
    notes: "nota inicial",
    ...overrides,
  };
}

function createRequesterPayload(overrides: Record<string, unknown> = {}) {
  return {
    name: "Operações",
    email: "ops@acme.test",
    area: "Operações",
    phone: "+55 11 99999-0000",
    notes: "Solicitante principal",
    ...overrides,
  };
}

function createActivityPayload(overrides: Record<string, unknown> = {}) {
  return {
    name: "Validar publicação",
    description: "Fluxo principal",
    category: "operacao",
    activity_type: "task",
    status: "backlog",
    external_id: "EXT-1",
    demand_code: "DEM-1",
    start_at: "2026-06-20T10:00",
    due_at: "2026-06-21T10:00",
    completed_at: null,
    estimated_hours: 4,
    spent_hours: 1,
    priority: "alta",
    urgency: "alta",
    impact: "alto",
    project_id: null,
    requester_id: null,
    assignee_id: null,
    has_github: false,
    github_repo_url: null,
    github_collaborators: [],
    github_issue_number: null,
    github_issue_url: null,
    github_pr_number: null,
    github_pr_url: null,
    tags: ["atlas"],
    notes: "nota da atividade",
    ...overrides,
  };
}

async function registerAndLogin(baseUrl: string) {
  const registerResponse = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      email: "tester@atlas.test",
      password: "secret123-test",
      full_name: "Tester Atlas",
    }),
  });

  assert.equal(registerResponse.status, 201);
  const registerBody = await jsonResponse(registerResponse);
  assert.equal(registerBody.user.email, "tester@atlas.test");

  const registerCookie = parseCookie(registerResponse.headers.get("set-cookie"));
  assert.ok(registerCookie.includes("atlas_session="));

  const loginFailure = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      email: "tester@atlas.test",
      password: "wrong123-test",
    }),
  });
  assert.equal(loginFailure.status, 401);

  const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      email: "tester@atlas.test",
      password: "secret123-test",
    }),
  });

  assert.equal(loginResponse.status, 200);
  const loginBody = await jsonResponse(loginResponse);
  assert.equal(loginBody.user.email, "tester@atlas.test");

  const loginCookie = parseCookie(loginResponse.headers.get("set-cookie"));
  assert.ok(loginCookie.includes("atlas_session="));

  return { registerCookie, loginCookie, userId: registerBody.user.id as string };
}

function encryptedGithubToken() {
  const iv = randomBytes(12);
  const key = createHash("sha256")
    .update(`atlas:github-token:v1:${process.env.JWT_SECRET}`)
    .digest();
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update("test-access-token"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString("base64url")).join(".");
}

describe("backend integration", () => {
  afterEach(() => {
    clearPoolOverride();
  });

  it("covers auth register, login, me and logout", async () => {
    await withServer(async ({ baseUrl }) => {
      const setupStatusResponse = await fetch(`${baseUrl}/api/setup/status`);
      assert.deepEqual(await jsonResponse(setupStatusResponse), { required: true });

      const rejectedSetupResponse = await fetch(`${baseUrl}/api/setup/database`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          token: "0".repeat(64),
          host: "localhost",
          port: 3306,
          database: "atlas",
          user: "atlas",
          password: "unused",
        }),
      });
      assert.equal(rejectedSetupResponse.status, 403);

      const { registerCookie, loginCookie } = await registerAndLogin(baseUrl);

      const meResponse = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { cookie: registerCookie },
      });
      assert.equal(meResponse.status, 200);
      const meBody = await jsonResponse(meResponse);
      assert.equal(meBody.user.email, "tester@atlas.test");
      assert.deepEqual(meBody.user.roles, ["usuario"]);

      const logoutResponse = await fetch(`${baseUrl}/api/auth/logout`, {
        method: "POST",
        headers: { cookie: loginCookie },
      });
      assert.equal(logoutResponse.status, 204);

      const meAfterLogout = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { cookie: loginCookie },
      });
      assert.equal(meAfterLogout.status, 401);
    });
  });

  it("covers password reset request and confirmation", async () => {
    await withServer(async ({ baseUrl }) => {
      await registerAndLogin(baseUrl);

      let resetUrl = "";
      const originalInfo = console.info;
      console.info = (...args: unknown[]) => {
        const message = String(args[0] ?? "");
        if (message.includes("Development password reset link:")) {
          resetUrl = message.slice(message.indexOf("http://"));
        }
      };
      let requestResponse: Response;
      try {
        requestResponse = await fetch(`${baseUrl}/api/auth/password-reset/request`, {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({ email: "tester@atlas.test" }),
        });
      } finally {
        console.info = originalInfo;
      }
      assert.equal(requestResponse.status, 202);
      const requestBody = await jsonResponse(requestResponse);
      assert.equal(requestBody.requested, true);
      assert.deepEqual(requestBody, { requested: true });
      const resetToken = new URL(resetUrl).hash.slice(1).replace(/^token=/, "");
      assert.equal(resetToken.length, 64);

      const confirmResponse = await fetch(`${baseUrl}/api/auth/password-reset/confirm`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ token: resetToken, password: "new-secret-123" }),
      });
      assert.equal(confirmResponse.status, 204);

      const oldLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ email: "tester@atlas.test", password: "secret123-test" }),
      });
      assert.equal(oldLogin.status, 401);

      const newLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ email: "tester@atlas.test", password: "new-secret-123" }),
      });
      assert.equal(newLogin.status, 200);
    });
  });

  it("covers projects and requesters CRUD", async () => {
    await withServer(async ({ baseUrl }) => {
      const { loginCookie } = await registerAndLogin(baseUrl);

      const createProject = await fetch(`${baseUrl}/api/projects`, {
        method: "POST",
        headers: authHeaders(loginCookie),
        body: JSON.stringify(createProjectPayload()),
      });
      assert.equal(createProject.status, 201);
      const projectBody = await jsonResponse(createProject);
      assert.ok(projectBody.id);

      const createSubproject = await fetch(`${baseUrl}/api/projects`, {
        method: "POST",
        headers: authHeaders(loginCookie),
        body: JSON.stringify(
          createProjectPayload({ name: "Subprojeto Atlas", parent_id: projectBody.id }),
        ),
      });
      assert.equal(createSubproject.status, 201);
      const subprojectBody = await jsonResponse(createSubproject);

      const listProjects = await fetch(`${baseUrl}/api/projects`, {
        headers: { cookie: loginCookie },
      });
      assert.equal(listProjects.status, 200);
      const projectsBody = await jsonResponse(listProjects);
      assert.equal(projectsBody.total, 2);
      assert.equal(
        projectsBody.data.find((project: { id: string }) => project.id === subprojectBody.id)
          .parent_id,
        projectBody.id,
      );

      const secondProjectPage = await fetch(`${baseUrl}/api/projects?limit=1&offset=1`, {
        headers: { cookie: loginCookie },
      });
      assert.equal(secondProjectPage.status, 200);
      assert.equal((await jsonResponse(secondProjectPage)).data.length, 1);

      const updateProject = await fetch(`${baseUrl}/api/projects/${projectBody.id}`, {
        method: "PATCH",
        headers: authHeaders(loginCookie),
        body: JSON.stringify(
          createProjectPayload({
            name: "Projeto Atlas v2",
            status: "em_andamento",
            end_date_actual: "2026-06-30",
          }),
        ),
      });
      assert.equal(updateProject.status, 200);

      const deleteProject = await fetch(`${baseUrl}/api/projects/${projectBody.id}`, {
        method: "DELETE",
        headers: { cookie: loginCookie },
      });
      assert.equal(deleteProject.status, 204);

      const deleteSubproject = await fetch(`${baseUrl}/api/projects/${subprojectBody.id}`, {
        method: "DELETE",
        headers: { cookie: loginCookie },
      });
      assert.equal(deleteSubproject.status, 204);

      const requesterCreate = await fetch(`${baseUrl}/api/requesters`, {
        method: "POST",
        headers: authHeaders(loginCookie),
        body: JSON.stringify(createRequesterPayload()),
      });
      assert.equal(requesterCreate.status, 201);
      const requesterBody = await jsonResponse(requesterCreate);

      const requestersList = await fetch(`${baseUrl}/api/requesters?search=Oper`, {
        headers: { cookie: loginCookie },
      });
      assert.equal(requestersList.status, 200);
      const requestersBody = await jsonResponse(requestersList);
      assert.equal(requestersBody.total, 1);
      assert.equal(requestersBody.data[0].name, "Operações");

      const requesterUpdate = await fetch(`${baseUrl}/api/requesters/${requesterBody.id}`, {
        method: "PATCH",
        headers: authHeaders(loginCookie),
        body: JSON.stringify(createRequesterPayload({ name: "Operações Atualizadas" })),
      });
      assert.equal(requesterUpdate.status, 200);

      const requesterDelete = await fetch(`${baseUrl}/api/requesters/${requesterBody.id}`, {
        method: "DELETE",
        headers: { cookie: loginCookie },
      });
      assert.equal(requesterDelete.status, 204);
    });
  });

  it("covers activities filters, GitHub autopopulation and update", async () => {
    await withServer(async ({ baseUrl }) => {
      const { loginCookie } = await registerAndLogin(baseUrl);

      const projectResponse = await fetch(`${baseUrl}/api/projects`, {
        method: "POST",
        headers: authHeaders(loginCookie),
        body: JSON.stringify(createProjectPayload()),
      });
      const projectBody = await jsonResponse(projectResponse);

      const requesterResponse = await fetch(`${baseUrl}/api/requesters`, {
        method: "POST",
        headers: authHeaders(loginCookie),
        body: JSON.stringify(createRequesterPayload()),
      });
      const requesterBody = await jsonResponse(requesterResponse);

      const firstActivityResponse = await fetch(`${baseUrl}/api/activities`, {
        method: "POST",
        headers: authHeaders(loginCookie),
        body: JSON.stringify(
          createActivityPayload({
            name: "Validar publicação",
            status: "backlog",
            priority: "alta",
            urgency: "alta",
            impact: "alto",
            due_at: "2026-06-10T10:00",
            project_id: projectBody.id,
            requester_id: requesterBody.id,
          }),
        ),
      });
      assert.equal(firstActivityResponse.status, 201);
      const firstActivity = await jsonResponse(firstActivityResponse);

      const secondActivityResponse = await fetch(`${baseUrl}/api/activities`, {
        method: "POST",
        headers: authHeaders(loginCookie),
        body: JSON.stringify(
          createActivityPayload({
            name: "Revisar faturamento",
            status: "em_desenvolvimento",
            priority: "baixa",
            urgency: "baixa",
            impact: "baixo",
            project_id: projectBody.id,
            requester_id: requesterBody.id,
            due_at: "2026-06-30T10:00",
            tags: ["financeiro"],
          }),
        ),
      });
      assert.equal(secondActivityResponse.status, 201);
      const secondActivity = await jsonResponse(secondActivityResponse);

      const filteredByProject = await fetch(
        `${baseUrl}/api/activities?project_id=${projectBody.id}`,
        {
          headers: { cookie: loginCookie },
        },
      );
      assert.equal(filteredByProject.status, 200);
      const projectActivities = await jsonResponse(filteredByProject);
      assert.equal(projectActivities.total, 2);

      const filteredByStatus = await fetch(
        `${baseUrl}/api/activities?status=backlog&priority=alta&requester_id=${requesterBody.id}`,
        {
          headers: { cookie: loginCookie },
        },
      );
      assert.equal(filteredByStatus.status, 200);
      const filteredBody = await jsonResponse(filteredByStatus);
      assert.equal(filteredBody.total, 1);
      assert.equal(filteredBody.data[0].name, "Validar publicação");
      assert.equal(filteredBody.data[0].github_repo_url, "https://github.com/acme/atlas");
      assert.deepEqual(filteredBody.data[0].github_collaborators, ["acme/devops"]);

      const searchResponse = await fetch(`${baseUrl}/api/activities?search=faturamento`, {
        headers: { cookie: loginCookie },
      });
      assert.equal(searchResponse.status, 200);
      const searchBody = await jsonResponse(searchResponse);
      assert.equal(searchBody.total, 1);
      assert.equal(searchBody.data[0].id, secondActivity.id);

      const updateResponse = await fetch(`${baseUrl}/api/activities/${firstActivity.id}`, {
        method: "PATCH",
        headers: authHeaders(loginCookie),
        body: JSON.stringify(
          createActivityPayload({
            name: "Validar publicação",
            status: "concluida",
            status_reason: "Publicação validada em produção.",
            completed_at: "2026-06-21T15:30",
            priority: "critica",
            urgency: "critica",
            impact: "critico",
            project_id: projectBody.id,
            requester_id: requesterBody.id,
            tags: ["atlas", "done"],
          }),
        ),
      });
      assert.equal(updateResponse.status, 200);

      const concludedResponse = await fetch(`${baseUrl}/api/activities?status=concluida`, {
        headers: { cookie: loginCookie },
      });
      const concludedBody = await jsonResponse(concludedResponse);
      assert.equal(concludedBody.total, 1);
      assert.equal(concludedBody.data[0].id, firstActivity.id);
    });
  });

  it("covers operational attention, comments and history", async () => {
    await withServer(async ({ baseUrl }) => {
      const { loginCookie } = await registerAndLogin(baseUrl);

      const projectResponse = await fetch(`${baseUrl}/api/projects`, {
        method: "POST",
        headers: authHeaders(loginCookie),
        body: JSON.stringify(createProjectPayload()),
      });
      const project = await jsonResponse(projectResponse);

      const activityResponse = await fetch(`${baseUrl}/api/activities`, {
        method: "POST",
        headers: authHeaders(loginCookie),
        body: JSON.stringify(
          createActivityPayload({
            status: "bloqueada",
            due_at: "2026-06-01T10:00",
            project_id: project.id,
          }),
        ),
      });
      const activity = await jsonResponse(activityResponse);

      const attentionResponse = await fetch(`${baseUrl}/api/activities/attention`, {
        headers: { cookie: loginCookie },
      });
      assert.equal(attentionResponse.status, 200);
      const attentionBody = await jsonResponse(attentionResponse);
      assert.equal(attentionBody.total >= 1, true);
      assert.equal(attentionBody.blocked >= 1, true);
      assert.equal(attentionBody.data[0].id, activity.id);
      assert.ok(attentionBody.data[0].reason.length > 0);

      const commentResponse = await fetch(`${baseUrl}/api/activities/${activity.id}/comments`, {
        method: "POST",
        headers: authHeaders(loginCookie),
        body: JSON.stringify({ content: "Dependência externa aguardando liberação." }),
      });
      assert.equal(commentResponse.status, 201);

      const commentsResponse = await fetch(`${baseUrl}/api/activities/${activity.id}/comments`, {
        headers: { cookie: loginCookie },
      });
      assert.equal(commentsResponse.status, 200);
      const commentsBody = await jsonResponse(commentsResponse);
      assert.equal(commentsBody.total, 1);
      assert.equal(commentsBody.data[0].content, "Dependência externa aguardando liberação.");

      const historyResponse = await fetch(`${baseUrl}/api/activities/${activity.id}/history`, {
        headers: { cookie: loginCookie },
      });
      assert.equal(historyResponse.status, 200);
      const historyBody = await jsonResponse(historyResponse);
      assert.equal(historyBody.total >= 2, true);
      assert.equal(historyBody.data[0].event_type, "comment_added");
    });
  });

  it("imports and links GitHub Issues, and only auto-completes completed closures", async (test) => {
    const atlasFetch = globalThis.fetch;
    const githubIssue = (number: number) => ({
      id: 7000 + number,
      number,
      title: `Issue ${number}`,
      body: `Descrição da Issue ${number}`,
      state: "open",
      closed_at: null,
      repository_url: "https://api.github.com/repos/acme/atlas",
      html_url: `https://github.com/acme/atlas/issues/${number}`,
      updated_at: new Date().toISOString(),
    });
    test.mock.method(globalThis, "fetch", (url: string, options?: RequestInit) => {
      const requestUrl = new URL(url);
      if (requestUrl.hostname !== "api.github.com") return atlasFetch(url, options);
      assert.equal(new Headers(options?.headers).get("authorization"), "Bearer test-access-token");
      if (requestUrl.pathname === "/search/issues") {
        return Promise.resolve(Response.json({ items: [githubIssue(1), githubIssue(2)] }));
      }
      return Promise.resolve(
        Response.json(githubIssue(Number(requestUrl.pathname.split("/").at(-1)))),
      );
    });

    await withServer(async ({ baseUrl, pool }) => {
      const { loginCookie, userId } = await registerAndLogin(baseUrl);
      pool.githubTokens.set(userId, encryptedGithubToken());
      const headers = authHeaders(loginCookie);
      const request = (path: string, method = "GET", body?: unknown) =>
        fetch(`${baseUrl}/api${path}`, { method, headers, body: body && JSON.stringify(body) });
      const issuePath = (number: number) => `/github/issues/acme/atlas/${number}`;
      const { id: projectId } = await jsonResponse(
        await request("/projects", "POST", createProjectPayload()),
      );
      const previewResponse = await request(issuePath(1));
      assert.equal(previewResponse.status, 200);
      const preview = await jsonResponse(previewResponse);
      assert.equal(preview.title, "Issue 1");
      assert.equal(preview.description, "Descrição da Issue 1");
      assert.equal(preview.project_id, projectId);

      const importInput = {
        activity: { name: preview.title, description: preview.description, project_id: projectId },
      };
      const imported = await request(`${issuePath(1)}/activity`, "POST", importInput);
      assert.equal(imported.status, 201);
      const { id: importedId } = await jsonResponse(imported);
      const repeated = await request(`${issuePath(1)}/activity`, "POST", importInput);
      assert.equal(repeated.status, 200);
      assert.deepEqual(await jsonResponse(repeated), { id: importedId, already_linked: true });

      const sourceActivity = createActivityPayload({
        name: "Atividade existente",
        status: "em_desenvolvimento",
        github_issue_url: "https://github.com/acme/atlas/issues/2",
      });
      const existing = await request("/activities", "POST", sourceActivity);
      assert.equal(existing.status, 201);
      const { id: existingId } = await jsonResponse(existing);
      assert.equal((await request(`${issuePath(2)}/activity`, "POST", importInput)).status, 409);
      const attached = await request(`${issuePath(2)}/activity`, "POST", {
        activity_id: existingId,
      });
      assert.equal(attached.status, 200);
      assert.deepEqual(await jsonResponse(attached), { id: existingId, already_linked: false });
      assert.equal(
        (await request(`${issuePath(3)}/activity`, "POST", { activity_id: existingId })).status,
        409,
      );

      const listIssues = await jsonResponse(await request("/github/items"));
      assert.deepEqual(
        listIssues.data.map((issue: { activity_id: string }) => issue.activity_id),
        [importedId, existingId],
      );
      const listActivities = async () => {
        const { data, total } = await jsonResponse(await request("/activities?editable_only=1"));
        assert.equal(total, 2);
        return data;
      };
      const activity = async (id: string) =>
        (await listActivities()).find((row: { id: string }) => row.id === id);
      assert.equal((await activity(importedId)).status, "backlog");
      assert.equal((await activity(importedId)).github_issue_url, preview.url);
      assert.equal((await activity(existingId)).name, sourceActivity.name);
      assert.equal((await activity(existingId)).status, "em_desenvolvimento");

      const closedAt = new Date(Date.now() + 1000).toISOString();
      const sendWebhook = (
        number: number,
        reason: string,
        action = "closed",
        signed = true,
        date = closedAt,
      ) => {
        const body = JSON.stringify({
          action,
          issue: {
            id: githubIssue(number).id,
            state: "closed",
            state_reason: reason,
            closed_at: date,
          },
        });
        const signature = createHmac("sha256", signed ? githubWebhookSecret : "wrong-secret")
          .update(body)
          .digest("hex");
        return fetch(`${baseUrl}/api/github/webhook`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "X-GitHub-Event": "issues",
            "X-Hub-Signature-256": `sha256=${signature}`,
          },
          body,
        });
      };
      assert.equal((await sendWebhook(1, "completed", "closed", false)).status, 401);
      assert.equal((await activity(importedId)).status, "backlog");
      assert.equal((await sendWebhook(2, "not_planned")).status, 204);
      assert.equal((await activity(existingId)).status, "em_desenvolvimento");
      assert.equal((await sendWebhook(1, "completed")).status, 204);
      assert.equal((await activity(importedId)).status, "concluida");
      assert.equal((await activity(importedId)).completed_at, closedAt);
      assert.equal((await sendWebhook(1, "reopened", "reopened")).status, 204);
      assert.equal((await activity(importedId)).status, "concluida");

      const rejected = await request(`/activities/${importedId}`, "PATCH", createActivityPayload());
      assert.equal(rejected.status, 400);
      assert.equal((await activity(importedId)).status, "concluida");
      const manualReopen = await request(
        `/activities/${importedId}`,
        "PATCH",
        createActivityPayload({ status_reason: "Correção adicional solicitada." }),
      );
      assert.equal(manualReopen.status, 200);
      assert.equal((await activity(importedId)).github_issue_url, preview.url);
      assert.equal((await sendWebhook(1, "completed")).status, 204);
      assert.equal((await activity(importedId)).status, "backlog");
      const comments = await jsonResponse(await request(`/activities/${importedId}/comments`));
      assert.equal(comments.total, 2);
      assert.ok(
        comments.data.some(
          (item: { author_id: string | null; content: string }) =>
            item.author_id === null && item.content.includes("Issue fechada no GitHub"),
        ),
      );
      assert.ok(
        comments.data.some((item: { content: string }) =>
          item.content.includes("Correção adicional solicitada."),
        ),
      );
      const history = await jsonResponse(await request(`/activities/${importedId}/history`));
      assert.equal(
        history.data.filter(
          (event: { event_type: string }) => event.event_type === "github_issue_completed",
        ).length,
        1,
      );
      const linkedHistory = await jsonResponse(await request(`/activities/${existingId}/history`));
      assert.ok(
        linkedHistory.data.some((event: { summary: string }) =>
          event.summary.includes("não planejada"),
        ),
      );
    });
  });

  it("polls GitHub with an installation token in private mode and keeps manual status changes", async (test) => {
    const directory = await mkdtemp(join(tmpdir(), "atlas-github-config-"));
    const configPath = join(directory, "config.cfg");
    const original = { ...env };
    env.CONFIG_PATH = configPath;
    test.after(async () => {
      Object.assign(env, original);
      await rm(configPath, { force: true });
      await rmdir(directory);
    });

    const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const pem = privateKey.export({ format: "pem", type: "pkcs1" }).toString();
    const clientId = "Iv.integration";
    const atlasFetch = globalThis.fetch;
    let tokenRequests = 0;
    let conditionalRequests = 0;
    const states = new Map<
      number,
      { state: "open" | "closed"; reason: string | null; etag: string }
    >([
      [1, { state: "closed", reason: "completed", etag: '"completed"' }],
      [2, { state: "closed", reason: "not_planned", etag: '"not-planned"' }],
    ]);
    let closedAt: string;
    test.mock.method(globalThis, "fetch", async (url: string, options?: RequestInit) => {
      const path = new URL(url);
      if (path.hostname !== "api.github.com") return atlasFetch(url, options);
      const headers = new Headers(options?.headers);
      const token = headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
      if (path.pathname === "/repos/acme/atlas/installation") {
        jwt.verify(token, publicKey, { issuer: clientId, algorithms: ["RS256"] });
        return Response.json({ id: 12345 });
      }
      if (path.pathname === "/app/installations/12345/access_tokens") {
        jwt.verify(token, publicKey, { issuer: clientId, algorithms: ["RS256"] });
        assert.equal(options?.method, "POST");
        assert.deepEqual(JSON.parse(String(options?.body)), { permissions: { issues: "read" } });
        tokenRequests++;
        return Response.json(
          {
            token: "installation-test-token",
            expires_at: new Date(Date.now() + 3600_000).toISOString(),
          },
          { status: 201 },
        );
      }
      assert.equal(token, "installation-test-token");
      const number = Number(path.pathname.split("/").at(-1));
      const issue = states.get(number);
      assert.ok(issue);
      if (headers.get("if-none-match") === issue.etag) {
        conditionalRequests++;
        return new Response(null, { status: 304 });
      }
      return Response.json(
        {
          id: 8000 + number,
          state: issue.state,
          state_reason: issue.reason,
          closed_at: issue.state === "closed" ? closedAt : null,
        },
        { headers: { etag: issue.etag } },
      );
    });

    await withServer(async ({ baseUrl, pool }) => {
      const { loginCookie, userId } = await registerAndLogin(baseUrl);
      await pool.execute("INSERT INTO user_roles (user_id, role) VALUES (?, ?)", [userId, "admin"]);
      const headers = authHeaders(loginCookie);
      const configUrl = `${baseUrl}/api/github/app-config`;
      const configure = (mode: "webhook" | "polling", key?: string) =>
        fetch(configUrl, {
          method: "PUT",
          headers,
          body: JSON.stringify({
            client_id: clientId,
            client_secret: "test-client-secret",
            redirect_uri: `${baseUrl}/api/github/callback`,
            issue_sync_mode: mode,
            private_key: key,
          }),
        });
      assert.equal((await configure("polling", "invalid-key")).status, 400);
      assert.equal((await configure("polling", pem)).status, 200);
      const config = await jsonResponse(await fetch(configUrl, { headers }));
      assert.equal(config.issue_sync_mode, "polling");
      assert.equal(config.private_key_configured, true);
      assert.equal(config.private_key, undefined);
      const saved = JSON.parse(await readFile(configPath, "utf8"));
      assert.equal(saved.GITHUB_ISSUE_SYNC_MODE, "polling");
      assert.equal(saved.GITHUB_APP_PRIVATE_KEY, pem.trim());

      const database = getPool()!;
      const actor = {
        userId,
        roles: ["admin" as const],
        email: "tester@atlas.test",
        sessionId: "",
      };
      const createLinkedActivity = (number: number) =>
        attachGithubIssue(
          database,
          {
            id: 8000 + number,
            number,
            url: `https://github.com/acme/atlas/issues/${number}`,
            repoUrl: "https://github.com/acme/atlas",
            closedAt: null,
          },
          {
            activity: activityBaseSchema.parse(
              createActivityPayload({ name: `Atividade ${number}` }),
            ),
          },
          actor,
        );
      const { id: completedId } = await createLinkedActivity(1);
      const { id: manualId } = await createLinkedActivity(2);
      closedAt = new Date(Date.now() + 1000).toISOString();
      const activity = async (id: string) => {
        const { data } = await jsonResponse(await fetch(`${baseUrl}/api/activities`, { headers }));
        return data.find((row: { id: string }) => row.id === id);
      };

      const webhook = await fetch(`${baseUrl}/api/github/webhook`, {
        method: "POST",
        headers: authHeaders(),
        body: "{}",
      });
      assert.equal(webhook.status, 404);

      const poll = createGithubIssuePoller();
      await poll(database);
      assert.equal(tokenRequests, 1);
      assert.equal((await activity(completedId)).status, "concluida");
      assert.equal((await activity(completedId)).completed_at, closedAt);
      assert.equal((await activity(manualId)).status, "backlog");

      states.set(1, { state: "open", reason: null, etag: '"reopened"' });
      await poll(database);
      assert.equal((await activity(completedId)).status, "concluida");
      assert.equal(conditionalRequests, 1);
      assert.equal(tokenRequests, 1);
      const history = await jsonResponse(
        await fetch(`${baseUrl}/api/activities/${completedId}/history`, { headers }),
      );
      assert.equal(
        history.data.filter(
          (event: { event_type: string }) => event.event_type === "github_issue_completed",
        ).length,
        1,
      );

      assert.equal((await configure("webhook")).status, 200);
      await poll(database);
      assert.equal(conditionalRequests, 1);
      assert.equal(
        (await jsonResponse(await fetch(configUrl, { headers }))).private_key_configured,
        true,
      );
    });
  });

  it("covers dashboard summary and health endpoints", async () => {
    await withServer(async ({ baseUrl }) => {
      const { loginCookie } = await registerAndLogin(baseUrl);

      const openProjectResponse = await fetch(`${baseUrl}/api/projects`, {
        method: "POST",
        headers: authHeaders(loginCookie),
        body: JSON.stringify(
          createProjectPayload({ name: "Projeto aberto", status: "em_andamento" }),
        ),
      });
      const openProject = await jsonResponse(openProjectResponse);

      const closedProjectResponse = await fetch(`${baseUrl}/api/projects`, {
        method: "POST",
        headers: authHeaders(loginCookie),
        body: JSON.stringify(
          createProjectPayload({ name: "Projeto fechado", status: "concluido" }),
        ),
      });
      await jsonResponse(closedProjectResponse);

      await fetch(`${baseUrl}/api/activities`, {
        method: "POST",
        headers: authHeaders(loginCookie),
        body: JSON.stringify(
          createActivityPayload({
            name: "Atividade aberta",
            status: "backlog",
            due_at: "2026-06-10T10:00",
            project_id: openProject.id,
          }),
        ),
      });

      await fetch(`${baseUrl}/api/activities`, {
        method: "POST",
        headers: authHeaders(loginCookie),
        body: JSON.stringify(
          createActivityPayload({
            name: "Atividade em andamento",
            status: "em_desenvolvimento",
            due_at: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
            project_id: openProject.id,
            priority: "alta",
          }),
        ),
      });

      await fetch(`${baseUrl}/api/activities`, {
        method: "POST",
        headers: authHeaders(loginCookie),
        body: JSON.stringify(
          createActivityPayload({
            name: "Atividade concluída",
            status: "concluida",
            due_at: "2026-06-01T10:00",
            completed_at: "2026-06-02T10:00",
            project_id: openProject.id,
            priority: "critica",
          }),
        ),
      });

      const healthResponse = await fetch(`${baseUrl}/api/health`);
      assert.equal(healthResponse.status, 200);
      const healthBody = await jsonResponse(healthResponse);
      assert.equal(healthBody.database.configured, true);
      assert.equal(healthBody.database.reachable, true);

      const readyResponse = await fetch(`${baseUrl}/api/ready`);
      assert.equal(readyResponse.status, 200);

      const summaryResponse = await fetch(`${baseUrl}/api/dashboard/summary`, {
        headers: { cookie: loginCookie },
      });
      assert.equal(summaryResponse.status, 200);
      const summaryBody = await jsonResponse(summaryResponse);
      assert.equal(summaryBody.activities.total, 3);
      assert.equal(summaryBody.activities.abertas, 1);
      assert.equal(summaryBody.activities.em_andamento, 1);
      assert.equal(summaryBody.activities.concluidas, 1);
      assert.equal(summaryBody.activities.atrasadas, 1);
      assert.equal(summaryBody.projects.total, 2);
      assert.equal(summaryBody.projects.ativos, 1);
      assert.equal(summaryBody.projects.concluidos, 1);
    });
  });
});
