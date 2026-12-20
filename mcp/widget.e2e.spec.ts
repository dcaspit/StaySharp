import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { expect, test } from '@playwright/test'
import { ROOM_SOLUTIONS } from '../src/data/dungeons/solutions.ts'
import { evaluateRoomSolution, getFreeRoomById, getFreeRooms, serializeRoomPayload, serializeRoomSummary } from './rooms.ts'

const WIDGET_HTML_PATH = resolve(import.meta.dirname, '../dist-mcp/widget/index.html')
const WIDGET_FILE_URL = pathToFileURL(WIDGET_HTML_PATH).href

test.describe('StaySharp MCP single-file widget UI', () => {
  test('renders standalone, toggles hint, reports errors, and solves TypeScript rooms with zero console/page errors', async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    const pageErrors: string[] = []
    const failedRequests: string[] = []

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })
    page.on('pageerror', (err) => {
      pageErrors.push(err.message)
    })
    page.on('requestfailed', (req) => {
      failedRequests.push(`${req.url()} (${req.failure()?.errorText ?? 'failed'})`)
    })

    await page.goto(WIDGET_FILE_URL)
    await expect(page.getByTestId('staysharp-minigame')).toBeVisible()
    await expect(page.getByTestId('room-title')).toContainText('The First Gate')
    await expect(page.getByTestId('mini-streak')).toContainText('Streak: 0 · 0/21')
    await expect(page.getByTestId('full-game-link')).toHaveAttribute('href', 'https://stay-sharp-one.vercel.app/')

    // Hint toggle
    await page.getByTestId('hint-toggle-btn').click()
    await expect(page.getByTestId('hint-panel')).toBeVisible()
    await page.getByTestId('hint-toggle-btn').click()
    await expect(page.getByTestId('hint-panel')).toBeHidden()

    // Failing solution shows clear error readout
    await page.getByTestId('mini-editor').fill('move("right", 1);')
    await page.getByTestId('run-code-btn').click()
    await expect(page.getByTestId('mini-feedback')).toContainText('openDoor()')

    // Solving Room 1 (first-gate)
    await page.getByTestId('mini-editor').fill(ROOM_SOLUTIONS['first-gate'])
    await page.getByTestId('run-code-btn').click()
    await expect(page.getByTestId('mini-victory')).toBeVisible({ timeout: 5000 })
    await expect(page.getByTestId('mini-streak')).toContainText('Streak: 1 · 1/21')

    // Switch to Room 3 (twins) via dropdown and solve it
    await page.getByTestId('room-select').selectOption('twins')
    await expect(page.getByTestId('room-title')).toContainText('Twin Locks')
    await page.getByTestId('mini-editor').fill(ROOM_SOLUTIONS.twins)
    await page.getByTestId('run-code-btn').click()
    await expect(page.getByTestId('mini-victory')).toBeVisible({ timeout: 8000 })
    await expect(page.getByTestId('mini-streak')).toContainText('Streak: 2 · 2/21')

    // Random button switches rooms cleanly
    await page.getByTestId('random-room-btn').click()
    await expect(page.getByTestId('room-title')).not.toContainText('Twin Locks')

    expect(consoleErrors).toEqual([])
    expect(pageErrors).toEqual([])
    expect(failedRequests).toEqual([])
  })

  test('completes MCP Apps postMessage handshake inside a sandboxed iframe and calls server tools', async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    const pageErrors: string[] = []

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })
    page.on('pageerror', (err) => {
      pageErrors.push(err.message)
    })

    const widgetHtml = readFileSync(WIDGET_HTML_PATH, 'utf8')
    const embersRoom = serializeRoomPayload(getFreeRoomById('embers')!)
    const allRooms = getFreeRooms().map(serializeRoomSummary)

    // Expose real StaySharp server evaluation to the mock MCP Apps host page
    await page.exposeFunction('hostEvaluateSolution', (roomId: string, code: string) => {
      return evaluateRoomSolution(roomId, code)
    })

    await page.setContent(`
      <!doctype html>
      <html>
        <body style="margin:0;background:#090b14;">
          <iframe
            id="app-frame"
            sandbox="allow-scripts"
            style="width:100%;height:700px;border:0;"
          ></iframe>
          <script>
            window.__hostEvents = [];
            const iframe = document.getElementById('app-frame');
            const initialRoom = ${JSON.stringify(embersRoom)};
            const allRooms = ${JSON.stringify(allRooms)};

            window.addEventListener('message', async (event) => {
              const msg = event.data;
              if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0') return;
              window.__hostEvents.push(msg.method || 'response');

              if (msg.method === 'ui/initialize') {
                iframe.contentWindow.postMessage({
                  jsonrpc: '2.0',
                  id: msg.id,
                  result: {
                    protocolVersion: '2026-01-26',
                    hostInfo: { name: 'playwright-mcp-host', version: '1.0.0' },
                    hostCapabilities: { serverTools: {}, openLinks: {} },
                    hostContext: { theme: 'dark', displayMode: 'inline' },
                  },
                }, '*');
                return;
              }

              if (msg.method === 'ui/notifications/initialized') {
                iframe.contentWindow.postMessage({
                  jsonrpc: '2.0',
                  method: 'ui/notifications/tool-result',
                  params: {
                    content: [{ type: 'text', text: 'Loaded Ember Crossing' }],
                    structuredContent: { room: initialRoom, rooms: allRooms },
                  },
                }, '*');
                return;
              }

              if (msg.method === 'tools/call') {
                const { name, arguments: args } = msg.params || {};
                if (name === 'submit_solution') {
                  const evalRes = await window.hostEvaluateSolution(args.roomId, args.code);
                  iframe.contentWindow.postMessage({
                    jsonrpc: '2.0',
                    id: msg.id,
                    result: {
                      content: [{ type: 'text', text: evalRes.summary }],
                      structuredContent: evalRes,
                    },
                  }, '*');
                  return;
                }
              }

              if (msg.method === 'ui/update-model-context') {
                iframe.contentWindow.postMessage({
                  jsonrpc: '2.0',
                  id: msg.id,
                  result: {},
                }, '*');
              }
            });
          </script>
        </body>
      </html>
    `)

    await page.evaluate((html) => {
      const iframe = document.getElementById('app-frame') as HTMLIFrameElement
      iframe.srcdoc = html
    }, widgetHtml)

    const frame = page.frameLocator('#app-frame')
    await expect(frame.getByTestId('room-title')).toContainText('Ember Crossing', { timeout: 5000 })

    // Solve Ember Crossing through the MCP Apps host -> submit_solution round-trip
    await frame.getByTestId('mini-editor').fill(ROOM_SOLUTIONS.embers)
    await frame.getByTestId('run-code-btn').click()
    await expect(frame.getByTestId('mini-victory')).toBeVisible({ timeout: 8000 })
    await expect(frame.getByTestId('mini-streak')).toContainText('Streak: 1 · 1/21')

    const hostEvents = await page.evaluate(() => (window as unknown as { __hostEvents: string[] }).__hostEvents)
    expect(hostEvents).toContain('ui/initialize')
    expect(hostEvents).toContain('ui/notifications/initialized')
    expect(hostEvents).toContain('tools/call')
    expect(hostEvents).toContain('ui/update-model-context')

    expect(consoleErrors).toEqual([])
    expect(pageErrors).toEqual([])
  })
})
