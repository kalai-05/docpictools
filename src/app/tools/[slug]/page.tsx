import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AdSlot } from "@/components/ads/ad-slot";
import { FaqList } from "@/components/content/faq";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageContainer, PageHeader } from "@/components/layout/page-container";
import { JsonLd } from "@/components/seo/json-ld";
import { ToolCard } from "@/components/tools/tool-card";
import { ToolIcon } from "@/components/tools/tool-icon";
import { hasToolWorkspace } from "@/components/tools/tool-workspace-slugs";
import { ToolWorkspace } from "@/components/tools/tool-workspaces";
import { Alert } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { toolContent } from "@/config/tool-content";
import {
  categories,
  findTool,
  getCategoryPath,
  getToolPath,
  getToolsByCategory,
  tools,
} from "@/config/tools";
import { createToolMetadata } from "@/lib/seo/metadata";
import { type ToolDefinition } from "@/types/tool";

/** Every tool page is prerendered. Unknown slugs get a 404 from proxy.ts. */
export function generateStaticParams() {
  return tools.map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({ params }: PageProps<"/tools/[slug]">) {
  const { slug } = await params;
  const tool = findTool(slug);
  return tool ? createToolMetadata(tool, toolContent[slug]?.title) : {};
}

export default async function ToolPage({ params }: PageProps<"/tools/[slug]">) {
  const { slug } = await params;
  const tool = findTool(slug);
  if (!tool) notFound();

  const categoryInfo = categories[tool.category];
  const content = toolContent[slug];
  const isWorking = tool.status === "available" && hasToolWorkspace(slug) && content !== undefined;
  // Hand-picked related tools with the reason to use them; otherwise the rest of the category.
  const relatedTools = content?.related.length
    ? content.related.flatMap(({ slug: relatedSlug, reason }) => {
        const related = findTool(relatedSlug);
        return related ? [{ tool: related, reason }] : [];
      })
    : getToolsByCategory(tool.category)
        .filter((other) => other.slug !== slug)
        .map((other) => ({ tool: other, reason: undefined }));

  return (
    <>
      <PageContainer size="default" className="py-10 sm:py-14">
        <PageHeader
          breadcrumbs={
            <Breadcrumbs
              items={[
                { label: categoryInfo.name, href: getCategoryPath(tool.category) },
                { label: tool.name },
              ]}
            />
          }
          eyebrow={isWorking ? tool.name : categoryInfo.name}
          title={isWorking ? content.heading : tool.name}
          description={isWorking ? content.intro : tool.summary}
          actions={<ToolIcon slug={tool.slug} size="lg" className="hidden sm:inline-flex" />}
        />

        <div className="mt-10">
          {isWorking ? (
            <>
              <ToolWorkspace slug={slug} />
              <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                <ShieldCheck className="size-4 shrink-0 text-success" aria-hidden="true" />
                Your files are processed on this device and are never uploaded.
              </p>
            </>
          ) : (
            <ComingSoon tool={tool} />
          )}
        </div>
      </PageContainer>

      {isWorking ? (
        <>
          <JsonLd
            data={{
              "@context": "https://schema.org",
              "@type": "WebApplication",
              name: tool.name,
              url: new URL(getToolPath(tool), siteConfig.url).toString(),
              description: tool.metaDescription,
              applicationCategory:
                tool.category === "pdf" ? "BusinessApplication" : "MultimediaApplication",
              operatingSystem: "Any",
              browserRequirements: "Requires a modern web browser with JavaScript enabled.",
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            }}
          />
          <section aria-labelledby="how-to-heading" className="border-t bg-surface">
            <PageContainer size="default" className="py-12 sm:py-16">
              <h2 id="how-to-heading" className="text-2xl font-bold tracking-tight">
                How to use the {tool.name}
              </h2>
              <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {content.steps.map((step, index) => (
                  <li key={step.title} className="rounded-2xl border bg-card p-5 shadow-card">
                    <span
                      className="inline-flex size-8 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
                      aria-hidden="true"
                    >
                      {index + 1}
                    </span>
                    <h3 className="mt-4 font-semibold">{step.title}</h3>
                    <p className="mt-1.5 text-sm text-muted-foreground">{step.text}</p>
                  </li>
                ))}
              </ol>
            </PageContainer>
          </section>
          {/* A full content section separates this ad from the tool and its download buttons. */}
          <AdSlot placement="tool" className="px-4 pt-12 sm:px-6" />
          <section aria-labelledby="tool-faq-heading">
            <PageContainer size="narrow" className="py-12 sm:py-16">
              <h2 id="tool-faq-heading" className="text-2xl font-bold tracking-tight">
                {tool.name} FAQ
              </h2>
              <FaqList items={content.faq} className="mt-8" />
            </PageContainer>
          </section>
        </>
      ) : null}

      {relatedTools.length > 0 ? (
        <section aria-labelledby="related-heading" className="border-t bg-surface">
          <PageContainer size="default" className="py-12 sm:py-16">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
              <h2 id="related-heading" className="text-xl font-semibold tracking-tight">
                Related tools
              </h2>
              <Link
                href={getCategoryPath(tool.category)}
                className="rounded-sm text-sm font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                All {relatedLabel(categoryInfo.name)}
              </Link>
            </div>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {relatedTools.map(({ tool: related, reason }) => (
                <ToolCard key={related.slug} tool={related} description={reason} />
              ))}
            </ul>
          </PageContainer>
        </section>
      ) : null}
    </>
  );
}

function ComingSoon({ tool }: { tool: ToolDefinition }) {
  const categoryInfo = categories[tool.category];
  return (
    <Alert
      variant="info"
      title={`${tool.name} is coming soon`}
      action={
        <div className="flex flex-wrap gap-3">
          <Link
            href={getCategoryPath(tool.category)}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            See all {categoryInfo.name.toLowerCase()}
          </Link>
          <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            Back to home
          </Link>
        </div>
      }
    >
      We are still building this tool, so it can&apos;t process files yet. When it&apos;s ready, it
      will run entirely in your browser: your files will never be uploaded.
    </Alert>
  );
}

/** "Image Tools" → "image tools", but keep acronyms: "PDF Tools" → "PDF tools". */
function relatedLabel(categoryName: string): string {
  return categoryName
    .split(" ")
    .map((word) => (word === word.toUpperCase() ? word : word.toLowerCase()))
    .join(" ");
}
