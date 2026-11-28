import { handleGet, optionsResponse } from "@/lib/http";
import { listResources } from "@/lib/service";

export function GET(request: Request) {
  return handleGet(request, { cache: "public", run: listResources });
}

export function OPTIONS() {
  return optionsResponse("GET, OPTIONS");
}
