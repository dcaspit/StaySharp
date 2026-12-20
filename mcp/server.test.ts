import { resolve } from 'node:path'
import { RESOURCE_MIME_TYPE } from '@modelcontextprotocol/ext-apps/server'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { describe, expect, it } from 'vitest'
import { ROOM_SOLUTIONS } from '../src/data/dungeons/solutions.ts'
import { evaluateRoomSolution, getFreeRooms } from './rooms.ts'
import {
  MCP_SERVER_NAME,
  MINIGAME_RESOURCE_URI,
  loadWidgetHtml,
  startHttpServer,
} from './server.ts'

const SERVER_ENTRY = resolve(import.meta.dirname, '../dist-mcp/server.mjs')

describe('StaySharp MCP rooms & evaluation', () => {
  it('exposes exactly the 21 free rooms from Dungeons 1–3', () => {
    const rooms = getFreeRooms()
    expect(rooms).toHaveLength(21)
    expect(rooms.every((r) => (r.dungeonIndex ?? 1) <= 3)).toBe(true)
    expect(getFreeRooms(1)).toHaveLength(7)
    expect(getFreeRooms(2)).toHaveLength(7)
    expect(getFreeRooms(3)).toHaveLength(7)
  })

  it('passes every free room reference solution through the real interpreter', () => {
    for (const room of getFreeRooms()) {
      const solution = ROOM_SOLUTIONS[room.id]
      expect(solution, `missing fixture solution for ${room.id}`).toBeTruthy()
      const result = evaluateRoomSolution(room.id, solution)
      expect(result.passed, `${room.id} failed: ${result.error}`).toBe(true)
      expect(result.error).toBeNull()
      expect(result.xpReward).toBe(room.xpReward)
      expect(result.steps).toBeGreaterThan(0)
    }
  })

  it('reports clear failures for wrong code and rejects paywalled/unknown rooms', () => {
    const failed = evaluateRoomSolution('first-gate', 'move("right", 1);')
    expect(failed.passed).toBe(false)
    expect(failed.error).toContain('openDoor()')
    expect(failed.xpReward).toBe(0)

    expect(() => evaluateRoomSolution('map-mill', 'openDoor();')).toThrow(/Unknown free room/)
    expect(() => evaluateRoomSolution('does-not-exist', 'openDoor();')).toThrow(/Unknown free room/)
  })
})

describe('StaySharp MCP widget bundle integrity', () => {
  it('builds a self-contained single-file HTML bundle with no external asset links', () => {
    const html = loadWidgetHtml()
    expect(html.toLowerCase()).toContain('<!doctype html>')
    expect(html).toContain('<div id="root"></div>')
    expect(html).toContain('<script')
    expect(html).toContain('<style')
    // Must not depend on external scripts, stylesheets, or CDNs.
    expect(html).not.toMatch(/<script[^>]+src=["'][^"']+["']/i)
    expect(html).not.toMatch(/<link[^>]+rel=["']stylesheet["'][^>]+href=/i)
    expect(html).not.toContain('fonts.googleapis.com')
  })
})

describe('StaySharp MCP server over stdio', () => {
  it('handles initialize, tools/list, resources/list, resources/read, and tools/call', async () => {
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [SERVER_ENTRY],
    })
    const client = new Client({ name: 'staysharp-stdio-test', version: '0.1.0' })

    try {
      await client.connect(transport)
      expect(client.getServerVersion()?.name).toBe(MCP_SERVER_NAME)

      const { tools } = await client.listTools()
      const toolNames = tools.map((t) => t.name)
      expect(toolNames).toEqual(
        expect.arrayContaining(['play_minigame', 'start_room', 'list_rooms', 'submit_solution', 'get_hint']),
      )

      const playTool = tools.find((t) => t.name === 'play_minigame')
      const meta = playTool?._meta as Record<string, unknown> | undefined
      expect((meta?.ui as { resourceUri?: string } | undefined)?.resourceUri).toBe(MINIGAME_RESOURCE_URI)
      expect(meta?.['ui/resourceUri']).toBe(MINIGAME_RESOURCE_URI)

      const { resources } = await client.listResources()
      const uiResource = resources.find((r) => r.uri === MINIGAME_RESOURCE_URI)
      expect(uiResource).toBeDefined()
      expect(uiResource?.mimeType).toBe(RESOURCE_MIME_TYPE)

      const readRes = await client.readResource({ uri: MINIGAME_RESOURCE_URI })
      const firstContent = readRes.contents[0]
      expect(firstContent).toBeDefined()
      expect(firstContent.mimeType).toBe(RESOURCE_MIME_TYPE)
      expect('text' in firstContent && firstContent.text.toLowerCase().includes('<!doctype html>')).toBe(true)

      const playRes = await client.callTool({
        name: 'play_minigame',
        arguments: { roomId: 'first-gate' },
      })
      expect(playRes.isError).toBeFalsy()
      const playStructured = playRes.structuredContent as {
        room: { id: string; title: string; starter: string }
        rooms: unknown[]
      }
      expect(playStructured.room.id).toBe('first-gate')
      expect(playStructured.room.title).toBe('The First Gate')
      expect(playStructured.rooms).toHaveLength(21)

      const listRes = await client.callTool({
        name: 'list_rooms',
        arguments: { dungeon: 1 },
      })
      const listStructured = listRes.structuredContent as { rooms: unknown[]; total: number }
      expect(listStructured.total).toBe(7)

      const hintRes = await client.callTool({
        name: 'get_hint',
        arguments: { roomId: 'twins' },
      })
      const hintStructured = hintRes.structuredContent as { roomId: string; hint: string; tip: string }
      expect(hintStructured.roomId).toBe('twins')
      expect(hintStructured.hint.length).toBeGreaterThan(10)

      const passRes = await client.callTool({
        name: 'submit_solution',
        arguments: { roomId: 'first-gate', code: ROOM_SOLUTIONS['first-gate'] },
      })
      const passStructured = passRes.structuredContent as { passed: boolean; xpReward: number; nextRoomId: string }
      expect(passStructured.passed).toBe(true)
      expect(passStructured.xpReward).toBe(100)
      expect(passStructured.nextRoomId).toBe('embers')

      const failRes = await client.callTool({
        name: 'submit_solution',
        arguments: { roomId: 'twins', code: 'move("up", 3);\nmove("right", 3);\nopenDoor();' },
      })
      const failStructured = failRes.structuredContent as { passed: boolean; error: string }
      expect(failStructured.passed).toBe(false)
      expect(failStructured.error).toContain('const')
    } finally {
      await client.close()
    }
  })
})

describe('StaySharp MCP server over Streamable HTTP', () => {
  it('handles /health and full MCP lifecycle over Streamable HTTP', async () => {
    const httpHandle = await startHttpServer({ port: 0, host: '127.0.0.1' })
    const transport = new StreamableHTTPClientTransport(new URL(httpHandle.url))
    const client = new Client({ name: 'staysharp-http-test', version: '0.1.0' })

    try {
      const healthRes = await fetch(`http://127.0.0.1:${httpHandle.port}/health`)
      expect(healthRes.status).toBe(200)
      const healthJson = (await healthRes.json()) as { ok: boolean; rooms: number; endpoint: string }
      expect(healthJson).toMatchObject({ ok: true, rooms: 21, endpoint: '/mcp' })

      await client.connect(transport)
      expect(client.getServerVersion()?.name).toBe(MCP_SERVER_NAME)

      const { tools } = await client.listTools()
      expect(tools.some((t) => t.name === 'play_minigame')).toBe(true)

      const { resources } = await client.listResources()
      expect(resources.some((r) => r.uri === MINIGAME_RESOURCE_URI)).toBe(true)

      const readRes = await client.readResource({ uri: MINIGAME_RESOURCE_URI })
      expect(readRes.contents[0]?.mimeType).toBe(RESOURCE_MIME_TYPE)

      const startRes = await client.callTool({
        name: 'start_room',
        arguments: { roomId: 'embers' },
      })
      const startStructured = startRes.structuredContent as { room: { id: string } }
      expect(startStructured.room.id).toBe('embers')

      const evalRes = await client.callTool({
        name: 'submit_solution',
        arguments: { roomId: 'embers', code: ROOM_SOLUTIONS.embers },
      })
      const evalStructured = evalRes.structuredContent as { passed: boolean; guardsDefeated: number }
      expect(evalStructured.passed).toBe(true)
      expect(evalStructured.guardsDefeated).toBe(1)
    } finally {
      await client.close().catch(() => {})
      await httpHandle.close()
    }
  })
})
