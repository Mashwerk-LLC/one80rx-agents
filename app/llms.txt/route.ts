import { clientKey, consumeRateLimit, logRequest, withCors } from "@/lib/http";
import { llmsText } from "@/lib/discovery";

export function GET(request: Request) {
  const started = Date.now();
  const limit = consumeRateLimit(clientKey(request));
  const status = limit.limited ? 429 : 200;
  const body = limit.limited ? "Too many requests.\n" : llmsText();
  const headers = new Headers({
    "content-type": "text/plain; charset=utf-8",
    "cache-control": limit.limited
      ? "private, no-store"
      : "public, max-age=3600",
  });
  if (limit.limited) headers.set("retry-after", String(limit.retryAfter));
  logRequest({
    method: "GET",
    path: "/llms.txt",
    status,
    ms: Date.now() - started,
  });
  return withCors(new Response(body, { status, headers }), "GET, OPTIONS");
}

export function OPTIONS() {
  return withCors(new Response(null, { status: 204 }), "GET, OPTIONS");
}
