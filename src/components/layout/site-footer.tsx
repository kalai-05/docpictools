import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { type ReactNode } from "react";

import { Logo } from "@/components/brand/logo";
import { PageContainer } from "@/components/layout/page-container";
import { companyLinks, legalLinks } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { categories, categoryOrder, getToolPath, getToolsByCategory } from "@/config/tools";

const linkClass =
  "inline-block rounded-sm py-2 text-muted-foreground sm:py-0 transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

export function SiteFooter() {
  return (
    <footer className="border-t bg-surface">
      <PageContainer className="py-12 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_3fr]">
          <div className="max-w-sm">
            <Link
              href="/"
              aria-label={`${siteConfig.name} home`}
              className="inline-block rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <Logo />
            </Link>
            <p className="mt-4 text-sm font-medium text-foreground">{siteConfig.tagline}</p>
            <p className="mt-2 flex items-start gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
              Files are processed on your device and never uploaded to our servers.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:grid-cols-5">
            {categoryOrder.map((category) => (
              <FooterColumn key={category} title={categories[category].name}>
                {getToolsByCategory(category).map((tool) => (
                  <li key={tool.slug}>
                    <Link href={getToolPath(tool)} className={linkClass}>
                      {tool.name}
                    </Link>
                  </li>
                ))}
              </FooterColumn>
            ))}
            <FooterColumn title="Company">
              {companyLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </FooterColumn>
            <FooterColumn title="Legal">
              {legalLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </FooterColumn>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t pt-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {siteConfig.name}. All rights reserved.</p>
          <p>Free to use. No sign-up. No watermarks.</p>
        </div>
      </PageContainer>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  const headingId = `footer-${title.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <nav aria-labelledby={headingId}>
      <h2 id={headingId} className="text-sm font-semibold text-foreground">
        {title}
      </h2>
      <ul className="mt-3 flex flex-col text-sm sm:mt-4 sm:gap-3">{children}</ul>
    </nav>
  );
}
