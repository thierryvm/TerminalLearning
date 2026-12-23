import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "./utils";

const cardVariants = cva(
  "flex flex-col rounded-xl border",
  {
    variants: {
      variant: {
        default: "bg-card text-card-foreground gap-6",
        // Terminal Learning — GitHub-dark surface (THI-95)
        // 20/12/2026: the same quiet surface as the landing's cards (.tl-card).
        "tl-surface":
          "bg-[color-mix(in_srgb,var(--github-bg-tertiary)_70%,transparent)] border-[var(--github-border-secondary)] shadow-[inset_0_1px_0_rgb(255_255_255/0.03)] text-[var(--github-text-primary)] gap-0",
        // Terminal Learning — compact stat tile (THI-95)
        "tl-stat":
          "bg-[color-mix(in_srgb,var(--github-bg-tertiary)_70%,transparent)] border-[var(--github-border-secondary)] shadow-[inset_0_1px_0_rgb(255_255_255/0.03)] text-[var(--github-text-primary)] items-center justify-center p-4 gap-0",
        // Terminal Learning — module card with dynamic gradient (THI-95)
        // The gradient + border colour are injected via className at usage site.
        "tl-module":
          "bg-gradient-to-br text-[var(--github-text-primary)] transition-all duration-200 p-4 gap-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 has-[[data-card-title]:focus-visible]:ring-2 has-[[data-card-title]:focus-visible]:ring-emerald-500/60",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Card({
  className,
  variant,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof cardVariants>) {
  return (
    <div
      data-slot="card"
      className={cn(cardVariants({ variant, className }))}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-1.5 px-6 pt-6 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-6",
        className,
      )}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <h4
      data-slot="card-title"
      className={cn("leading-none", className)}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <p
      data-slot="card-description"
      className={cn("text-muted-foreground", className)}
      {...props}
    />
  );
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
        className,
      )}
      {...props}
    />
  );
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-content"
      className={cn("px-6 [&:last-child]:pb-6", className)}
      {...props}
    />
  );
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn("flex items-center px-6 pb-6 [.border-t]:pt-6", className)}
      {...props}
    />
  );
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
  cardVariants,
};
