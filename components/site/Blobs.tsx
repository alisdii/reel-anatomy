// Decorative organic shapes behind the hero card. Decoration only: never used as UI fills.
export default function Blobs() {
  return (
    <svg
      viewBox="0 0 600 540"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      aria-hidden="true"
      focusable="false"
    >
      <path className="blob" style={{ "--delay": "0s" } as React.CSSProperties} fill="#59e25d"
        d="M120 60C190 10 300 30 330 100C360 170 310 250 230 270C150 290 60 250 40 170C30 120 70 85 120 60Z" />
      <path className="blob" style={{ "--delay": "-4s" } as React.CSSProperties} fill="#e261e5"
        d="M380 40C450 20 560 60 570 140C580 220 520 280 440 270C360 260 310 190 320 120C325 85 345 52 380 40Z" />
      <path className="blob" style={{ "--delay": "-8s" } as React.CSSProperties} fill="#ffe228"
        d="M60 300C110 250 210 260 250 320C290 380 260 470 190 490C120 510 40 470 30 400C25 360 35 325 60 300Z" />
      <path className="blob" style={{ "--delay": "-12s" } as React.CSSProperties} fill="#130e30"
        d="M400 330C460 300 550 330 560 400C570 460 510 510 440 505C370 500 330 450 335 395C337 365 365 345 400 330Z" />
    </svg>
  );
}
