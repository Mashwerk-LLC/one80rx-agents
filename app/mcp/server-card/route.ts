import { entityTag, serverCard } from "@/lib/discovery";
import { clientKey, consumeRateLimit, logRequest, withCors } from "@/lib/http";

const PATH = "/mcp/server-card";

export function GET(request: Request) {
  const started = Date.now();
  const body = JSON.stringify(serverCard());
  const etag = entityTag(body);
  const limit = consumeRateLimit(clientKey(request));
  if (limit.limited) {
    logRequest({ method: "GET", path: PATH, status: 429, ms: Date.now() - started });
    return withCors(
      new Response(JSON.stringify({ error: { code: "rate_limited", message: "Too many requests." } }), {
        status: 429,
        headers: {
          "content-type": "application/json",
          "retry-after": String(limit.retryAfter),
        },
      }),
      "GET, OPTIONS",
    );
  }
  if (request.headers.get("if-none-match") === etag) {
    logRequest({ method: "GET", path: PATH, status: 304, ms: Date.now() - started });
    return withCors(
      new Response(null, {
        status: 304,
        headers: {
          etag,
          "cache-control": "public, max-age=3600",
          "access-control-expose-headers": "ETag",
        },
      }),
      "GET, OPTIONS",
    );
  }
  logRequest({ method: "GET", path: PATH, status: 200, ms: Date.now() - started });
  return withCors(
    new Response(body, {
      headers: {
        "content-type": "application/mcp-server-card+json; charset=utf-8",
        "cache-control": "public, max-age=3600",
        etag,
      },
    }),
    "GET, OPTIONS",
  );
}

export function OPTIONS() {
  return withCors(new Response(null, { status: 204 }), "GET, OPTIONS");
}
