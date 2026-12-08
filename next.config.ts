import type { NextConfig } from "next";
import { isRefusedContactUrl } from "./src/config/public-settings";

// Shown in the build log (on Vercel too), because the page cannot say why
// the button is missing.
if (isRefusedContactUrl(process.env.NEXT_PUBLIC_ORG_CONTACT_URL)) {
  console.warn("NEXT_PUBLIC_ORG_CONTACT_URL is ignored: only https:, mailto: and tel: addresses are accepted.");
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "6mb",
    },
  },
  // The demo stand (NEXT_PUBLIC_STAND_MODE=demo) also tells crawlers in a
  // header, which covers files and API answers that carry no robots meta tag.
  async headers() {
    if (process.env.NEXT_PUBLIC_STAND_MODE !== "demo") return [];
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
  outputFileTracingIncludes: {
    "/api/certificates/[id]": ["./src/assets/fonts/NotoSans-Regular.ttf"],
  },
};

export default nextConfig;
