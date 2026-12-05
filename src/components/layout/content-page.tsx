import { type ReactNode } from "react";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageContainer, PageHeader } from "@/components/layout/page-container";

interface ContentPageProps {
  title: string;
  description?: string;
  /** Shown under the header, e.g. "Last updated 5 December 2026". */
  updated?: string;
  children: ReactNode;
}

/**
 * Layout for text pages (about, legal). Children are styled as readable prose:
 * use <section>, <h2>, <p>, <ul> and <a> without extra classes.
 */
export function ContentPage({ title, description, updated, children }: ContentPageProps) {
  return (
    <article>
      <PageContainer size="narrow" className="py-10 sm:py-14">
        <PageHeader
          breadcrumbs={<Breadcrumbs items={[{ label: title }]} />}
          title={title}
          description={description}
        />
        {updated ? <p className="mt-4 text-sm text-muted-foreground">{updated}</p> : null}
        <div className="mt-10 space-y-8 leading-relaxed text-muted-foreground [&_a]:font-medium [&_a]:text-primary [&_a]:underline-offset-4 hover:[&_a]:underline [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground [&_li]:mt-1.5 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
          {children}
        </div>
      </PageContainer>
    </article>
  );
}
