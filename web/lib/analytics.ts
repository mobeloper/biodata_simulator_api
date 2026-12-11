/**
 * Vercel Speed Insights: anonymous Core Web Vitals (LCP, INP, CLS, ...) measured in visitors' browsers and
 * shown in the Vercel dashboard. It is the ONLY measurement the site does: no cookies, no cross-site tracking,
 * and its script and beacon are served from this site's own origin (/_vercel/speed-insights/*).
 *
 * It loads only on the Vercel PRODUCTION deployment, so local development, preview deployments and any other
 * host (self-hosted static copies) make no measurement requests. Decided at build time in the server layout.
 * Opt out explicitly with NEXT_PUBLIC_SPEED_INSIGHTS=off.
 */
export function speedInsightsEnabled(env: Record<string, string | undefined> = process.env): boolean {
  if (env.NEXT_PUBLIC_SPEED_INSIGHTS === "off") return false;
  return env.VERCEL_ENV === "production";
}
