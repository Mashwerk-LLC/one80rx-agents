import { handleGet, optionsResponse } from "@/lib/http";
import { openApiDocument } from "@/lib/openapi";

export function GET(request: Request) {
  return handleGet(request, { cache: "public", run: openApiDocument });
}

export function OPTIONS() {
  return optionsResponse("GET, OPTIONS");
}
