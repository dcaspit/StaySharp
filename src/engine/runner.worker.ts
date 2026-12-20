import { loadRoom } from '../data/dungeons'
import { runProgram } from './codeRunner'

self.onmessage = async ({ data }: MessageEvent<{ id: string; code: string }>) => {
  const room = await loadRoom(data.id)
  if (!room) throw new Error('Unknown room')
  self.postMessage(runProgram(room, data.code))
}
