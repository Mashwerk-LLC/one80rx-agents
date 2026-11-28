import { handleGet, optionsResponse } from "@/lib/http";
import { getHowItWorks } from "@/lib/service";

export function GET(request: Request) {
  return handleGet(request, { cache: "public", run: getHowItWorks });
}

export function OPTIONS() {
  return optionsResponse("GET, OPTIONS");
}
