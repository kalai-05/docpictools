import { cva, type VariantProps } from "class-variance-authority";
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { type ReactNode } from "react";

import { cn } from "@/lib/utils";

const alertVariants = cva("relative flex gap-3 rounded-xl border p-4 text-sm", {
  variants: {
    variant: {
      info: "border-info/20 bg-info-soft text-foreground [&_[data-slot=alert-icon]]:text-info",
      success:
        "border-success/20 bg-success-soft text-foreground [&_[data-slot=alert-icon]]:text-success",
      warning:
        "border-warning/25 bg-warning-soft text-foreground [&_[data-slot=alert-icon]]:text-warning",
      error:
        "border-destructive/20 bg-destructive-soft text-foreground [&_[data-slot=alert-icon]]:text-destructive",
    },
  },
  defaultVariants: { variant: "info" },
});

export type AlertVariant = NonNullable<VariantProps<typeof alertVariants>["variant"]>;

const icons: Record<AlertVariant, typeof Info> = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleAlert,
};

interface AlertProps extends VariantProps<typeof alertVariants> {
  title?: ReactNode;
  children?: ReactNode;
  /** Optional action, e.g. a "Try again" button. */
  action?: ReactNode;
  /** Shows a close button when provided. */
  onDismiss?: () => void;
  className?: string;
  id?: string;
}

/**
 * Inline notification for messages tied to a place on the page, such as a
 * rejected file under the dropzone. Errors use role="alert" so screen readers
 * announce them immediately; other variants use the polite role="status".
 * For transient, page-level messages use the toast notifications instead.
 */
export function Alert({ variant, title, children, action, onDismiss, className, id }: AlertProps) {
  const resolved: AlertVariant = variant ?? "info";
  const Icon = icons[resolved];

  return (
    <div
      id={id}
      role={resolved === "error" ? "alert" : "status"}
      className={cn(alertVariants({ variant: resolved }), className)}
    >
      <Icon data-slot="alert-icon" className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title ? <p className="font-medium">{title}</p> : null}
        {children ? (
          <div className={cn("text-muted-foreground", title && "mt-1")}>{children}</div>
        ) : null}
        {action ? <div className="mt-3">{action}</div> : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="-mt-1 -mr-1 inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
