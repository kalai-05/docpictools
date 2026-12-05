import {
  ArrowRight,
  FileText,
  Image as ImageIcon,
  SquareUser,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

import { getCategoryPath, getToolPath, getToolsByCategory } from "@/config/tools";
import { type CategoryDefinition, type ToolCategory } from "@/types/tool";

const categoryIcons: Record<ToolCategory, LucideIcon> = {
  image: ImageIcon,
  pdf: FileText,
  photo: SquareUser,
};

interface CategoryCardProps {
  category: CategoryDefinition;
}

/**
 * A category with its tools. The heading links to the category page and each
 * tool name links to its tool page, so every link has one clear destination.
 */
export function CategoryCard({ category }: CategoryCardProps) {
  const Icon = categoryIcons[category.slug];
  const categoryTools = getToolsByCategory(category.slug);
  const headingId = `category-${category.slug}`;

  return (
    <article
      aria-labelledby={headingId}
      className="flex h-full flex-col rounded-2xl border bg-card p-6 shadow-card"
    >
      <span
        className="inline-flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary"
        aria-hidden="true"
      >
        <Icon className="size-6" />
      </span>
      <h3 id={headingId} className="mt-5 text-lg font-semibold">
        <Link
          href={getCategoryPath(category.slug)}
          className="rounded-sm hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {category.name}
        </Link>
      </h3>
      <p className="mt-2 text-sm text-muted-foreground">{category.description}</p>

      <ul className="mt-5 flex flex-col gap-1 border-t pt-4">
        {categoryTools.map((tool) => (
          <li key={tool.slug}>
            <Link
              href={getToolPath(tool)}
              className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm text-foreground transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {tool.name}
              {tool.status === "planned" ? (
                <span className="text-xs text-muted-foreground">Soon</span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>

      <Link
        href={getCategoryPath(category.slug)}
        className="mt-auto inline-flex items-center gap-1.5 self-start rounded-sm pt-5 text-sm font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        All {category.name.toLowerCase()}
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </article>
  );
}
