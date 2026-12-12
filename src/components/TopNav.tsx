import { BrandMark } from './BrandMark.tsx'
import { PRODUCT_NAME } from './Brand.tsx'

export type AppTab = 'today' | 'practice' | 'streak'

const ITEMS: { id: AppTab; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'practice', label: 'Practice' },
  { id: 'streak', label: 'Streak' },
]

export function TopNav({
  active,
  onSelect,
}: {
  active?: AppTab
  onSelect: (tab: AppTab) => void
}) {
  return (
    <header className="sticky top-0 z-40 flex h-[68px] items-center justify-between bg-[#F7F8FA] px-4 sm:px-10">
      <button
        type="button"
        onClick={() => onSelect('today')}
        className="flex min-w-0 items-center gap-2.5 rounded-md"
      >
        <BrandMark className="h-6 w-6 shrink-0" />
        <span className="brand-wordmark font-serif text-[17px] leading-none font-medium tracking-tight sm:text-[19px]">
          {PRODUCT_NAME}
        </span>
      </button>
      <nav className="flex items-center gap-4 sm:gap-7" aria-label="Primary">
        {ITEMS.map((item) => {
          const current = active === item.id
          return (
            <button
              key={item.id}
              type="button"
              aria-current={current ? 'page' : undefined}
              onClick={() => onSelect(item.id)}
              className={`text-[13.5px] font-medium ${current ? 'text-ink' : 'text-faint hover:text-muted'}`}
            >
              {item.label}
            </button>
          )
        })}
      </nav>
    </header>
  )
}
