import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  RESOURCE_MIME_TYPE,
  registerAppResource,
  registerAppTool,
} from '@modelcontextprotocol/ext-apps/server'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { isInitializeRequest } from '@modelcontextprotocol/sdk/types.js'
import { z } from 'zod'
import {
  STAYSHARP_WEB_URL,
  evaluateRoomSolution,
  formatRoomTextFallback,
  getDefaultFreeRoom,
  getFreeRoomById,
  getFreeRooms,
  getRandomFreeRoom,
  serializeRoomPayload,
  serializeRoomSummary,
} from './rooms.ts'

export const MINIGAME_RESOURCE_URI = 'ui://staysharp/minigame.html'
export const MCP_SERVER_NAME = 'staysharp-minigame'
export const MCP_SERVER_VERSION = '0.1.0'

const HERE = dirname(fileURLToPath(import.meta.url))

export interface StaySharpServerOptions {
  /** Override path to the built single-file widget HTML. */
  widgetHtmlPath?: string
  /** Provide widget HTML directly (useful in tests). */
  widgetHtml?: string
}

export function resolveWidgetHtmlPath(customPath?: string): string {
  if (customPath) return resolve(customPath)
  // Works when running from `dist-mcp/server.mjs` (built), `mcp/server.ts` (dev/tsx),
  // or a bundled Vercel Function where `dist-mcp/widget/index.html` is relative to `process.cwd()`.
  const candidates = HERE.endsWith('dist-mcp')
    ? [resolve(HERE, 'widget/index.html'), resolve(process.cwd(), 'dist-mcp/widget/index.html')]
    : [resolve(HERE, '../dist-mcp/widget/index.html'), resolve(process.cwd(), 'dist-mcp/widget/index.html')]
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate
  }
  return candidates[0]
}

export function loadWidgetHtml(options?: StaySharpServerOptions): string {
  if (options?.widgetHtml !== undefined) return options.widgetHtml
  const htmlPath = resolveWidgetHtmlPath(options?.widgetHtmlPath)
  try {
    return readFileSync(htmlPath, 'utf8')
  } catch {
    throw new Error(
      `StaySharp MCP widget bundle not found at ${htmlPath}. Run "npm run mcp:build" first.`,
    )
  }
}

function selectRoom(args: {
  roomId?: string
  dungeon?: number
  random?: boolean
  excludeRoomId?: string
}) {
  if (args.roomId) {
    const found = getFreeRoomById(args.roomId)
    if (!found) {
      throw new Error(
        `Unknown free room "${args.roomId}". Call list_rooms to see the 21 free rooms across Dungeons 1–3.`,
      )
    }
    return found
  }
  if (args.random) {
    return getRandomFreeRoom(args.excludeRoomId, args.dungeon)
  }
  if (args.dungeon !== undefined) {
    const dungeonRooms = getFreeRooms(args.dungeon)
    if (dungeonRooms.length > 0) return dungeonRooms[0]
  }
  return getDefaultFreeRoom()
}

export function createStaySharpMcpServer(options?: StaySharpServerOptions): McpServer {
  const server = new McpServer({
    name: MCP_SERVER_NAME,
    version: MCP_SERVER_VERSION,
  })

  const allRoomSummaries = getFreeRooms().map(serializeRoomSummary)

  registerAppResource(
    server,
    'StaySharp TypeScript Minigame',
    MINIGAME_RESOURCE_URI,
    {
      description:
        'Interactive TypeScript dungeon minigame widget for playing StaySharp rooms directly inside AI chat.',
      _meta: {
        ui: {
          prefersBorder: true,
        },
      },
    },
    async () => ({
      contents: [
        {
          uri: MINIGAME_RESOURCE_URI,
          mimeType: RESOURCE_MIME_TYPE,
          text: loadWidgetHtml(options),
          _meta: {
            ui: {
              prefersBorder: true,
            },
          },
        },
      ],
    }),
  )

  const launchRoomHandler = async (args: {
    roomId?: string
    dungeon?: number
    random?: boolean
    excludeRoomId?: string
  }) => {
    try {
      const room = selectRoom(args)
      const roomPayload = serializeRoomPayload(room)
      return {
        content: [{ type: 'text' as const, text: formatRoomTextFallback(room) }],
        structuredContent: {
          room: roomPayload,
          rooms: allRoomSummaries,
          webUrl: STAYSHARP_WEB_URL,
        },
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load room.'
      return {
        isError: true,
        content: [{ type: 'text' as const, text: message }],
      }
    }
  }

  registerAppTool(
    server,
    'play_minigame',
    {
      title: 'Play StaySharp TypeScript Minigame',
      description:
        'Launch an interactive StaySharp TypeScript dungeon minigame right inside chat. Optionally pick a specific roomId, dungeon (1–3), or random room.',
      inputSchema: {
        roomId: z
          .string()
          .optional()
          .describe('Optional room ID from Dungeons 1–3 (e.g. "first-gate", "embers", "twins", "warden").'),
        dungeon: z
          .number()
          .int()
          .min(1)
          .max(3)
          .optional()
          .describe('Optional free dungeon number (1 = Foundations, 2 = Objects & Interfaces, 3 = Unions & Narrowing).'),
        random: z
          .boolean()
          .optional()
          .describe('If true, picks a random playable room (optionally within the given dungeon).'),
      },
      _meta: {
        ui: {
          resourceUri: MINIGAME_RESOURCE_URI,
        },
      },
    },
    launchRoomHandler,
  )

  registerAppTool(
    server,
    'start_room',
    {
      title: 'Start StaySharp Room',
      description:
        'Load a specific StaySharp TypeScript dungeon room (or a random one) in the embedded minigame widget.',
      inputSchema: {
        roomId: z
          .string()
          .optional()
          .describe('Room ID to load (e.g. "first-gate", "stairs", "schema-hall", "union-fork").'),
        dungeon: z.number().int().min(1).max(3).optional().describe('Optional dungeon filter (1–3) when picking random.'),
        random: z.boolean().optional().describe('Pick a random free room.'),
        excludeRoomId: z.string().optional().describe('Optional current room ID to avoid when picking a random room.'),
      },
      _meta: {
        ui: {
          resourceUri: MINIGAME_RESOURCE_URI,
        },
      },
    },
    launchRoomHandler,
  )

  server.registerTool(
    'list_rooms',
    {
      title: 'List StaySharp Free Rooms',
      description: 'List the 21 playable TypeScript dungeon rooms from Dungeons 1–3.',
      inputSchema: {
        dungeon: z.number().int().min(1).max(3).optional().describe('Optional dungeon filter (1, 2, or 3).'),
      },
    },
    async ({ dungeon }) => {
      const rooms = getFreeRooms(dungeon).map(serializeRoomSummary)
      const lines = [
        `StaySharp Free Campaign (${rooms.length} room${rooms.length === 1 ? '' : 's'}):`,
        ...rooms.map(
          (room) =>
            `- [D${room.dungeonIndex} · #${room.order}] ${room.id} — ${room.title}${room.kind === 'boss' ? ' [BOSS]' : ''} (${room.concept}, ${room.xpReward} XP)`,
        ),
        '',
        'Call `play_minigame` or `start_room` with any `roomId` to play.',
      ]
      return {
        content: [{ type: 'text' as const, text: lines.join('\n') }],
        structuredContent: {
          rooms,
          total: rooms.length,
        },
      }
    },
  )

  server.registerTool(
    'submit_solution',
    {
      title: 'Submit TypeScript Solution',
      description:
        'Execute and validate a TypeScript solution against a StaySharp dungeon room using the real Babel AST dungeon interpreter.',
      inputSchema: {
        roomId: z.string().describe('Room ID to evaluate against (e.g. "first-gate").'),
        code: z.string().describe('Handwritten TypeScript code to run in the room.'),
      },
    },
    async ({ roomId, code }) => {
      try {
        const result = evaluateRoomSolution(roomId, code)
        const lines = [
          result.summary,
          `Keys: ${result.keysCollected}/${result.totalKeys} · Guards: ${result.guardsDefeated}/${result.totalGuards} · Steps: ${result.steps}`,
        ]
        if (result.passed && result.nextRoomId) {
          lines.push(`Next room: \`${result.nextRoomId}\` (call \`start_room\` with roomId: "${result.nextRoomId}").`)
        } else if (!result.passed && result.error) {
          lines.push(`Error (line ${result.errorLine ?? 1}): ${result.error}`)
        }
        return {
          content: [{ type: 'text' as const, text: lines.join('\n') }],
          structuredContent: {
            passed: result.passed,
            roomId: result.roomId,
            roomTitle: result.roomTitle,
            concept: result.concept,
            frames: result.frames,
            finalBoard: result.finalBoard,
            steps: result.steps,
            keysCollected: result.keysCollected,
            totalKeys: result.totalKeys,
            guardsDefeated: result.guardsDefeated,
            totalGuards: result.totalGuards,
            xpReward: result.xpReward,
            error: result.error,
            errorLine: result.errorLine,
            nextRoomId: result.nextRoomId,
            summary: result.summary,
          },
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Evaluation failed.'
        return {
          isError: true,
          content: [{ type: 'text' as const, text: message }],
        }
      }
    },
  )

  server.registerTool(
    'get_hint',
    {
      title: 'Get Room Hint',
      description: 'Get the lesson tip and route hint for a StaySharp dungeon room.',
      inputSchema: {
        roomId: z.string().describe('Room ID (e.g. "first-gate").'),
      },
    },
    async ({ roomId }) => {
      const room = getFreeRoomById(roomId)
      if (!room) {
        return {
          isError: true,
          content: [
            {
              type: 'text' as const,
              text: `Unknown free room "${roomId}". Call list_rooms to see available rooms.`,
            },
          ],
        }
      }
      return {
        content: [
          {
            type: 'text' as const,
            text: `Hint for ${room.title} (${room.concept}):\n- Tip: ${room.tip}\n- Route hint: ${room.hint}`,
          },
        ],
        structuredContent: {
          roomId: room.id,
          roomTitle: room.title,
          concept: room.concept,
          tip: room.tip,
          hint: room.hint,
        },
      }
    },
  )

  return server
}

export async function startStdioServer(options?: StaySharpServerOptions): Promise<McpServer> {
  const server = createStaySharpMcpServer(options)
  const transport = new StdioServerTransport()
  await server.connect(transport)
  return server
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim()
  if (!raw) return undefined
  return JSON.parse(raw)
}

function setCorsHeaders(res: ServerResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS')
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version, Last-Event-ID, Authorization',
  )
  res.setHeader('Access-Control-Expose-Headers', 'Mcp-Session-Id, MCP-Protocol-Version')
}

export interface HttpServerHandle {
  server: Server
  port: number
  url: string
  close: () => Promise<void>
}

export async function startHttpServer(
  options?: StaySharpServerOptions & { port?: number; host?: string },
): Promise<HttpServerHandle> {
  const host = options?.host ?? '127.0.0.1'
  const requestedPort = options?.port ?? Number(process.env.PORT ?? 3001)

  const sessions = new Map<
    string,
    { server: McpServer; transport: StreamableHTTPServerTransport }
  >()

  const httpServer = createServer(async (req, res) => {
    setCorsHeaders(res)

    if (req.method === 'OPTIONS') {
      res.writeHead(204)
      res.end()
      return
    }

    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? `${host}:${requestedPort}`}`)

    if (url.pathname === '/health' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(
        JSON.stringify({
          ok: true,
          name: MCP_SERVER_NAME,
          version: MCP_SERVER_VERSION,
          endpoint: '/mcp',
          rooms: getFreeRooms().length,
        }),
      )
      return
    }

    if (url.pathname !== '/mcp') {
      res.writeHead(404, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: 'Not found. Use /mcp for MCP Streamable HTTP or /health.' }))
      return
    }

    try {
      const sessionIdHeader = req.headers['mcp-session-id']
      const sessionId = Array.isArray(sessionIdHeader) ? sessionIdHeader[0] : sessionIdHeader

      if (req.method === 'POST') {
        let parsedBody: unknown
        try {
          parsedBody = await readJsonBody(req)
        } catch {
          res.writeHead(400, { 'Content-Type': 'application/json' })
          res.end(
            JSON.stringify({
              jsonrpc: '2.0',
              error: { code: -32700, message: 'Parse error: invalid JSON body' },
              id: null,
            }),
          )
          return
        }

        if (sessionId && sessions.has(sessionId)) {
          const entry = sessions.get(sessionId)!
          await entry.transport.handleRequest(req, res, parsedBody)
          return
        }

        if (!sessionId && isInitializeRequest(parsedBody)) {
          const mcpServer = createStaySharpMcpServer(options)
          const transport = new StreamableHTTPServerTransport({
            sessionIdGenerator: () => randomUUID(),
            onsessioninitialized: (newSessionId) => {
              sessions.set(newSessionId, { server: mcpServer, transport })
            },
          })

          transport.onclose = () => {
            if (transport.sessionId) {
              sessions.delete(transport.sessionId)
            }
          }

          await mcpServer.connect(transport)
          await transport.handleRequest(req, res, parsedBody)
          return
        }

        res.writeHead(400, { 'Content-Type': 'application/json' })
        res.end(
          JSON.stringify({
            jsonrpc: '2.0',
            error: {
              code: -32000,
              message: 'Bad Request: missing or unknown Mcp-Session-Id. Send an initialize request first.',
            },
            id: null,
          }),
        )
        return
      }

      if (req.method === 'GET' || req.method === 'DELETE') {
        if (!sessionId || !sessions.has(sessionId)) {
          res.writeHead(400, { 'Content-Type': 'application/json' })
          res.end(
            JSON.stringify({
              jsonrpc: '2.0',
              error: { code: -32000, message: 'Bad Request: missing or unknown Mcp-Session-Id.' },
              id: null,
            }),
          )
          return
        }
        const entry = sessions.get(sessionId)!
        await entry.transport.handleRequest(req, res)
        return
      }

      res.writeHead(405, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: 'Method not allowed' }))
    } catch (error) {
      console.error('[staysharp-mcp] HTTP handler error:', error)
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'application/json' })
        res.end(
          JSON.stringify({
            jsonrpc: '2.0',
            error: { code: -32603, message: 'Internal server error' },
            id: null,
          }),
        )
      }
    }
  })

  await new Promise<void>((resolveListen, rejectListen) => {
    httpServer.once('error', rejectListen)
    httpServer.listen(requestedPort, host, () => {
      httpServer.off('error', rejectListen)
      resolveListen()
    })
  })

  const addr = httpServer.address()
  const actualPort = typeof addr === 'object' && addr ? addr.port : requestedPort
  const mcpUrl = `http://${host}:${actualPort}/mcp`

  return {
    server: httpServer,
    port: actualPort,
    url: mcpUrl,
    close: async () => {
      for (const entry of sessions.values()) {
        await entry.transport.close().catch(() => {})
      }
      sessions.clear()
      await new Promise<void>((resolveClose) => httpServer.close(() => resolveClose()))
    },
  }
}

function parseCliArgs(argv: string[]) {
  let mode: 'stdio' | 'http' = process.env.MCP_TRANSPORT === 'http' ? 'http' : 'stdio'
  let port = Number(process.env.PORT ?? 3001)
  let host = process.env.HOST ?? '127.0.0.1'

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--http') mode = 'http'
    else if (arg === '--stdio') mode = 'stdio'
    else if (arg === '--port' && argv[i + 1]) {
      port = Number(argv[++i])
    } else if (arg.startsWith('--port=')) {
      port = Number(arg.slice('--port='.length))
    } else if (arg === '--host' && argv[i + 1]) {
      host = argv[++i]
    } else if (arg.startsWith('--host=')) {
      host = arg.slice('--host='.length)
    }
  }

  return { mode, port, host }
}

export {
  MCP_CORS_HEADERS,
  handleVercelDelete,
  handleVercelGet,
  handleVercelOptions,
  handleVercelPost,
} from './webHandler.ts'

const isEntrypoint = (() => {
  const entry = process.argv[1]
  if (!entry) return false
  return resolve(entry) === resolve(fileURLToPath(import.meta.url))
})()

if (isEntrypoint) {
  const { mode, port, host } = parseCliArgs(process.argv.slice(2))
  if (mode === 'http') {
    startHttpServer({ port, host })
      .then(({ url }) => {
        console.error(`[staysharp-mcp] Streamable HTTP server listening at ${url}`)
      })
      .catch((error) => {
        console.error('[staysharp-mcp] Failed to start HTTP server:', error)
        process.exit(1)
      })
  } else {
    startStdioServer()
      .then(() => {
        console.error('[staysharp-mcp] stdio server connected')
      })
      .catch((error) => {
        console.error('[staysharp-mcp] Failed to start stdio server:', error)
        process.exit(1)
      })
  }
}
