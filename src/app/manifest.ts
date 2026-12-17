import type { MetadataRoute } from "next";

import { THEME_COLORS } from "@/lib/theme-colors";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Arabic Amar — Quranic Arabic learning",
    short_name: "Arabic Amar",
    description:
      "Gamified Quranic Arabic vocabulary practice from the AMAR Arabic Programme study notes.",
    id: "/",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: THEME_COLORS.light,
    theme_color: THEME_COLORS.light,
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icon-512-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
