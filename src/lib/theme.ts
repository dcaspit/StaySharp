import { useCallback, useEffect, useState } from 'react'

/** Matches the inline script in index.html. Absent means "follow the system". */
export const THEME_KEY = 'staysharp.theme'

export type Theme = 'light' | 'dark'

const META: Record<Theme, string> = { light: '#fafafa', dark: '#131211' }

function stored(): Theme | null {
  try {
    const value = localStorage.getItem(THEME_KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

function system(): Theme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function apply(theme: Theme): void {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', META[theme])
}

/** The resolved theme, and a toggle that pins the other one. Follows the system until toggled. */
export function useTheme(): readonly [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(() => stored() ?? system())

  useEffect(() => {
    apply(theme)
  }, [theme])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => {
      if (stored() === null) setTheme(system())
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  const toggle = useCallback(() => {
    setTheme((current) => {
      const next: Theme = current === 'dark' ? 'light' : 'dark'
      try {
        // Choosing the system's own theme goes back to following the system.
        if (next === system()) localStorage.removeItem(THEME_KEY)
        else localStorage.setItem(THEME_KEY, next)
      } catch {
        // Storage blocked: the choice lasts for this visit.
      }
      return next
    })
  }, [])

  return [theme, toggle] as const
}
