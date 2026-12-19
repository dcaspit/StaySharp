import { describe, expect, it } from 'vitest'
import { mobileFoundationsTrack } from '../data/tracks/mobileFoundations.ts'
import { runCodingQuest } from './codeRunner.ts'

describe('codeRunner', () => {
  const codingNodes = mobileFoundationsTrack.nodes.filter((n) => n.kind === 'coding')
  const bossNode = mobileFoundationsTrack.nodes.find((n) => n.kind === 'boss')
  const bossCodingPhases = bossNode
    ? bossNode.phases.filter((p) => p.kind === 'coding')
    : []

  it('has at least 3 standalone coding quests and 2 boss coding phases', () => {
    expect(codingNodes.length).toBeGreaterThanOrEqual(3)
    expect(bossCodingPhases.length).toBeGreaterThanOrEqual(2)
  })

  for (const node of codingNodes) {
    it(`coding quest "${node.id}": starter code fails and solution passes 100%`, () => {
      const starter = runCodingQuest(
        node.coding.starterCode,
        node.coding.functionName,
        node.coding.testCases,
      )
      expect(starter.compileError).toBeNull()
      expect(starter.passedAll).toBe(false)

      const solved = runCodingQuest(
        node.coding.solutionCode,
        node.coding.functionName,
        node.coding.testCases,
      )
      expect(solved.compileError).toBeNull()
      expect(solved.passedAll).toBe(true)
      expect(solved.passedCount).toBe(node.coding.testCases.length)
    })
  }

  for (const phase of bossCodingPhases) {
    it(`boss phase "${phase.id}": starter code fails and solution passes 100%`, () => {
      const starter = runCodingQuest(
        phase.coding.starterCode,
        phase.coding.functionName,
        phase.coding.testCases,
      )
      expect(starter.compileError).toBeNull()
      expect(starter.passedAll).toBe(false)

      const solved = runCodingQuest(
        phase.coding.solutionCode,
        phase.coding.functionName,
        phase.coding.testCases,
      )
      expect(solved.compileError).toBeNull()
      expect(solved.passedAll).toBe(true)
      expect(solved.passedCount).toBe(phase.coding.testCases.length)
    })
  }

  it('supports basic TypeScript annotations and export syntax', () => {
    const tsCode = `
      export type OS = 'ios' | 'android'
      export function buildCardStyle(os: OS, compact: boolean): Record<string, number> {
        const base = { borderRadius: 16, padding: compact ? 12 : 20 }
        return os === 'android'
          ? { ...base, elevation: 4 }
          : { ...base, shadowOpacity: 0.15, shadowRadius: 8 }
      }
    `
    const node = codingNodes[0]
    const result = runCodingQuest(tsCode, node.coding.functionName, node.coding.testCases)
    expect(result.compileError).toBeNull()
    expect(result.passedAll).toBe(true)
  })

  it('blocks browser globals inside user code safely', () => {
    const node = codingNodes[0]
    const result = runCodingQuest(
      `function buildCardStyle() { return window.location.href }`,
      node.coding.functionName,
      node.coding.testCases,
    )
    expect(result.passedAll).toBe(false)
    expect(result.compileError).toContain('disabled')
  })
})
