import { llmsFullText } from "@/lib/discovery";
import { optionsResponse, serveCachedDocument } from "@/lib/http";

const PATH = "/llms-full.txt";

export function GET(request: Request) {
  return serveCachedDocument(request, {
    path: PATH,
    body: llmsFullText(),
    contentType: "text/plain; charset=utf-8",
  });
}

export function OPTIONS() {
  return optionsResponse("GET, OPTIONS");
}
