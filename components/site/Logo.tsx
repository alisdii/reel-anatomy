import Link from "next/link";

// The mark: a reel cut into three slices (hook, body, call to action) with a play button.
// Plain shapes with no clip-path or ids, so it can repeat on a page (nav and footer) and match brand/logo-mark.svg.
export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path d="M4.09 21A30 30 0 0 1 59.91 21Z" fill="#ffe228" />
      <path d="M2.83 25H61.17A30 30 0 0 1 59.5 44H4.5A30 30 0 0 1 2.83 25Z" fill="#130e30" />
      <path d="M6.62 48H57.38A30 30 0 0 1 6.62 48Z" fill="#130e30" />
      <path d="M27 28.5v11l9.5-5.5z" fill="#ffe228" />
    </svg>
  );
}

export default function Logo() {
  return (
    <Link href="/about" className="flex shrink-0 items-center gap-1.5 rounded-full py-2 pr-1 sm:gap-2.5 sm:pr-2" aria-label="Reel Anatomy, About">
      <LogoMark />
      <span className="whitespace-nowrap font-hedvig text-[19px] leading-none tracking-[-0.01em] sm:text-[22px]">reel anatomy</span>
    </Link>
  );
}
