import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";
import { type FaqItem } from "@/types/content";

interface FaqListProps {
  items: readonly FaqItem[];
  className?: string;
}

/**
 * Questions as native <details>/<summary> disclosures: keyboard and screen
 * reader support come from the browser, and answers stay in the HTML for
 * search engines even while collapsed.
 *
 * No FAQPage structured data: Google shows FAQ rich results only for
 * well-known government and health sites, so the markup would add nothing.
 */
export function FaqList({ items, className }: FaqListProps) {
  return (
    <div className={cn("divide-y rounded-2xl border bg-card shadow-card", className)}>
      {items.map((item) => (
        <details key={item.question} className="group px-5 sm:px-6">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-left font-medium text-foreground marker:hidden focus-visible:rounded-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
            <span className="text-base">{item.question}</span>
            <ChevronDown
              className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <p className="pb-5 text-muted-foreground">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
