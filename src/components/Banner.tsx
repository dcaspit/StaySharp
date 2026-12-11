export function Banner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-coral/40 bg-coral/10 px-4 py-3 text-sm text-paper"
    >
      {message}
    </div>
  )
}
