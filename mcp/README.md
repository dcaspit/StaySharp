# StaySharp MCP App (Minigame Mode)

Play bite-sized, interactive StaySharp TypeScript dungeon rooms directly inside AI chat (Cursor, Claude, ChatGPT, MCP Inspector, or any [MCP Apps](https://modelcontextprotocol.io/extensions/apps/overview)–capable host) while your coding agent works.

- **Single source of truth:** Reuses StaySharp's actual 21 free rooms from Dungeons 1–3 (`src/data/dungeons/dungeon-01..03.ts`) and real Babel AST interpreter (`src/engine/codeRunner.ts`).
- **Self-contained widget:** Bundled into a single HTML file (`dist-mcp/widget/index.html`) via `vite-plugin-singlefile` with zero external CDN/asset dependencies, served as `ui://staysharp/minigame.html` (`text/html;profile=mcp-app`).
- **Remote + local transports:** Hosted as a stateless **Streamable HTTP** endpoint on Vercel (`https://stay-sharp-one.vercel.app/api/mcp`, also accessible at `/mcp`) with zero local build, and also runnable locally over **stdio** or **Streamable HTTP**.

## Remote Quick Start (Zero Local Build)

Connect any Streamable HTTP MCP host directly to:

- Primary endpoint: `https://stay-sharp-one.vercel.app/api/mcp`
- Short alias: `https://stay-sharp-one.vercel.app/mcp`

### Cursor (`.cursor/mcp.json` or `~/.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "staysharp": {
      "url": "https://stay-sharp-one.vercel.app/api/mcp"
    }
  }
}
```

### Claude (Claude.ai / Claude Desktop Custom Connector)

1. Open **Settings → Connectors → Add custom connector** (or your remote MCP server config).
2. Set the server URL to `https://stay-sharp-one.vercel.app/api/mcp` (Streamable HTTP, no OAuth required).

### ChatGPT (Developer Mode / Apps & Connectors)

1. Enable Developer Mode and add a new MCP connector.
2. Set the MCP server URL to `https://stay-sharp-one.vercel.app/api/mcp`.

### MCP Inspector (Remote)

```bash
npx @modelcontextprotocol/inspector
```

1. Select **Streamable HTTP** as the transport type.
2. Enter `https://stay-sharp-one.vercel.app/api/mcp` and click **Connect**.

---

## Local Build & Run

```bash
npm ci
npm run mcp:build
```

This builds:
- `dist-mcp/widget/index.html` — self-contained MCP App HTML widget
- `dist-mcp/server.mjs` — Node.js MCP server (stdio & Streamable HTTP)

### Stdio (Local Cursor / Claude Desktop)

```bash
npm run mcp:stdio
# or: node dist-mcp/server.mjs
```

Replace `/ABS/PATH/TO/StaySharp` with the absolute path to your local clone:

```json
{
  "mcpServers": {
    "staysharp": {
      "command": "node",
      "args": ["/ABS/PATH/TO/StaySharp/dist-mcp/server.mjs"]
    }
  }
}
```

### Local Streamable HTTP

```bash
npm run mcp:http
# or: node dist-mcp/server.mjs --http --port 3001
```

Endpoints:
- `http://127.0.0.1:3001/mcp` — MCP Streamable HTTP (`POST`, `GET`, `DELETE`)
- `http://127.0.0.1:3001/health` — JSON health check

Or launch MCP Inspector against stdio locally:

```bash
npx @modelcontextprotocol/inspector node dist-mcp/server.mjs
```

## Tools & Resources

| Name | Type | Description |
| --- | --- | --- |
| `ui://staysharp/minigame.html` | Resource (`text/html;profile=mcp-app`) | Self-contained interactive minigame UI |
| `play_minigame` | App Tool (renders widget) | Launch the minigame (`roomId?`, `dungeon?: 1\|2\|3`, `random?`) |
| `start_room` | App Tool (renders widget) | Load a specific or random room in the widget |
| `list_rooms` | Tool | List the 21 free rooms across Dungeons 1–3 |
| `submit_solution` | Tool | Run & validate TypeScript code against a room using StaySharp's interpreter |
| `get_hint` | Tool | Get the lesson tip and route hint for a room |

### Try it in chat

Ask your AI assistant:
- *"Launch the StaySharp minigame so I can solve a TypeScript room while you work."*
- *"Start StaySharp room `embers`."*
- *"Give me a random Dungeon 2 room in StaySharp."*

## Automated Verification

```bash
npm run mcp:typecheck   # TypeScript check for api/ and mcp/
npm run mcp:build       # Build single-file widget + server bundle
npm run mcp:test        # Vitest: all 21 rooms, bundle integrity, stdio, local HTTP, and Vercel /api/mcp handler tests
npm run mcp:e2e         # Playwright: standalone + sandboxed MCP Apps iframe handshake & room solve
```
