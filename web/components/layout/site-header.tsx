import Link from "next/link";
import { GithubIcon } from "@/components/ui/icons";
import { Logo } from "./logo";
import { NavLink } from "./nav-link";
import { ThemeToggle } from "./theme-toggle";
import { DOCS_URL, GITHUB_URL } from "@/lib/utils";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" aria-label="Biodata Simulator home"><Logo /></Link>
        <nav aria-label="Main" className="flex items-center gap-1">
          <NavLink href="/signals">Signals</NavLink>
          <NavLink href="/patients">Patients</NavLink>
          <a href={DOCS_URL} className="hidden rounded-md px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface-2 sm:block" rel="noreferrer">Docs</a>
          <a href={GITHUB_URL} aria-label="GitHub repository" rel="noreferrer" className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-text">
            <GithubIcon className="h-4 w-4" />
          </a>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
