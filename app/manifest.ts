import type { MetadataRoute } from "next";
import ar from "@/messages/ar.json";
import { DEFAULT_LANGUAGE, DIRECTION } from "@/lib/i18n/config";
import { CANVAS_COLOR } from "@/lib/theme";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: ar.app.name,
    short_name: ar.app.shortName,
    description: ar.app.description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    lang: DEFAULT_LANGUAGE,
    dir: DIRECTION[DEFAULT_LANGUAGE],
    background_color: CANVAS_COLOR,
    theme_color: CANVAS_COLOR,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
