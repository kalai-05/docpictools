import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageContainer, PageHeader } from "@/components/layout/page-container";
import { CategoryCard } from "@/components/tools/category-card";
import { ToolCard } from "@/components/tools/tool-card";
import {
  categories,
  categoryOrder,
  findTool,
  getToolPath,
  getToolsByCategory,
  isToolCategory,
} from "@/config/tools";
import { createCategoryMetadata } from "@/lib/seo/metadata";

/** Every category page is prerendered. Unknown categories render the 404 page. */
export function generateStaticParams() {
  return categoryOrder.map((category) => ({ category }));
}

export async function generateMetadata({ params }: PageProps<"/[category]">) {
  const { category } = await params;
  return isToolCategory(category) ? createCategoryMetadata(category) : {};
}

export default async function CategoryPage({ params }: PageProps<"/[category]">) {
  const { category } = await params;
  if (!isToolCategory(category)) notFound();

  const info = categories[category];
  const categoryTools = getToolsByCategory(category);
  const otherCategories = categoryOrder.filter((other) => other !== category);

  return (
    <>
      <PageContainer className="py-10 sm:py-14">
        <PageHeader
          breadcrumbs={<Breadcrumbs items={[{ label: info.name }]} />}
          title={`Free Online ${info.name}`}
          description={`${info.description} Every tool runs in your browser, so your files are never uploaded.`}
        />
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categoryTools.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} headingLevel="h2" />
          ))}
        </ul>
      </PageContainer>

      <section aria-labelledby="guide-heading" className="border-t">
        <PageContainer className="py-12 sm:py-16">
          <h2 id="guide-heading" className="text-xl font-semibold tracking-tight">
            Which tool do I need?
          </h2>
          <ul className="mt-6 grid gap-3 md:grid-cols-2">
            {info.guide.map((entry) => {
              const tool = findTool(entry.slug);
              if (!tool) return null;
              return (
                <li key={entry.need}>
                  <Link
                    href={getToolPath(tool)}
                    className="group flex h-full items-center justify-between gap-4 rounded-xl border bg-card p-4 shadow-card transition-[box-shadow,border-color] hover:border-primary/30 hover:shadow-card-hover focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    <span>
                      <span className="block text-sm text-muted-foreground">{entry.need}</span>
                      <span className="mt-1 block font-medium text-foreground">
                        Use the {tool.name}
                      </span>
                    </span>
                    <ArrowRight
                      className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </PageContainer>
      </section>

      <section aria-labelledby="other-categories-heading" className="border-t bg-surface">
        <PageContainer className="py-12 sm:py-16">
          <h2 id="other-categories-heading" className="text-xl font-semibold tracking-tight">
            Other categories
          </h2>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {otherCategories.map((other) => (
              <CategoryCard key={other} category={categories[other]} />
            ))}
          </div>
        </PageContainer>
      </section>
    </>
  );
}
