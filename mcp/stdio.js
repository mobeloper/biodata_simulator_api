#!/usr/bin/env node
// MCP server over stdio. Configure your MCP client with:  { "command": "node", "args": ["/path/to/biodata_simulator_api/mcp/stdio.js"] }
// Env: MCP_OUTPUT_DIR (where export_dataset_file writes; default <tmp>/biodata-simulator-exports)
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createMcpServer } from "./server.js";

const server = createMcpServer();
await server.connect(new StdioServerTransport());
console.error("[mcp] biodata-simulator ready on stdio"); // stderr only: stdout carries the protocol
