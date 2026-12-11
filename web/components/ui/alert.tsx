import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { AlertTriangle, Info } from "lucide-react";
import { cn } from "@/lib/utils";

const alertVariants = cva("flex gap-3 rounded-md border p-3 text-sm", {
  variants: {
    variant: {
      info: "border-border bg-surface-2 text-text",
      error: "border-danger/40 bg-danger/10 text-text",
    },
  },
  defaultVariants: { variant: "info" },
});

export function Alert({ className, variant, children, ...props }: React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof alertVariants>) {
  const Icon = variant === "error" ? AlertTriangle : Info;
  return (
    <div role={variant === "error" ? "alert" : "status"} className={cn(alertVariants({ variant }), className)} {...props}>
      <Icon aria-hidden className={cn("mt-0.5 h-4 w-4 shrink-0", variant === "error" ? "text-danger" : "text-primary")} />
      <div>{children}</div>
    </div>
  );
}
