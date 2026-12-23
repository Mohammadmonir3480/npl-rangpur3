import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Nourish Premier League (NPL) — Rangpur-3",
    short_name: "NPL Rangpur-3",
    description:
      "Multi-season cricket tournament hub for Nourish Premier League (NPL) — Rangpur-3. Live countdowns, auto points table, scorecards, and squads.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#081426",
    theme_color: "#102542",
    categories: ["sports"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
