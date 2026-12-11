export function Brand({ detail }: { detail?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-ink text-white">
        <svg viewBox="0 0 32 32" className="h-4 w-4" aria-hidden="true">
          <path
            d="M6 24 16 6l10 18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path d="M10.5 18.2h11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </span>
      <div className="flex min-w-0 items-baseline gap-2">
        <p className="text-[15px] leading-none font-semibold tracking-tight text-ink">StaySharp</p>
        {detail ? <p className="truncate text-xs text-faint">{detail}</p> : null}
      </div>
    </div>
  )
}
