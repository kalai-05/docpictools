"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Menu, ShieldCheck, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Logo } from "@/components/brand/logo";
import { NavLink } from "@/components/layout/nav-link";
import { buttonVariants } from "@/components/ui/button";
import { mainNav } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/**
 * Mobile navigation as a modal sheet. Base UI's Dialog handles the focus trap,
 * Escape to close, scroll locking and returning focus to the menu button.
 */
export function MobileNav() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "lg:hidden")}
        aria-label="Open menu"
      >
        <Menu className="size-5" aria-hidden="true" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-foreground/20 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 supports-[-webkit-touch-callout:none]:absolute" />
        <Dialog.Popup className="fixed inset-x-0 top-0 z-50 flex max-h-dvh flex-col overflow-y-auto border-b bg-background shadow-overlay outline-none transition-[opacity,translate] duration-150 ease-out data-ending-style:-translate-y-2 data-ending-style:opacity-0 data-starting-style:-translate-y-2 data-starting-style:opacity-0">
          <div className="flex h-16 items-center justify-between px-4 sm:px-6">
            <Dialog.Title className="sr-only">Menu</Dialog.Title>
            <Link
              href="/"
              onClick={close}
              aria-label={`${siteConfig.name} home`}
              className="rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <Logo />
            </Link>
            <Dialog.Close
              className={buttonVariants({ variant: "ghost", size: "icon" })}
              aria-label="Close menu"
            >
              <X className="size-5" aria-hidden="true" />
            </Dialog.Close>
          </div>
          <nav aria-label="Mobile" className="px-4 pb-4 sm:px-6">
            <ul className="flex flex-col gap-1">
              {mainNav.map((item) => (
                <li key={item.href}>
                  <NavLink
                    item={item}
                    onClick={close}
                    className="flex min-h-12 items-center rounded-lg px-3 text-base font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none aria-[current=page]:bg-primary-soft aria-[current=page]:text-primary"
                  />
                </li>
              ))}
            </ul>
          </nav>
          <div className="border-t bg-surface px-4 py-4 sm:px-6">
            <Dialog.Description className="flex items-start gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
              {siteConfig.name} processes every file in your browser. Nothing is uploaded.
            </Dialog.Description>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
