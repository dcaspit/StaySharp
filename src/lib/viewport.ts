import { useCallback, useEffect, useState } from 'react'

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)

  useEffect(() => {
    const media = window.matchMedia(query)
    const onChange = () => setMatches(media.matches)
    media.addEventListener('change', onChange)
    onChange()
    return () => media.removeEventListener('change', onChange)
  }, [query])

  return matches
}

/** Wrap defaults on under 1024px and off on desktop, until the reader toggles it. */
export function useCodeWrap(): readonly [boolean, (next: boolean) => void] {
  const narrow = useMediaQuery('(max-width: 1023px)')
  const [override, setOverride] = useState<boolean | null>(null)
  const wrap = override ?? narrow
  const setWrap = useCallback((next: boolean) => {
    setOverride(next)
  }, [])
  return [wrap, setWrap] as const
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
