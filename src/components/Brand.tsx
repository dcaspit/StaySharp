import { BrandMark } from './BrandMark.tsx'

export const PRODUCT_NAME = 'MorningDiff'

export function Brand({ detail }: { detail?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="brand-mark grid h-7 w-7 shrink-0 place-items-center rounded-md">
        <BrandMark />
      </span>
      <div className="flex min-w-0 items-baseline gap-2">
        <p className="brand-wordmark text-[15px] leading-none font-semibold tracking-tight">{PRODUCT_NAME}</p>
        {detail ? <p className="truncate text-xs text-faint">{detail}</p> : null}
      </div>
    </div>
  )
}
