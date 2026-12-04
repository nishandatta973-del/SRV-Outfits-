
import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://srv-outfits.netlify.app",
      lastModified: new Date(),
    },
  ];
}
