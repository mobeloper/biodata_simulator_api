import crypto from "node:crypto";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpServer } from "./server.js";

const safeEqual = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };

/**
 * Stateless Streamable HTTP MCP endpoint at POST /mcp (a new server + transport per request).
 * - File export is disabled (remote clients must not write to the server's disk).
 * - If `token` is set, requests need `Authorization: Bearer <token>`.
 * Mount it AFTER express.json().
 */
export function mountMcpHttp(app, { token = process.env.MCP_TOKEN, path = "/mcp" } = {}) {
  const auth = (req, res) => {
    if (!token) return true;
    const h = req.get("authorization") ?? "";
    if (h.startsWith("Bearer ") && safeEqual(h.slice(7), token)) return true;
    res.status(401).json({ jsonrpc: "2.0", error: { code: -32001, message: "Unauthorized" }, id: null });
    return false;
  };
  app.post(path, async (req, res) => {
    if (!auth(req, res)) return;
    const server = createMcpServer({ allowFileExport: false });
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on("close", () => { transport.close(); server.close(); });
    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (error) {
      if (!res.headersSent) res.status(500).json({ jsonrpc: "2.0", error: { code: -32603, message: "Internal server error" }, id: null });
    }
  });
  const notAllowed = (req, res) => res.status(405).set("Allow", "POST").json({ jsonrpc: "2.0", error: { code: -32000, message: "Method not allowed (stateless server: use POST)" }, id: null });
  app.get(path, notAllowed);
  app.delete(path, notAllowed);
}
