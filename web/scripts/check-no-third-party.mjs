import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Explicit allowlist of external origins/URLs that are NOT network requests
 * (e.g. XML/SVG namespaces, schema.org JSON-LD context).
 */
export const ALLOWED_URL_PREFIXES = [
  'http://www.w3.org/2000/svg',
  'https://www.w3.org/2000/svg',
  'http://www.w3.org/1999/xhtml',
  'https://schema.org',
  'http://schema.org',
];

function isAllowed(url) {
  return ALLOWED_URL_PREFIXES.some((prefix) => url.startsWith(prefix));
}

// Canonical metadata identifies a document and does not load a resource.
// Parse quoted attributes as a whole so their values cannot supply another rel.
function isCanonicalLink(tag) {
  const attrs = tag.matchAll(/\s+([^\s"'=<>/]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g);
  for (const [, key, double, single, bare] of attrs) {
    if (key.toLowerCase() === 'rel') {
      return (double ?? single ?? bare).trim().toLowerCase() === 'canonical';
    }
  }
  return false;
}

function walkFiles(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      walkFiles(full, out);
    } else {
      out.push(full);
    }
  }
  return out;
}

/**
 * Scan a built static site directory (e.g. web/out) for third-party requests:
 * - HTML: <script src>, <link href>, <img src>
 * - CSS: url(...) and @import
 * - JS/HTML: fetch("https://...") / fetch("http://...")
 */
export function findThirdPartyRequests(outDir) {
  const violations = [];
  const files = walkFiles(outDir);

  const linkPattern = /<link\b[^>]*\bhref\s*=\s*["'](https?:\/\/[^"']+)["'][^>]*>/gi;
  const htmlResourcePatterns = [
    /<script\b[^>]*\bsrc=["'](https?:\/\/[^"']+)["']/gi,
    linkPattern,
    /<img\b[^>]*\bsrc=["'](https?:\/\/[^"']+)["']/gi,
  ];
  const cssPatterns = [
    /url\(\s*["']?(https?:\/\/[^"'\s)]+)["']?\s*\)/gi,
    /@import\s+(?:url\(\s*)?["']?(https?:\/\/[^"'\s);]+)["']?\s*\)?/gi,
  ];
  const fetchPattern = /\bfetch\(\s*["'`](https?:\/\/[^"'`]+)["'`]/gi;

  for (const file of files) {
    const ext = extname(file).toLowerCase();
    if (!['.html', '.css', '.js', '.mjs'].includes(ext)) continue;
    const content = readFileSync(file, 'utf8');
    const rel = file.slice(outDir.length + 1).replace(/\\/g, '/');

    const checkPattern = (regex, kind) => {
      regex.lastIndex = 0;
      let match;
      while ((match = regex.exec(content)) !== null) {
        if (regex === linkPattern && isCanonicalLink(match[0])) continue;
        const url = match[1];
        if (!isAllowed(url)) {
          violations.push({ file: rel, kind, url });
        }
      }
    };

    if (ext === '.html') {
      for (const re of htmlResourcePatterns) checkPattern(re, 'html-resource');
      checkPattern(fetchPattern, 'fetch');
    } else if (ext === '.css') {
      for (const re of cssPatterns) checkPattern(re, 'css-resource');
    } else if (ext === '.js' || ext === '.mjs') {
      checkPattern(fetchPattern, 'fetch');
    }
  }

  return violations;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const outDir = resolve(process.argv[2] || 'out');
  const violations = findThirdPartyRequests(outDir);
  if (violations.length > 0) {
    console.error('Third-party requests found in static build:');
    for (const v of violations) {
      console.error(`  - [${v.kind}] ${v.file}: ${v.url}`);
    }
    process.exit(1);
  }
  console.log(`OK: no third-party requests found in ${outDir}`);
}
