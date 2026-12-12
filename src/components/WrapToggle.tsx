import { useId } from 'react'

export function WrapToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  const labelId = useId()
  return (
    <span className="wrap-toggle">
      <span id={labelId}>Wrap</span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby={labelId}
        className="wrap-switch"
        onClick={onToggle}
      >
        <span />
      </button>
    </span>
  )
}
