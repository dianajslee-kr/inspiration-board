import type { MetadataRoute } from "next";

// Lets iPhone "Add to Home Screen" and Mac Chrome/Safari "Install app" / "Add to Dock" open the board like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Inspiration Board",
    short_name: "Board",
    description: "Capture, connect and develop ideas · 영감 보드",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#fafaf9",
    theme_color: "#fafaf9",
    icons: [
      { src: "/icon2", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
