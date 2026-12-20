import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import { getFreeRooms } from '../mcp/rooms.ts'
import {
  MCP_SERVER_NAME,
  MCP_SERVER_VERSION,
  createStaySharpMcpServer,
  type StaySharpServerOptions,
} from '../mcp/server.ts'

export const MCP_CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers':
    'Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version, Last-Event-ID, Authorization',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id, MCP-Protocol-Version',
  'Access-Control-Max-Age': '86400',
}

function withCors(response: Response): Response {
  const headers = new Headers(response.headers)
  for (const [key, value] of Object.entries(MCP_CORS_HEADERS)) {
    headers.set(key, value)
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

function jsonRpcErrorResponse(
  status: number,
  code: number,
  message: string,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(
    JSON.stringify({
      jsonrpc: '2.0',
      error: { code, message },
      id: null,
    }),
    {
      status,
      headers: {
        'Content-Type': 'application/json',
        ...MCP_CORS_HEADERS,
        ...extraHeaders,
      },
    },
  )
}

export function OPTIONS(): Response {
  return new Response(null, {
    status: 204,
    headers: MCP_CORS_HEADERS,
  })
}

export function GET(request: Request): Response {
  const accept = request.headers.get('accept') ?? ''
  // Stateless MCP Streamable HTTP servers that do not expose a standalone GET SSE stream
  // return 405 Method Not Allowed when a client requests text/event-stream.
  if (accept.includes('text/event-stream')) {
    return jsonRpcErrorResponse(
      405,
      -32000,
      'Method not allowed: stateless MCP server does not support GET SSE streams. Use POST.',
      { Allow: 'POST, OPTIONS' },
    )
  }

  return new Response(
    JSON.stringify({
      ok: true,
      name: MCP_SERVER_NAME,
      version: MCP_SERVER_VERSION,
      transport: 'streamable-http',
      mode: 'stateless',
      endpoint: '/api/mcp',
      rooms: getFreeRooms().length,
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        ...MCP_CORS_HEADERS,
      },
    },
  )
}

export function DELETE(): Response {
  return jsonRpcErrorResponse(
    405,
    -32000,
    'Method not allowed: stateless MCP server does not maintain sessions.',
    { Allow: 'POST, OPTIONS' },
  )
}

export async function handleMcpPost(
  request: Request,
  options?: StaySharpServerOptions,
): Promise<Response> {
  const server = createStaySharpMcpServer(options)
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  })

  try {
    await server.connect(transport)
    const response = await transport.handleRequest(request)
    return withCors(response)
  } catch (error) {
    console.error('[staysharp-mcp] Vercel handler error:', error)
    return jsonRpcErrorResponse(500, -32603, 'Internal server error')
  } finally {
    await transport.close().catch(() => {})
    await server.close().catch(() => {})
  }
}

export async function POST(request: Request): Promise<Response> {
  return handleMcpPost(request)
}
