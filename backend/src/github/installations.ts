import { createPrivateKey } from "node:crypto";
import jwt from "jsonwebtoken";
import { z } from "zod";

const installationSchema = z.object({ id: z.number().int().positive().safe() });
const installationTokenSchema = z.object({
  token: z.string().min(1),
  expires_at: z.string().datetime({ offset: true }),
});

export function githubAppSigningKey(pem: string) {
  const key = createPrivateKey(pem);
  if (key.asymmetricKeyType !== "rsa" || (key.asymmetricKeyDetails?.modulusLength ?? 0) < 2048) {
    throw new Error("A chave privada da GitHub App precisa ser RSA de pelo menos 2048 bits.");
  }
  return key;
}

export class GithubInstallationRequestError extends Error {
  constructor(
    readonly status: number,
    readonly retryAt?: number,
  ) {
    super(`GitHub respondeu com HTTP ${status}.`);
  }
}

async function request(path: string, token: string, options?: RequestInit) {
  const response = await fetch(`https://api.github.com${path}`, {
    ...options,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...options?.headers,
    },
    signal: AbortSignal.timeout(15_000),
  });
  if (response.ok || response.status === 304) return response;

  const retryAfter = response.headers.get("retry-after");
  const exhausted = response.headers.get("x-ratelimit-remaining") === "0";
  const message =
    response.status === 403 && !retryAfter && !exhausted
      ? ((await response.json().catch(() => null)) as { message?: unknown } | null)?.message
      : null;
  if (!response.bodyUsed) await response.body?.cancel();
  if (
    response.status === 429 ||
    (response.status === 403 &&
      (retryAfter || exhausted || (typeof message === "string" && /rate limit/i.test(message))))
  ) {
    const now = Date.now();
    const reset = exhausted ? Number(response.headers.get("x-ratelimit-reset")) * 1000 : 0;
    const retry = retryAfter ? now + Number(retryAfter) * 1000 : 0;
    throw new GithubInstallationRequestError(
      response.status,
      Math.max(now + 60_000, reset || 0, retry || 0),
    );
  }
  throw new GithubInstallationRequestError(response.status);
}

export function createGithubInstallationClient(clientId: string, pem: string) {
  const key = githubAppSigningKey(pem);
  const tokens = new Map<number, { token: string; expiresAt: number }>();

  function appToken() {
    const now = Math.floor(Date.now() / 1000);
    return jwt.sign({ iss: clientId, iat: now - 60, exp: now + 480 }, key, { algorithm: "RS256" });
  }

  async function installationToken(id: number) {
    const cached = tokens.get(id);
    if (cached && cached.expiresAt > Date.now() + 60_000) return cached.token;
    const response = await request(`/app/installations/${id}/access_tokens`, appToken(), {
      method: "POST",
      redirect: "error",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ permissions: { issues: "read" } }),
    });
    const data = installationTokenSchema.parse(await response.json());
    tokens.set(id, { token: data.token, expiresAt: Date.parse(data.expires_at) });
    return data.token;
  }

  return {
    async getInstallationId(repository: string) {
      const response = await request(`/repos/${repository}/installation`, appToken());
      return installationSchema.parse(await response.json()).id;
    },
    async getIssue(id: number, path: string, etag?: string) {
      const options = etag ? { headers: { "If-None-Match": etag } } : undefined;
      try {
        return await request(path, await installationToken(id), options);
      } catch (error) {
        if (!(error instanceof GithubInstallationRequestError) || error.status !== 401) throw error;
        tokens.delete(id);
        return request(path, await installationToken(id), options);
      }
    },
  };
}
