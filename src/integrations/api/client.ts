type ApiErrorPayload = {
  error?: {
    message?: string;
    status?: number;
  };
  message?: string;
};

const DEFAULT_API_BASE_URL = "/api";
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
    response = await fetch(buildUrl(path, options.query), {
      method: options.method ?? (options.body ? "POST" : "GET"),
      credentials: "include",
      headers: options.body ? { "content-type": "application/json" } : undefined,
      body: options.body ? JSON.stringify(options.body) : undefined,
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
    response = await fetch(buildUrl(path, options.query), {
      method: options.method ?? "POST",
      credentials: "include",
      headers: options.body ? { "content-type": "application/json" } : undefined,
      body: options.body ? JSON.stringify(options.body) : undefined,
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

export const api = {
  baseUrl: API_BASE_URL,
  get: <T>(path: string, query?: Record<string, string | number | boolean | null | undefined>) =>
    requestJson<T>(path, { method: "GET", query }),
  post: <T>(path: string, body?: unknown) => requestJson<T>(path, { method: "POST", body }),
  patch: <T>(path: string, body?: unknown) => requestJson<T>(path, { method: "PATCH", body }),
  del: (path: string) => requestVoid(path, { method: "DELETE" }),
};
