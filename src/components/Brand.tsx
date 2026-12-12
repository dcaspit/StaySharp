import { BrandMark } from './BrandMark.tsx'

export const PRODUCT_NAME = 'MorningDiff'

export function Brand({ detail }: { detail?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <BrandMark />
      <div className="flex min-w-0 items-baseline gap-2">
        <p className="brand-wordmark font-serif text-[15px] leading-none font-medium tracking-tight">{PRODUCT_NAME}</p>
        {detail ? <p className="truncate text-xs text-faint">{detail}</p> : null}
      </div>
    </div>
  )
}
