/**
 * Stand mode: NEXT_PUBLIC_STAND_MODE=demo marks a deployment as the public
 * demo stand. It shows the demo bar, the sign-up and privacy notices, and
 * tells search engines to stay away. Any other value, or none (local
 * development and CI), shows none of it. Public variables are inlined at
 * build time, so changing it on Vercel needs a new deploy.
 */
export const standMode = process.env.NEXT_PUBLIC_STAND_MODE === "demo";

/** Pages that are full-screen on purpose and never show the demo bar. */
export const standBarHiddenPaths = ["/qr", "/coordinator/scan"] as const;

/** The robots rule of every page on the stand. */
export const standRobots = { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } } as const;
