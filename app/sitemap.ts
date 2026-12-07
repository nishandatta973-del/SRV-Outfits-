import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://srv-outfits.netlify.app").replace(/\/$/, "");

  return [
    {
      url: siteUrl,
      lastModified: new Date(),
    },
  ];
}
