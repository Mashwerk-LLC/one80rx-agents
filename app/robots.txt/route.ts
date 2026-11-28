import { robotsText } from "@/lib/discovery";

export function GET() {
  return new Response(robotsText(), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=86400",
    },
  });
}
