import { handleGet, optionsResponse } from "@/lib/http";
import { listTreatments } from "@/lib/service";

export function GET(request: Request) {
  return handleGet(request, { cache: "public", run: listTreatments });
}

export function OPTIONS() {
  return optionsResponse("GET, OPTIONS");
}
