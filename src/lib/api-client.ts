import type { ApiError, ApiSuccess } from "./api-types";

const DEFAULT_API_BASE_URL = "http://localhost:4000/api";

export function apiBaseUrl() {
  return process.env.NEXT_PUBLIC_API_BASE_URL || DEFAULT_API_BASE_URL;
}

export function joinApiUrl(path: string) {
  const base = apiBaseUrl();
  const normalizedBase = base.endsWith("/") ? base : `${base}/`;
  const normalizedPath = path.replace(/^\//, "");
  return new URL(normalizedPath, normalizedBase).toString();
}

export class ApiClientError extends Error {
  status: number;
  payload?: unknown;

  constructor(message: string, status: number, payload?: unknown) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.payload = payload;
  }
}

async function readJson(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit & { token?: string } = {},
): Promise<ApiSuccess<T>> {
  const url = joinApiUrl(path);

  const headers = new Headers(init.headers);
  headers.set("accept", "application/json");

  if (init.body && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }

  if (init.token) {
    headers.set("authorization", `Bearer ${init.token}`);
  }

  const res = await fetch(url, {
    ...init,
    headers,
  });

  const payload = (await readJson(res)) as ApiSuccess<T> | ApiError | unknown;

  if (!res.ok) {
    const message =
      typeof payload === "object" && payload && "message" in payload
        ? String((payload as any).message)
        : `Request failed with status ${res.status}`;
    throw new ApiClientError(message, res.status, payload);
  }

  if (!payload || typeof payload !== "object" || !("success" in payload)) {
    throw new ApiClientError("Unexpected API response", res.status, payload);
  }

  if ((payload as ApiError).success === false) {
    throw new ApiClientError((payload as ApiError).message || "Request failed", res.status, payload);
  }

  return payload as ApiSuccess<T>;
}

