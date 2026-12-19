import { DEFAULT_TRACK } from '../data/tracks'
import { runCodingQuest } from './codeRunner'

// Resolve test functions in the worker: functions cannot be structured-cloned.
self.onmessage = ({ data }: MessageEvent<{ key: string; code: string }>) => {
  const [id, phaseId] = data.key.split(':')
  const node = DEFAULT_TRACK.nodes.find((n) => n.id === id)
  const lab = node?.kind === 'boss' ? node.phases.find((p) => p.id === phaseId) : node
  if (lab?.kind !== 'coding') throw new Error('Unknown lab')
  const { functionName, testCases } = lab.coding
  self.postMessage(runCodingQuest(data.code, functionName, testCases))
}
