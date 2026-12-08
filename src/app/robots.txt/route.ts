import { standMode } from "@/config/stand";

// robots.txt exists only on the demo stand, where it turns every crawler away.
// Elsewhere the address answers 404, as it did before stand mode existed.
export const dynamic = "force-static";

export function GET() {
  if (!standMode) return new Response("Not found\n", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response("User-agent: *\nDisallow: /\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
