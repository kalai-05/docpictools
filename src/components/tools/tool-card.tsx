import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { ToolIcon } from "@/components/tools/tool-icon";
import { getToolPath } from "@/config/tools";
import { type ToolDefinition } from "@/types/tool";

interface ToolCardProps {
  tool: ToolDefinition;
  /** Heading level inside the card, so it fits the surrounding outline. */
  headingLevel?: "h2" | "h3" | "h4";
  /** Replaces the tool's summary, e.g. to say why it's related to the current page. */
  description?: string;
}

/**
 * Every card is a full-card link to its tool page (one tab stop, whole card
 * clickable). Planned tools carry a "Coming soon" badge; their page explains
 * the tool without offering any upload or action. Render inside a <ul>.
 */
export function ToolCard({ tool, headingLevel: Heading = "h3", description }: ToolCardProps) {
  const isAvailable = tool.status === "available";

  return (
    <li className="list-none">
      <Link
        href={getToolPath(tool)}
        className="group flex h-full flex-col rounded-xl border bg-card p-5 shadow-card transition-[box-shadow,border-color] hover:border-primary/30 hover:shadow-card-hover focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <div className="flex items-start justify-between gap-3">
          <ToolIcon slug={tool.slug} />
          {isAvailable ? (
            <ArrowRight
              className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
              aria-hidden="true"
            />
          ) : (
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
              Coming soon
            </span>
          )}
        </div>
        <Heading className="mt-4 text-base font-semibold text-foreground">{tool.name}</Heading>
        <p className="mt-1.5 text-sm text-muted-foreground">{description ?? tool.summary}</p>
      </Link>
    </li>
  );
}
