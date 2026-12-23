import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Nourish Premier League (NPL) — Rangpur-3",
    short_name: "NPL Rangpur-3",
    description:
      "Multi-season cricket tournament hub for Nourish Premier League (NPL) — Rangpur-3. Live scores, countdowns, auto points table, scorecards, and player stats.",
    lang: "en",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "portrait",
    background_color: "#081426",
    theme_color: "#102542",
    categories: ["sports"],
    prefer_related_applications: false,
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
        src: "/icons/icon-512-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Live Score",
        short_name: "Live",
        description: "Open live ball-by-ball scoreboard & commentary",
        url: "/live",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Match Center",
        short_name: "Matches",
        description: "View fixtures, scorecards & share match cards",
        url: "/matches",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Points Table",
        short_name: "Table",
        description: "View standings, NRR & playoff bracket",
        url: "/table",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Players",
        short_name: "Players",
        description: "Browse player cards, career stats & comparisons",
        url: "/players",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
