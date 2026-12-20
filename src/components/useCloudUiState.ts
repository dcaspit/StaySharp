import { useEffect, useState } from 'react'
import { CLOUD_EVENT, getCloudUiState } from '../engine/cloudAuth'

export function useCloudUiState() {
  const [state, setState] = useState(getCloudUiState)
  useEffect(() => {
    const sync = () => setState(getCloudUiState())
    window.addEventListener(CLOUD_EVENT, sync)
    sync()
    return () => window.removeEventListener(CLOUD_EVENT, sync)
  }, [])
  return state
}
