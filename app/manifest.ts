import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Spark the Present",
    short_name: "Spark the Present",
    description:
      "Cổng học tập, tích xu, chăm sóc thú cưng và đổi quà dành cho học sinh và giáo viên.",
    start_url: "/student",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#0C5FD6",
    theme_color: "#0A66D3",
    lang: "vi",
    icons: [
      {
        src: "/icons/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
