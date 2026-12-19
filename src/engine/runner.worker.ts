import { DEFAULT_TRACK } from '../data/tracks'
import { runProgram } from './codeRunner'
self.onmessage = ({ data }: MessageEvent<{ id: string; code: string }>) => {
  const room = DEFAULT_TRACK.nodes.find((n) => n.id === data.id)
  if (!room) throw new Error('Unknown room')
  self.postMessage(runProgram(room, data.code))
}
