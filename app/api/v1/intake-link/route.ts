import { handleGet, optionsResponse } from "@/lib/http";
import { intakeLink } from "@/lib/service";

export function GET(request: Request) {
  return handleGet(request, {
    cache: "public",
    run: () => {
      const protocol = new URL(request.url).searchParams.get("protocol");
      return intakeLink(protocol ?? undefined);
    },
  });
}

export function OPTIONS() {
  return optionsResponse("GET, OPTIONS");
}
