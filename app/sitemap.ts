import type { MetadataRoute } from "next";
import { SITE_URL, TAX_DATA_CHECKED } from "./enums";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, lastModified: TAX_DATA_CHECKED.split(".").reverse().join("-") },
    { url: `${SITE_URL}/terms` },
  ];
}
