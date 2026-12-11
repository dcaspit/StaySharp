export function Brand({ detail }: { detail?: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-panel text-lime">
        <svg viewBox="0 0 32 32" className="h-5 w-5" aria-hidden="true">
          <path
            d="M6 24 16 6l10 18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path
            d="M10.5 18.2h11"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <div>
        <p className="font-serif text-xl leading-none tracking-tight">StaySharp</p>
        {detail ? (
          <p className="mt-1 font-mono text-[11px] tracking-[0.16em] text-faint uppercase">{detail}</p>
        ) : null}
      </div>
    </div>
  )
}
