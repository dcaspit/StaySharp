import { linkHandler, routePath, type Route } from '../lib/router.ts'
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
  return (
    <header className="sticky top-0 z-40 flex h-[68px] items-center justify-between bg-[#F7F8FA] px-4 sm:px-10">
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
      </nav>
    </header>
  )
}
