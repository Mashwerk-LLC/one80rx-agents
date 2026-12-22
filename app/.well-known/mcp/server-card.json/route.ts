import { entityTag, wellKnownMcpServerCard } from "@/lib/discovery";
import { optionsResponse, serveCachedDocument } from "@/lib/http";

const PATH = "/.well-known/mcp/server-card.json";

export function GET(request: Request) {
  const body = JSON.stringify(wellKnownMcpServerCard());
  return serveCachedDocument(request, {
    path: PATH,
    body,
    contentType: "application/json; charset=utf-8",
    etag: entityTag(body),
  });
}

export function OPTIONS() {
  return optionsResponse("GET, OPTIONS");
}
