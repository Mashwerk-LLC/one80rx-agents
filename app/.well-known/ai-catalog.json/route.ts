import { aiCatalog, entityTag } from "@/lib/discovery";
import { clientKey, consumeRateLimit, logRequest, withCors } from "@/lib/http";

export function GET(request: Request) {
  const started = Date.now();
  const body = JSON.stringify(aiCatalog());
  const etag = entityTag(body);
  const limit = consumeRateLimit(clientKey(request));
  if (limit.limited) {
    logRequest({ method: "GET", path: "/.well-known/ai-catalog.json", status: 429, ms: Date.now() - started });
    return withCors(
      new Response(JSON.stringify({ error: { code: "rate_limited", message: "Too many requests." } }), {
        status: 429,
        headers: { "content-type": "application/json", "retry-after": String(limit.retryAfter) },
      }),
      "GET, OPTIONS",
    );
  }
  if (request.headers.get("if-none-match") === etag) {
    logRequest({ method: "GET", path: "/.well-known/ai-catalog.json", status: 304, ms: Date.now() - started });
    return withCors(new Response(null, { status: 304, headers: { etag } }), "GET, OPTIONS");
  }
  logRequest({ method: "GET", path: "/.well-known/ai-catalog.json", status: 200, ms: Date.now() - started });
  return withCors(
    new Response(body, {
      headers: {
        "content-type": "application/ai-catalog+json; charset=utf-8",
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
