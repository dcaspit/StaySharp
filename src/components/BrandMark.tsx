/**
 * Temporary monogram for the header slot.
 * Replace this SVG with the chosen logo; keep `viewBox="0 0 32 32"` and
 * `currentColor` so `.brand-mark` in `src/index.css` still sizes and colors it.
 * The browser icon lives in `public/favicon.svg` and should be swapped alongside it.
 */
export function BrandMark() {
  return (
    <svg viewBox="0 0 32 32" className="h-4 w-4" aria-hidden="true">
      <path
        d="M8 24.5V8.5L16 17 24 8.5v16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}
