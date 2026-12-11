/**
 * Turn an OpenAPI parameter description into a short, useful hint under a control.
 * Drops "signal:" prefixes and any sentence that merely repeats the label.
 */
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

export function hintFor(label: string, description: string): string | undefined {
  for (const raw of description.split(/\.\s+/)) {
    const t = raw.replace(/\.$/, "").replace(/^[a-z0-9/|,\s-]+:\s*/i, "").trim();
    if (!t) continue;
    const a = norm(label), b = norm(t);
    // a repeat of the label: equal, or one is a near-identical prefix of the other
    const [short, long] = a.length <= b.length ? [a, b] : [b, a];
    if (!b || (long.startsWith(short) && long.length - short.length <= 4)) continue;
    return t[0].toUpperCase() + t.slice(1);
  }
  return undefined;
}
