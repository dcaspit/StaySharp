import {
  handleVercelDelete,
  handleVercelGet,
  handleVercelOptions,
  handleVercelPost,
} from '../dist-mcp/server.mjs'

export function OPTIONS() {
  return handleVercelOptions()
}

export function GET(request) {
  return handleVercelGet(request)
}

export function DELETE() {
  return handleVercelDelete()
}

export async function POST(request) {
  return handleVercelPost(request)
}
