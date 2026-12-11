import { GITHUB_URL } from "@/lib/utils";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-1">
          <p>
            <strong className="font-semibold text-text">All data is synthetic.</strong> Generated from simplified models for testing software, devices and AI. Not for clinical use.
          </p>
        </div>
        <p className="flex flex-wrap gap-x-4 gap-y-1">
          <a className="hover:text-text" href={GITHUB_URL} rel="noreferrer">GitHub</a>
          <a className="hover:text-text" href={`${GITHUB_URL}/blob/main/LICENSE`} rel="noreferrer">AGPL-3.0</a>
          <a className="hover:text-text" href={`${GITHUB_URL}/blob/main/CONTRIBUTING.md`} rel="noreferrer">Contribute</a>
        </p>
      </div>
    </footer>
  );
}
