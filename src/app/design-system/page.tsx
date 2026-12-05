import { type Metadata } from "next";
import { notFound } from "next/navigation";

import { ComponentShowcase } from "@/components/design-system/component-showcase";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageContainer, PageHeader } from "@/components/layout/page-container";
import { ToolCard } from "@/components/tools/tool-card";
import { tools } from "@/config/tools";
import { type ToolDefinition } from "@/types/tool";

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false, follow: false },
};

const swatches = [
  { name: "primary", className: "bg-primary" },
  { name: "primary-soft", className: "bg-primary-soft" },
  { name: "foreground", className: "bg-foreground" },
  { name: "muted-foreground", className: "bg-muted-foreground" },
  { name: "surface", className: "bg-surface" },
  { name: "muted", className: "bg-muted" },
  { name: "border", className: "bg-border" },
  { name: "success", className: "bg-success" },
  { name: "warning", className: "bg-warning" },
  { name: "destructive", className: "bg-destructive" },
] as const;

/**
 * Internal component gallery. Only available in development; production
 * builds return 404 and the page is never listed in the sitemap.
 */
export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") notFound();

  const [firstTool] = tools;
  const availableExample: ToolDefinition | undefined = firstTool
    ? { ...firstTool, status: "available" }
    : undefined;

  return (
    <PageContainer size="default" className="py-10 sm:py-14">
      <PageHeader
        breadcrumbs={<Breadcrumbs items={[{ label: "Design system" }]} />}
        eyebrow="Development only"
        title="Design system"
        description="Tokens and reusable components for DocPicTools. This page is not available in production."
      />

      <div className="mt-12 flex flex-col gap-16">
        <section className="flex flex-col gap-5">
          <h2 className="text-xl font-semibold tracking-tight">Colour tokens</h2>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            {swatches.map((swatch) => (
              <li key={swatch.name} className="flex flex-col gap-2">
                <span className={`h-16 rounded-lg ring-1 ring-border ${swatch.className}`} />
                <code className="text-xs text-muted-foreground">{swatch.name}</code>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-5">
          <h2 className="text-xl font-semibold tracking-tight">Tool cards</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {availableExample ? <ToolCard tool={availableExample} /> : null}
            {tools.slice(1, 3).map((tool) => (
              <ToolCard key={tool.slug} tool={tool} />
            ))}
          </ul>
          <p className="text-sm text-muted-foreground">
            The first card shows the available state; its link 404s until the tool page exists.
          </p>
        </section>

        <ComponentShowcase />
      </div>
    </PageContainer>
  );
}
