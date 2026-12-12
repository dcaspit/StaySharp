import { linkHandler, routePath, type Route } from '../lib/router.ts'
import { useTheme } from '../lib/theme.ts'
import { BrandMark } from './BrandMark.tsx'
import { PRODUCT_NAME } from './Brand.tsx'

export type AppTab = 'today' | 'practice' | 'streak'

const ITEMS: { id: AppTab; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'practice', label: 'Practice' },
  { id: 'streak', label: 'Streak' },
]

export function TopNav({ active }: { active?: AppTab }) {
  const home: Route = { name: 'today' }
  const [theme, toggleTheme] = useTheme()
  return (
    <header className="sticky top-0 z-40 flex h-[68px] items-center justify-between bg-nav px-4 sm:px-10">
      <a href={routePath(home)} onClick={linkHandler(home)} className="flex min-w-0 items-center gap-2.5 rounded-md">
        <BrandMark className="h-6 w-6 shrink-0" />
        <span className="brand-wordmark font-serif text-[17px] leading-none font-medium tracking-tight sm:text-[19px]">
          {PRODUCT_NAME}
        </span>
      </a>
      <nav className="flex items-center gap-4 sm:gap-7" aria-label="Primary">
        {ITEMS.map((item) => {
          const current = active === item.id
          const route: Route = { name: item.id }
          return (
            <a
              key={item.id}
              href={routePath(route)}
              aria-current={current ? 'page' : undefined}
              onClick={linkHandler(route)}
              className={`text-[13.5px] font-medium ${current ? 'text-ink' : 'text-faint hover:text-muted'}`}
            >
              {item.label}
            </a>
          )
        })}
        <button
          type="button"
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
        >
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
      </nav>
    </header>
  )
}

function MoonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13.5 9.6A5.75 5.75 0 0 1 6.4 2.5a5.75 5.75 0 1 0 7.1 7.1Z" />
    </svg>
  )
}

function SunIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <circle cx="8" cy="8" r="3" />
      <path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.06 1.06M11.54 11.54l1.06 1.06M3.4 12.6l1.06-1.06M11.54 4.46l1.06-1.06" />
    </svg>
  )
}
