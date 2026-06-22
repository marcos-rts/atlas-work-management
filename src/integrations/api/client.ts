type ApiErrorPayload = {
  error?: {
    message?: string;
    status?: number;
  };
  message?: string;
};

const DEFAULT_API_BASE_URL = "http://localhost:4000";
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  payload: ApiErrorPayload | null;

  constructor(message: string, status: number, payload: ApiErrorPayload | null = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

function buildUrl(
  path: string,
  query?: Record<string, string | number | boolean | null | undefined>,
) {
  const url = new URL(path.startsWith("http") ? path : `${API_BASE_URL}${path}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === "") continue;
      url.searchParams.set(key, String(value));
    }
  }
  return url;
}

async function readJson(response: Response) {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return null;
  }
  return response.json();
}

export async function requestJson<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    query?: Record<string, string | number | boolean | null | undefined>;
  } = {},
): Promise<T> {
  const response = await fetch(buildUrl(path, options.query), {
    method: options.method ?? (options.body ? "POST" : "GET"),
    credentials: "include",
    headers: options.body ? { "content-type": "application/json" } : undefined,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const payload = await readJson(response);
  if (!response.ok) {
    const message =
      payload?.error?.message ?? payload?.message ?? response.statusText ?? "Request failed";
    throw new ApiError(message, response.status, payload);
  }

  return payload as T;
}

export async function requestVoid(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    query?: Record<string, string | number | boolean | null | undefined>;
  } = {},
) {
  const response = await fetch(buildUrl(path, options.query), {
    method: options.method ?? "POST",
    credentials: "include",
    headers: options.body ? { "content-type": "application/json" } : undefined,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const payload = await readJson(response);
  if (!response.ok) {
    const message =
      payload?.error?.message ?? payload?.message ?? response.statusText ?? "Request failed";
    throw new ApiError(message, response.status, payload);
  }
}

export const api = {
  baseUrl: API_BASE_URL,
  get: <T>(path: string, query?: Record<string, string | number | boolean | null | undefined>) =>
    requestJson<T>(path, { method: "GET", query }),
  post: <T>(path: string, body?: unknown) => requestJson<T>(path, { method: "POST", body }),
  patch: <T>(path: string, body?: unknown) => requestJson<T>(path, { method: "PATCH", body }),
  del: (path: string) => requestVoid(path, { method: "DELETE" }),
};
