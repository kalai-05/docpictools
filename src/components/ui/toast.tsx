"use client";

import { Toast } from "@base-ui/react/toast";
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { useMemo, type ReactNode } from "react";

import { cn } from "@/lib/utils";

type ToastType = "success" | "error" | "info" | "warning";

const toastIcons: Record<ToastType, typeof Info> = {
  success: CircleCheck,
  error: CircleAlert,
  info: Info,
  warning: TriangleAlert,
};

const iconColors: Record<ToastType, string> = {
  success: "text-success",
  error: "text-destructive",
  info: "text-info",
  warning: "text-warning",
};

function isToastType(value: unknown): value is ToastType {
  return typeof value === "string" && value in toastIcons;
}

/**
 * Provides toast notifications to the whole app. Render once in the root layout.
 * Base UI manages the live region, so new toasts are announced to screen readers,
 * pause while hovered or focused, and can be dismissed with a swipe or the
 * close button.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <Toast.Provider timeout={5000} limit={3}>
      {children}
      <Toast.Portal>
        <Toast.Viewport className="fixed right-4 bottom-4 left-4 z-[60] flex flex-col gap-2 outline-none sm:left-auto sm:w-96">
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

function ToastList() {
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => {
    const type: ToastType = isToastType(toast.type) ? toast.type : "info";
    const Icon = toastIcons[type];
    return (
      <Toast.Root
        key={toast.id}
        toast={toast}
        className="rounded-xl border bg-popover text-popover-foreground shadow-overlay [transform:translateX(var(--toast-swipe-movement-x))_translateY(var(--toast-swipe-movement-y))] transition-[opacity,transform] duration-200 ease-out select-none data-ending-style:opacity-0 data-limited:hidden data-starting-style:translate-y-2 data-starting-style:opacity-0"
      >
        <Toast.Content className="flex items-start gap-3 p-4">
          <Icon className={cn("mt-0.5 size-5 shrink-0", iconColors[type])} aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <Toast.Title className="text-sm font-medium" />
            <Toast.Description className="mt-0.5 text-sm text-muted-foreground" />
          </div>
          <Toast.Close
            aria-label="Dismiss notification"
            className="-mt-1 -mr-1 inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <X className="size-4" aria-hidden="true" />
          </Toast.Close>
        </Toast.Content>
      </Toast.Root>
    );
  });
}

interface NotifyOptions {
  description?: ReactNode;
  /** Milliseconds before auto-dismiss; 0 keeps it open until dismissed. */
  timeout?: number;
}

/**
 * Show success, error, info or warning toasts from any client component:
 *
 *   const notify = useNotify();
 *   notify.success("Image compressed", { description: "Saved 1.2 MB" });
 */
export function useNotify() {
  const manager = Toast.useToastManager();
  return useMemo(() => {
    const show =
      (type: ToastType) =>
      (title: ReactNode, options: NotifyOptions = {}) =>
        manager.add({
          type,
          title,
          description: options.description,
          timeout: options.timeout,
          // Errors interrupt (assertive); everything else is announced politely.
          priority: type === "error" ? "high" : "low",
        });
    return {
      success: show("success"),
      error: show("error"),
      info: show("info"),
      warning: show("warning"),
      dismiss: (id: string) => manager.close(id),
    };
  }, [manager]);
}
