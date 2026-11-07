import type { MetadataRoute } from "next";

// Lets iPhone "Add to Home Screen" open the board like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Inspiration Board",
    short_name: "Board",
    description: "Capture, connect and develop ideas · 영감 보드",
    start_url: "/",
    display: "standalone",
    background_color: "#fafaf9",
    theme_color: "#fafaf9",
    icons: [
      { src: "/icon", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
