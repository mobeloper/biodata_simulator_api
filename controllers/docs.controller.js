import fs from "node:fs";
import { buildSpec } from "../openapi/spec.js";

const version = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;

export const openapiJson = (req, res) => res.json(buildSpec({ version, serverUrl: "/" }));

// Swagger UI is served from the swagger-ui-dist package (no CDN), so /docs also works offline / air-gapped.
export const docsPage = (req, res) => res.type("html").send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Biodata Simulator API</title><link rel="stylesheet" href="/docs/assets/swagger-ui.css"></head>
<body><div id="ui"></div>
<script src="/docs/assets/swagger-ui-bundle.js"></script>
<script>SwaggerUIBundle({ url: "/openapi.json", dom_id: "#ui", deepLinking: true, tryItOutEnabled: true });</script>
</body></html>`);
