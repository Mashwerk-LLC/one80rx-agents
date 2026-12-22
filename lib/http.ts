import { createHash } from "node:crypto";
import { RATE_LIMIT_PER_MINUTE } from "@/lib/constants";
import { PublicError } from "@/lib/errors";

const WINDOW_MS = 60_000;
const hits = new Map<string, number[]>();

export function resetRateLimitForTests(): void {
  hits.clear();
}

export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const real = request.headers.get("x-real-ip")?.trim();
  const raw = forwarded || real || "unknown";
  return createHash("sha256").update(raw).digest("hex").slice(0, 16);
}

export function consumeRateLimit(
  key: string,
  now = Date.now(),
): { limited: boolean; retryAfter: number } {
  const recent = (hits.get(key) ?? []).filter((stamp) => now - stamp < WINDOW_MS);
  if (recent.length >= RATE_LIMIT_PER_MINUTE) {
    hits.set(key, recent);
    const retryAfter = Math.max(1, Math.ceil((WINDOW_MS - (now - recent[0]!)) / 1000));
    return { limited: true, retryAfter };
  }
  recent.push(now);
  hits.set(key, recent);
  return { limited: false, retryAfter: 0 };
}

export function logRequest(entry: {
  method: string;
  path: string;
  status: number;
  ms: number;
}): void {
  console.log(
    JSON.stringify({
      level: entry.status >= 500 ? "error" : "info",
      msg: "request",
      method: entry.method,
      path: entry.path,
      status: entry.status,
      ms: entry.ms,
    }),
  );
}

export function corsHeaders(methods: string): Headers {
  const headers = new Headers();
  headers.set("access-control-allow-origin", "*");
  headers.set("access-control-allow-methods", methods);
  headers.set("access-control-allow-headers", "Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id");
  headers.set("access-control-expose-headers", "ETag, Retry-After");
  headers.set("access-control-max-age", "86400");
  return headers;
}

export function withCors(response: Response, methods: string): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of corsHeaders(methods)) {
    headers.set(key, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function cacheControl(cache: "public" | "private"): string {
  if (cache === "private") return "private, no-store";
  return "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400";
}

export function jsonResponse(
  body: unknown,
  status: number,
  cache: "public" | "private",
  extra?: Record<string, string>,
): Response {
  const headers = new Headers({
    "content-type": "application/json; charset=utf-8",
    "cache-control": cacheControl(cache),
  });
  for (const [key, value] of Object.entries(extra ?? {})) {
    headers.set(key, value);
  }
  return new Response(JSON.stringify(body), { status, headers });
}

export async function handleGet(
  request: Request,
  options: { cache: "public" | "private"; run: () => unknown | Promise<unknown> },
): Promise<Response> {
  const started = Date.now();
  const path = new URL(request.url).pathname;
  const limit = consumeRateLimit(clientKey(request));
  if (limit.limited) {
    const response = withCors(
      jsonResponse(
        {
          error: {
            code: "rate_limited",
            message: "Too many requests. Try again shortly.",
          },
        },
        429,
        "private",
        { "retry-after": String(limit.retryAfter) },
      ),
      "GET, OPTIONS",
    );
    logRequest({ method: request.method, path, status: 429, ms: Date.now() - started });
    return response;
  }

  try {
    const response = withCors(
      jsonResponse(await options.run(), 200, options.cache),
      "GET, OPTIONS",
    );
    logRequest({ method: request.method, path, status: 200, ms: Date.now() - started });
    return response;
  } catch (error) {
    const status = error instanceof PublicError ? error.status : 500;
    const body =
      error instanceof PublicError
        ? { error: { code: error.code, message: error.message } }
        : { error: { code: "internal", message: "The request could not be completed." } };
    const response = withCors(jsonResponse(body, status, "private"), "GET, OPTIONS");
    logRequest({ method: request.method, path, status, ms: Date.now() - started });
    return response;
  }
}

export function optionsResponse(methods: string): Response {
  return new Response(null, { status: 204, headers: corsHeaders(methods) });
}

export function serveCachedDocument(
  request: Request,
  options: {
    path: string;
    body: string;
    contentType: string;
    cacheControl?: string;
    etag?: string;
  },
): Response {
  const started = Date.now();
  const cacheControl = options.cacheControl ?? "public, max-age=3600";
  const limit = consumeRateLimit(clientKey(request));
  if (limit.limited) {
    logRequest({
      method: "GET",
      path: options.path,
      status: 429,
      ms: Date.now() - started,
    });
    return withCors(
      new Response(
        options.contentType.includes("json")
          ? JSON.stringify({
              error: { code: "rate_limited", message: "Too many requests." },
            })
          : "Too many requests.\n",
        {
          status: 429,
          headers: {
            "content-type": options.contentType.includes("json")
              ? "application/json; charset=utf-8"
              : "text/plain; charset=utf-8",
            "retry-after": String(limit.retryAfter),
            "cache-control": "private, no-store",
          },
        },
      ),
      "GET, OPTIONS",
    );
  }
  if (options.etag && request.headers.get("if-none-match") === options.etag) {
    logRequest({
      method: "GET",
      path: options.path,
      status: 304,
      ms: Date.now() - started,
    });
    return withCors(
      new Response(null, {
        status: 304,
        headers: { etag: options.etag, "cache-control": cacheControl },
      }),
      "GET, OPTIONS",
    );
  }
  logRequest({
    method: "GET",
    path: options.path,
    status: 200,
    ms: Date.now() - started,
  });
  const headers = new Headers({
    "content-type": options.contentType,
    "cache-control": cacheControl,
  });
  if (options.etag) headers.set("etag", options.etag);
  return withCors(new Response(options.body, { status: 200, headers }), "GET, OPTIONS");
}
