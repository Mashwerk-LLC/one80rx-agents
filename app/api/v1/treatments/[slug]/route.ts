import { handleGet, optionsResponse } from "@/lib/http";
import { getTreatment } from "@/lib/service";

export function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  return handleGet(request, {
    cache: "public",
    run: async () => {
      const { slug } = await context.params;
      return getTreatment(slug);
    },
  });
}

export function OPTIONS() {
  return optionsResponse("GET, OPTIONS");
}
