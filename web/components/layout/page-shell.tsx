import { cn } from "@/lib/utils";

/** Standard page container + heading. Use for every route so spacing and typography stay consistent. */
export function PageShell({ title, description, actions, children, className }: {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto max-w-6xl px-4 py-10 sm:px-6", className)}>
      {title ? (
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold sm:text-4xl">{title}</h1>
            {description ? <p className="mt-2 max-w-2xl text-muted">{description}</p> : null}
          </div>
          {actions}
        </div>
      ) : null}
      {children}
    </div>
  );
}
