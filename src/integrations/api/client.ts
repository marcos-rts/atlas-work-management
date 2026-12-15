type ApiErrorPayload = {
  error?: {
    message?: string;
    status?: number;
  };
  message?: string;
};

const DEFAULT_API_BASE_URL = "/api";
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/$/, "");

function getCsrfToken() {
  if (typeof document === "undefined") return undefined;
  const prefix = "atlas_csrf=";
  const value = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  return value ? decodeURIComponent(value.slice(prefix.length)) : undefined;
}

function buildRequestHeaders(method: string, hasBody: boolean) {
  const headers: Record<string, string> = {};
  if (hasBody) headers["content-type"] = "application/json";
  const csrfToken = getCsrfToken();
  if (["POST", "PUT", "PATCH", "DELETE"].includes(method.toUpperCase()) && csrfToken) {
    headers["x-atlas-csrf"] = csrfToken;
  }
  return Object.keys(headers).length ? headers : undefined;
}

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
  if (path.startsWith("http")) {
    const url = new URL(path);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value === undefined || value === null || value === "") continue;
        url.searchParams.set(key, String(value));
      }
    }
    return url;
  }

  const basePath = API_BASE_URL.startsWith("/") ? API_BASE_URL : `/${API_BASE_URL}`;
  const resolvedPath = path.startsWith(basePath)
    ? path
    : `${basePath}${path.startsWith("/") ? "" : "/"}${path}`;
  const baseUrl = new URL(
    resolvedPath,
    typeof window !== "undefined" ? window.location.origin : "http://localhost",
  );

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === "") continue;
      baseUrl.searchParams.set(key, String(value));
    }
  }
  return baseUrl;
}

async function readJson(response: Response) {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return null;
  }
  return response.json();
}

function normalizeNetworkError(error: unknown) {
  if (error instanceof TypeError) {
    return new ApiError(
      `Não foi possível conectar à API em ${API_BASE_URL}. Verifique o backend, o proxy do front e o CORS.`,
      0,
    );
  }
  return error;
}

export async function requestJson<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    query?: Record<string, string | number | boolean | null | undefined>;
  } = {},
): Promise<T> {
  let response: Response;
  try {
    const method = options.method ?? (options.body !== undefined ? "POST" : "GET");
    response = await fetch(buildUrl(path, options.query), {
      method,
      credentials: "include",
      headers: buildRequestHeaders(method, options.body !== undefined),
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch (error) {
    throw normalizeNetworkError(error);
  }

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
  let response: Response;
  try {
    const method = options.method ?? "POST";
    response = await fetch(buildUrl(path, options.query), {
      method,
      credentials: "include",
      headers: buildRequestHeaders(method, options.body !== undefined),
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch (error) {
    throw normalizeNetworkError(error);
  }

  const payload = await readJson(response);
  if (!response.ok) {
    const message =
      payload?.error?.message ?? payload?.message ?? response.statusText ?? "Request failed";
    throw new ApiError(message, response.status, payload);
  }
}

export async function getAllPages<T>(
  path: string,
  query: Record<string, string | number | boolean | null | undefined> = {},
) {
  const limit = 100;
  const rows: T[] = [];
  let offset = 0;

  while (true) {
    const page = await requestJson<{ data: T[]; total: number }>(path, {
      method: "GET",
      query: { ...query, limit, offset },
    });
    rows.push(...page.data);
    offset += page.data.length;
    if (page.data.length < limit || offset >= page.total) return rows;
  }
}

export const api = {
  baseUrl: API_BASE_URL,
  get: <T>(path: string, query?: Record<string, string | number | boolean | null | undefined>) =>
    requestJson<T>(path, { method: "GET", query }),
  post: <T>(path: string, body?: unknown) => requestJson<T>(path, { method: "POST", body }),
  patch: <T>(path: string, body?: unknown) => requestJson<T>(path, { method: "PATCH", body }),
  put: <T>(path: string, body?: unknown) => requestJson<T>(path, { method: "PUT", body }),
  del: (path: string) => requestVoid(path, { method: "DELETE" }),
};
