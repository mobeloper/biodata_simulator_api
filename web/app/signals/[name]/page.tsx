import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Suspense } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { SignalExplorer } from "@/components/signals/signal-explorer";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { getControlSpecs } from "@/lib/controls";
import { getSignalDef, getSignalDefs } from "@/lib/signals";

type Props = { params: Promise<{ name: string }> };

// Static export: one prerendered page per signal the engine exposes.
export function generateStaticParams() {
  return getSignalDefs().map((d) => ({ name: d.id }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const def = getSignalDef((await params).name);
  if (!def) return {};
  return { title: `${def.title} simulator`, description: def.blurb, alternates: { canonical: `/signals/${def.id}/` } };
}

export default async function SignalPage({ params }: Props) {
  const def = getSignalDef((await params).name);
  if (!def) notFound();
  const controls = getControlSpecs(def.params); // read from openapi.json at build time
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://biodata-simulator.vercel.app";
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Dataset",
      name: `${def.title} synthetic biosignal`,
      description: def.blurb,
      url: `${siteUrl}/signals/${def.id}/`,
      license: "https://www.gnu.org/licenses/agpl-3.0.html",
      isAccessibleForFree: true,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
        { "@type": "ListItem", position: 2, name: "Signals", item: `${siteUrl}/signals/` },
        { "@type": "ListItem", position: 3, name: def.title, item: `${siteUrl}/signals/${def.id}/` },
      ],
    },
  ];
  return (
    <PageShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Link href="/signals" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-text"><ArrowLeft aria-hidden className="h-4 w-4" />All signals</Link>
      <div className="mb-8">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold sm:text-4xl">{def.title}</h1>
          <Badge variant="primary">{def.category}</Badge>
        </div>
        <p className="mt-2 max-w-2xl text-muted">{def.blurb}</p>
      </div>
      <Suspense fallback={<div className="grid gap-6 lg:grid-cols-[320px_1fr]"><Skeleton className="h-[600px]" /><Skeleton className="h-[480px]" /></div>}>
        <SignalExplorer signalId={def.id} controls={controls} />
      </Suspense>
    </PageShell>
  );
}
