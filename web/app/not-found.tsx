import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <PageShell>
      <div className="py-24 text-center">
        <p className="tabular font-mono text-6xl font-semibold text-primary">404</p>
        <h1 className="mt-4 text-2xl font-semibold">Flatline: this page does not exist</h1>
        <p className="mt-2 text-muted">The signal you are looking for was never generated.</p>
        <Link href="/signals" className={buttonVariants({ className: "mt-8" })}>Browse the signals</Link>
      </div>
    </PageShell>
  );
}
