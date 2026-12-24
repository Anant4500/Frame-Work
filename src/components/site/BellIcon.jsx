/** @param dot - the gold dot that says something is new */
export function BellIcon({ dot }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M6 10a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7z" />
      <path d="M10 20.5h4" />
      {dot && <circle cx="18" cy="5" r="4" fill="#E5AE63" stroke="none" />}
    </svg>
  )
}
