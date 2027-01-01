import type { NextRequest } from "next/server";

/**
 * Proxy a same-origin `/api/*` or `/media/*` request to the Django backend.
 *
 * A Route Handler is used instead of `next.config.ts` rewrites because Next.js
 * normalises (strips) trailing slashes from rewrite destinations, while Django
 * requires them (`APPEND_SLASH`). That used to cause an infinite 301 loop for
 * every `/api/v1/.../` request. Keeping the original pathname here preserves
 * trailing slashes, query strings, cookies and CSRF headers end-to-end.
 */

const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

const SKIP_REQUEST_HEADERS = new Set([
  ...HOP_BY_HOP,
  "host",
  "content-length",
  "accept-encoding",
  "expect",
]);

const SKIP_RESPONSE_HEADERS = new Set([
  ...HOP_BY_HOP,
  "content-encoding",
  "content-length",
]);

function apiOrigin(): string {
  const raw = process.env.API_ORIGIN || process.env.API_INTERNAL_URL || "http://127.0.0.1:8000";
  return raw.replace(/\/+$/, "");
}

export async function proxyToApi(request: NextRequest, pathPrefix?: string): Promise<Response> {
  const pathname = request.nextUrl.pathname;
  if (pathPrefix && !pathname.startsWith(pathPrefix)) {
    return new Response("Not found", { status: 404 });
  }

  const target = `${apiOrigin()}${pathname}${request.nextUrl.search}`;
  const method = request.method.toUpperCase();

  const headers = new Headers();
  request.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (SKIP_REQUEST_HEADERS.has(lower)) return;
    headers.append(key, value);
  });

  // Preserve the public host/origin so Django-generated absolute URLs and CSRF
  // checks see the address the browser actually used.
  const forwardedHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (forwardedHost) headers.set("x-forwarded-host", forwardedHost);
  const forwardedProto =
    request.headers.get("x-forwarded-proto") || request.nextUrl.protocol.replace(":", "");
  if (forwardedProto) headers.set("x-forwarded-proto", forwardedProto);
  headers.set("accept-encoding", "identity");

  let body: ArrayBuffer | undefined;
  if (method !== "GET" && method !== "HEAD") {
    body = await request.arrayBuffer();
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method,
      headers,
      body,
      redirect: "manual",
      cache: "no-store",
    });
  } catch {
    return Response.json(
      { detail: "ارتباط با سرور برقرار نشد. لطفاً دوباره تلاش کنید." },
      { status: 502 },
    );
  }

  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (lower === "set-cookie" || SKIP_RESPONSE_HEADERS.has(lower)) return;
    responseHeaders.append(key, value);
  });

  const setCookies =
    typeof upstream.headers.getSetCookie === "function"
      ? upstream.headers.getSetCookie()
      : upstream.headers.get("set-cookie")
        ? [upstream.headers.get("set-cookie") as string]
        : [];
  for (const cookie of setCookies) {
    responseHeaders.append("set-cookie", cookie);
  }

  if (method === "HEAD" || upstream.status === 204 || upstream.status === 304) {
    return new Response(null, { status: upstream.status, headers: responseHeaders });
  }

  const payload = await upstream.arrayBuffer();
  return new Response(payload, { status: upstream.status, headers: responseHeaders });
}
