import Link from "next/link";
import Logo from "./Logo";

export default function SiteFooter() {
  return (
    <footer className="mx-auto max-w-[1200px] px-4 pb-10 pt-16 sm:px-8">
      <div className="flex flex-col gap-6 border-t border-deep-ink/15 pt-8 sm:flex-row sm:items-center sm:justify-between">
        <Logo />
        <ul className="flex flex-wrap gap-x-2 text-[14px] font-medium">
          <li>
            <Link href="/about" className="inline-block rounded-full px-3 py-3 hover:bg-soft-meadow">
              About
            </Link>
          </li>
          <li>
            <Link href="/" className="inline-block rounded-full px-3 py-3 hover:bg-soft-meadow">
              Open the app
            </Link>
          </li>
        </ul>
      </div>
      <p className="mt-4 text-[14px] text-slate">A personal tool for studying short-form scripts.</p>
    </footer>
  );
}
