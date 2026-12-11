import type { MetadataRoute } from "next";
import { getSignalDefs } from "@/lib/signals";

export const dynamic = "force-static";
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://biodata-simulator.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const routes = ["", "/signals", "/patients", ...getSignalDefs().map((d) => `/signals/${d.id}`)];
  return routes.map((r) => ({ url: `${SITE_URL}${r}/`.replace(/\/\/$/, "/"), lastModified, changeFrequency: "monthly", priority: r === "" ? 1 : 0.7 }));
}
