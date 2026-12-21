import { entityTag, sitemapXml } from "@/lib/discovery";
import { optionsResponse, serveCachedDocument } from "@/lib/http";

const PATH = "/sitemap.xml";

export function GET(request: Request) {
  const body = sitemapXml();
  return serveCachedDocument(request, {
    path: PATH,
    body,
    contentType: "application/xml; charset=utf-8",
    etag: entityTag(body),
  });
}

export function OPTIONS() {
  return optionsResponse("GET, OPTIONS");
}
