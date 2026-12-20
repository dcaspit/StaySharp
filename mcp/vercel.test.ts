import { execFileSync } from 'node:child_process'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { resolve } from 'node:path'
import { RESOURCE_MIME_TYPE } from '@modelcontextprotocol/ext-apps/server'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { describe, expect, it } from 'vitest'
import { ROOM_SOLUTIONS } from '../src/data/dungeons/solutions.ts'
import { MCP_SERVER_NAME, MINIGAME_RESOURCE_URI } from './server.ts'
import {
  handleVercelDelete as DELETE,
  handleVercelGet as GET,
  handleVercelOptions as OPTIONS,
  handleVercelPost as POST,
} from './webHandler.ts'

async function postJsonRpc(body: unknown, extraHeaders?: Record<string, string>) {
  const req = new Request('https://stay-sharp-one.vercel.app/api/mcp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      ...extraHeaders,
    },
    body: JSON.stringify(body),
  })
  return POST(req)
}

async function startVercelAdapterServer() {
  const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    const url = `http://127.0.0.1${req.url ?? '/api/mcp'}`
    const headers = new Headers()
    for (const [key, value] of Object.entries(req.headers)) {
      if (value === undefined) continue
      if (Array.isArray(value)) {
        for (const item of value) headers.append(key, item)
      } else {
        headers.set(key, value)
      }
    }

    let webRes: Response
    if (req.method === 'OPTIONS') {
      webRes = OPTIONS()
    } else if (req.method === 'GET') {
      webRes = GET(new Request(url, { method: 'GET', headers }))
    } else if (req.method === 'DELETE') {
      webRes = DELETE()
    } else if (req.method === 'POST') {
      const chunks: Buffer[] = []
      for await (const chunk of req) {
        chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
      }
      const body = Buffer.concat(chunks)
      webRes = await POST(new Request(url, { method: 'POST', headers, body }))
    } else {
      webRes = new Response('Method Not Allowed', { status: 405 })
    }

    res.statusCode = webRes.status
    webRes.headers.forEach((value, key) => {
      res.setHeader(key, value)
    })
    const responseBytes = Buffer.from(await webRes.arrayBuffer())
    res.end(responseBytes)
  })

  await new Promise<void>((resolveListen, rejectListen) => {
    server.once('error', rejectListen)
    server.listen(0, '127.0.0.1', () => {
      server.off('error', rejectListen)
      resolveListen()
    })
  })

  const addr = server.address()
  const port = typeof addr === 'object' && addr ? addr.port : 0
  return {
    url: `http://127.0.0.1:${port}/api/mcp`,
    close: () => new Promise<void>((resolveClose) => server.close(() => resolveClose())),
  }
}

describe('Vercel /api/mcp stateless Streamable HTTP handler', () => {
  it('handles CORS OPTIONS preflight cleanly', () => {
    const res = OPTIONS()
    expect(res.status).toBe(204)
    expect(res.headers.get('access-control-allow-origin')).toBe('*')
    expect(res.headers.get('access-control-allow-methods')).toContain('POST')
    expect(res.headers.get('access-control-allow-headers')).toContain('Mcp-Session-Id')
    expect(res.headers.get('access-control-allow-headers')).toContain('MCP-Protocol-Version')
  })

  it('serves JSON health metadata on GET and returns 405 for SSE GET and DELETE', async () => {
    const infoRes = GET(
      new Request('https://stay-sharp-one.vercel.app/api/mcp', {
        method: 'GET',
        headers: { Accept: 'application/json' },
      }),
    )
    expect(infoRes.status).toBe(200)
    expect(infoRes.headers.get('access-control-allow-origin')).toBe('*')
    const info = (await infoRes.json()) as {
      ok: boolean
      name: string
      mode: string
      endpoint: string
      rooms: number
    }
    expect(info).toMatchObject({
      ok: true,
      name: MCP_SERVER_NAME,
      mode: 'stateless',
      endpoint: '/api/mcp',
      rooms: 21,
    })

    const sseRes = GET(
      new Request('https://stay-sharp-one.vercel.app/api/mcp', {
        method: 'GET',
        headers: { Accept: 'text/event-stream' },
      }),
    )
    expect(sseRes.status).toBe(405)
    expect(sseRes.headers.get('access-control-allow-origin')).toBe('*')
    expect(sseRes.headers.get('allow')).toContain('POST')

    const delRes = DELETE()
    expect(delRes.status).toBe(405)
    expect(delRes.headers.get('access-control-allow-origin')).toBe('*')
  })

  it('handles stateless JSON-RPC POST calls directly with CORS headers', async () => {
    const initRes = await postJsonRpc({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-03-26',
        capabilities: {},
        clientInfo: { name: 'direct-test', version: '1.0.0' },
      },
    })
    expect(initRes.status).toBe(200)
    expect(initRes.headers.get('access-control-allow-origin')).toBe('*')
    const initJson = (await initRes.json()) as {
      result: { serverInfo: { name: string } }
    }
    expect(initJson.result.serverInfo.name).toBe(MCP_SERVER_NAME)

    const readRes = await postJsonRpc({
      jsonrpc: '2.0',
      id: 2,
      method: 'resources/read',
      params: { uri: MINIGAME_RESOURCE_URI },
    })
    expect(readRes.status).toBe(200)
    const readJson = (await readRes.json()) as {
      result: { contents: Array<{ uri: string; mimeType: string; text: string }> }
    }
    const widget = readJson.result.contents[0]
    expect(widget.uri).toBe(MINIGAME_RESOURCE_URI)
    expect(widget.mimeType).toBe(RESOURCE_MIME_TYPE)
    expect(widget.text.toLowerCase()).toContain('<!doctype html>')
    expect(widget.text).toContain('<div id="root"></div>')
    expect(widget.text).toContain('<style')
    expect(widget.text).not.toMatch(/<script[^>]+src=["'][^"']+["']/i)
  })

  it('completes a full MCP SDK StreamableHTTPClientTransport session against the Vercel exports', async () => {
    const adapter = await startVercelAdapterServer()
    const transport = new StreamableHTTPClientTransport(new URL(adapter.url))
    const client = new Client({ name: 'staysharp-vercel-e2e', version: '0.1.0' })

    try {
      await client.connect(transport)
      expect(client.getServerVersion()?.name).toBe(MCP_SERVER_NAME)

      const { tools } = await client.listTools()
      expect(tools.map((t) => t.name)).toEqual(
        expect.arrayContaining(['play_minigame', 'start_room', 'list_rooms', 'submit_solution', 'get_hint']),
      )

      const { resources } = await client.listResources()
      const uiResource = resources.find((r) => r.uri === MINIGAME_RESOURCE_URI)
      expect(uiResource).toBeDefined()
      expect(uiResource?.mimeType).toBe(RESOURCE_MIME_TYPE)

      const readRes = await client.readResource({ uri: MINIGAME_RESOURCE_URI })
      const content = readRes.contents[0]
      expect(content?.mimeType).toBe(RESOURCE_MIME_TYPE)
      expect('text' in content && content.text.toLowerCase().includes('<!doctype html>')).toBe(true)

      const playRes = await client.callTool({
        name: 'play_minigame',
        arguments: { roomId: 'first-gate' },
      })
      expect(playRes.isError).toBeFalsy()
      const playStructured = playRes.structuredContent as {
        room: { id: string; title: string }
        rooms: unknown[]
      }
      expect(playStructured.room.id).toBe('first-gate')
      expect(playStructured.rooms).toHaveLength(21)

      const startRes = await client.callTool({
        name: 'start_room',
        arguments: { roomId: 'embers' },
      })
      const startStructured = startRes.structuredContent as { room: { id: string } }
      expect(startStructured.room.id).toBe('embers')

      const submitRes = await client.callTool({
        name: 'submit_solution',
        arguments: { roomId: 'embers', code: ROOM_SOLUTIONS.embers },
      })
      const submitStructured = submitRes.structuredContent as {
        passed: boolean
        guardsDefeated: number
        xpReward: number
      }
      expect(submitStructured.passed).toBe(true)
      expect(submitStructured.guardsDefeated).toBe(1)
      expect(submitStructured.xpReward).toBeGreaterThan(0)
    } finally {
      await client.close().catch(() => {})
      await adapter.close()
    }
  })

  it('loads and executes api/mcp.js directly in native Node.js ESM without a bundler', () => {
    const apiEntry = resolve(import.meta.dirname, '../api/mcp.js')
    const script = `
      import { GET, OPTIONS, POST, DELETE } from ${JSON.stringify(apiEntry)};
      const opt = OPTIONS();
      const get = GET(new Request('https://stay-sharp-one.vercel.app/api/mcp'));
      const info = await get.json();
      const del = DELETE();
      const init = await POST(new Request('https://stay-sharp-one.vercel.app/api/mcp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json, text/event-stream',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'resources/read',
          params: { uri: ${JSON.stringify(MINIGAME_RESOURCE_URI)} },
        }),
      }));
      const read = await init.json();
      const html = read.result.contents[0].text;
      console.log(JSON.stringify({
        optStatus: opt.status,
        getStatus: get.status,
        delStatus: del.status,
        rooms: info.rooms,
        readStatus: init.status,
        hasStyle: html.includes('<style'),
      }));
    `
    const stdout = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
      encoding: 'utf8',
    })
    const result = JSON.parse(stdout.trim()) as {
      optStatus: number
      getStatus: number
      delStatus: number
      rooms: number
      readStatus: number
      hasStyle: boolean
    }
    expect(result).toEqual({
      optStatus: 204,
      getStatus: 200,
      delStatus: 405,
      rooms: 21,
      readStatus: 200,
      hasStyle: true,
    })
  })
})
