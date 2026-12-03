export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="13" fill="var(--accent)" />
      <path
        d="M6.8 8.6c4.9 2.3 7.8 6 7.8 7.4s-2.9 5.1-7.8 7.4M25.2 8.6c-4.9 2.3-7.8 6-7.8 7.4s2.9 5.1 7.8 7.4"
        fill="none"
        stroke="var(--accent-ink)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function Logo() {
  return (
    <span className="logo">
      <LogoMark />
      <span className="logo-text">
        Padel<span>Booking</span>
      </span>
    </span>
  )
}
