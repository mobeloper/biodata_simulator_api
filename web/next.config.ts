import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

// The UI imports the repository's pure engine and FHIR/HL7 builders from ../engine and ../formatters,
// so it can never drift from the API. Next must be allowed to read outside this folder.
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const config: NextConfig = {
  output: "export", // fully static: free on Vercel, no server, no functions
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  turbopack: { root: repoRoot },
  experimental: { externalDir: true },
};

export default config;
