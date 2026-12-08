import type { NextConfig } from "next";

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
