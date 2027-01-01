/**
 * API helpers.
 *
 * Browser requests go to `/api/v1/*` on the same origin and are proxied to
 * Django by Next.js rewrites. This keeps the session + CSRF cookies first-party.
 * Server components call Django directly through API_INTERNAL_URL.
 */

const SERVER_ORIGIN = (process.env.API_INTERNAL_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");
const API_PREFIX = "/api/v1";

export class ApiError extends Error {
  status: number;
  errors: unknown;
  data: unknown;

  constructor(message: string, status: number, errors?: unknown, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
    this.data = data;
  }
}

export function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

let csrfRequest: Promise<void> | null = null;

async function ensureCsrfCookie(): Promise<string> {
  let token = getCookie("csrftoken");
  if (token) return token;
  if (!csrfRequest) {
    csrfRequest = fetch(`${API_PREFIX}/auth/csrf/`, { credentials: "include", cache: "no-store" })
      .then(() => undefined)
      .finally(() => {
        csrfRequest = null;
      });
  }
  await csrfRequest;
  token = getCookie("csrftoken");
  if (!token) throw new ApiError("نشست امنیتی برقرار نشد. لطفاً صفحه را دوباره بارگذاری کنید.", 0);
  return token;
}

export interface ApiFetchOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

function firstErrorText(value: unknown): string | null {
  if (typeof value === "string" && value) return value;
  if (Array.isArray(value)) {
    for (const item of value) {
      const text = firstErrorText(item);
      if (text) return text;
    }
    return null;
  }
  if (value && typeof value === "object") {
    for (const item of Object.values(value as Record<string, unknown>)) {
      const text = firstErrorText(item);
      if (text) return text;
    }
  }
  return null;
}

/**
 * DRF validation errors come back as a flat `{ field: ["message"] }` object, while the
 * project's custom error payloads use `{ detail, errors }`. Normalise both into the
 * `errors` property of ApiError so callers can map field errors.
 */
function extractErrors(data: unknown): unknown {
  if (data && typeof data === "object" && !Array.isArray(data)) {
    const record = data as Record<string, unknown>;
    if ("errors" in record) return record.errors;
    if (typeof record.detail === "string") return undefined;
    return record;
  }
  if (Array.isArray(data)) return data;
  return undefined;
}

function errorMessageFrom(data: unknown, status: number): string {
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    if (typeof record.detail === "string" && record.detail) return record.detail;
    if (Array.isArray(record.errors) && record.errors.length > 0) return String(record.errors[0]);
    if (Array.isArray(data) && data.length > 0) return String(data[0]);
    const fieldMessage = firstErrorText("errors" in record ? record.errors : record);
    if (fieldMessage) return fieldMessage;
  }
  if (status === 401) return "برای این کار باید وارد حساب کاربری شوید.";
  if (status === 403) return "شما اجازه دسترسی به این بخش را ندارید.";
  if (status === 404) return "موردی که دنبال آن بودید پیدا نشد.";
  if (status >= 500) return "خطای موقت در سرور. لطفاً کمی بعد دوباره تلاش کنید.";
  return "درخواست با خطا مواجه شد. لطفاً دوباره تلاش کنید.";
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const headers: Record<string, string> = { Accept: "application/json", ...(options.headers || {}) };
  let body: BodyInit | undefined;

  if (options.body instanceof FormData) {
    body = options.body;
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options.body);
  }

  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    headers["X-CSRFToken"] = await ensureCsrfCookie();
  }

  let response: Response;
  try {
    response = await fetch(`${API_PREFIX}${path}`, {
      method,
      body,
      headers,
      credentials: "include",
      cache: "no-store",
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError("ارتباط با سرور برقرار نشد. اتصال اینترنت خود را بررسی کنید.", 0);
  }

  if (response.status === 204) return undefined as T;

  let data: unknown = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    throw new ApiError(
      errorMessageFrom(data, response.status),
      response.status,
      extractErrors(data),
      data,
    );
  }
  return data as T;
}

export async function serverApi<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${SERVER_ORIGIN}${API_PREFIX}${path}`, {
      cache: "no-store",
      ...init,
      headers: { Accept: "application/json", ...(init?.headers || {}) },
    });
  } catch {
    throw new ApiError("ارتباط با سرور برقرار نشد.", 0);
  }
  if (!response.ok) {
    let data: unknown = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }
    throw new ApiError(
      errorMessageFrom(data, response.status),
      response.status,
      extractErrors(data),
      data,
    );
  }
  return (await response.json()) as T;
}

export async function serverApiOrNull<T>(path: string): Promise<T | null> {
  try {
    return await serverApi<T>(path);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    console.error(`serverApi failed for ${path}:`, error);
    return null;
  }
}

/** Flatten DRF field errors and custom error lists into displayable strings. */
export function extractErrorMessages(error: unknown): string[] {
  if (error instanceof ApiError) {
    const messages: string[] = [];
    if (Array.isArray(error.errors)) {
      for (const item of error.errors) messages.push(String(item));
    } else if (error.errors && typeof error.errors === "object") {
      for (const value of Object.values(error.errors as Record<string, unknown>)) {
        if (Array.isArray(value)) {
          for (const item of value) messages.push(String(item));
        } else if (value) {
          messages.push(String(value));
        }
      }
    }
    if (messages.length === 0) messages.push(error.message);
    return messages;
  }
  if (error instanceof Error) return [error.message];
  return ["خطای ناشناخته رخ داد."];
}
