import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

export function Text({ children }: { children: string }) {
  return <>{children.split(/`([^`]+)`/g).map((s, i) => (i % 2 ? <code key={i}>{s}</code> : s))}</>
}

export function Dialog({
  title,
  close,
  children,
  testId,
  className,
}: {
  title: string
  close: () => void
  children: ReactNode
  testId?: string
  className?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      data-testid={testId}
      className={className}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="dialog-body stack">
        <div className="between">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0
  return (
    <div
      className="meter"
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
    >
      <span style={{ transform: `scaleX(${ratio})` }} />
    </div>
  )
}
