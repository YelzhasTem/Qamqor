import localFont from "next/font/local";

// The brand font (see brand.font in src/config/brand.ts). next/font needs a
// static import, so swapping the font means editing this file and brand.font.
//
// The files live in the repository (src/assets/fonts/onest, OFL licence next
// to them), so the build never downloads anything: loading Onest from Google
// Fonts failed about one build in ten. Each file is one weight with Latin,
// Latin Extended, Cyrillic and Cyrillic Extended, which holds every Kazakh
// letter (ә ғ қ ң ұ ү һ ө і). How they were made: src/assets/fonts/onest/README.md.
//
// Manrope was the first choice, but its Cyrillic set lacks the Kazakh letters
// ә ғ қ ң ұ, so those would fall back to a system font. Onest covers them.
export const brandFont = localFont({
  src: [
    { path: "../assets/fonts/onest/onest-400.woff2", weight: "400", style: "normal" },
    { path: "../assets/fonts/onest/onest-500.woff2", weight: "500", style: "normal" },
    { path: "../assets/fonts/onest/onest-600.woff2", weight: "600", style: "normal" },
    { path: "../assets/fonts/onest/onest-700.woff2", weight: "700", style: "normal" },
    { path: "../assets/fonts/onest/onest-800.woff2", weight: "800", style: "normal" },
  ],
  display: "swap",
  variable: "--font-brand",
  fallback: ["system-ui", "Arial", "sans-serif"],
});
