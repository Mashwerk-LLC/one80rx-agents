import { handleGet, optionsResponse } from "@/lib/http";
import { listFaqs } from "@/lib/service";

export function GET(request: Request) {
  return handleGet(request, { cache: "public", run: listFaqs });
}

export function OPTIONS() {
  return optionsResponse("GET, OPTIONS");
}
