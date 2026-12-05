import {
  ArrowRight,
  Download,
  EyeOff,
  HardDrive,
  ServerOff,
  ShieldCheck,
  SlidersHorizontal,
  Upload,
  UserX,
} from "lucide-react";
import Link from "next/link";

import { FaqList } from "@/components/content/faq";
import { PageContainer } from "@/components/layout/page-container";
import { JsonLd } from "@/components/seo/json-ld";
import { CategoryCard } from "@/components/tools/category-card";
import { ToolCard } from "@/components/tools/tool-card";
import { ToolSearch } from "@/components/tools/tool-search";
import { homeFaq } from "@/config/home";
import { siteConfig } from "@/config/site";
import { categories, categoryOrder, getPopularTools } from "@/config/tools";
import { createPageMetadata } from "@/lib/seo/metadata";

const HERO_TITLE = "Free Online Image & PDF Tools";
const HERO_SUBTITLE = "Simple, fast and private tools to manage your images and PDF documents.";

export const metadata = createPageMetadata({
  title: `${HERO_TITLE} | ${siteConfig.name}`,
  absoluteTitle: true,
  description: `${HERO_SUBTITLE} Files are processed in your browser and never uploaded to a server.`,
  path: "/",
});

const steps = [
  {
    icon: Upload,
    title: "Upload your file",
    text: "Choose a file or drag it into the tool. It opens in your browser and is not sent anywhere.",
  },
  {
    icon: SlidersHorizontal,
    title: "Choose your settings",
    text: "Pick the size, quality, format or page order you need. You can adjust before you start.",
  },
  {
    icon: Download,
    title: "Download your result",
    text: "Your new file is created on your device in seconds and saved straight to your downloads.",
  },
] as const;

const privacyPoints = [
  {
    icon: HardDrive,
    title: "Processed on your device",
    text: "Your browser does the work, using your device's memory.",
  },
  {
    icon: ServerOff,
    title: "Not uploaded to our servers",
    text: "Files are never sent over the internet for processing.",
  },
  {
    icon: EyeOff,
    title: "Nothing is stored",
    text: "Files are cleared from memory when you close the tab.",
  },
  {
    icon: UserX,
    title: "No account needed",
    text: "No sign-up, no email address, no tracking of your files.",
  },
] as const;

export default function HomePage() {
  const popularTools = getPopularTools();

  return (
    <>
      {/* WebSite helps search engines show the site name; Organization, the logo. */}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebSite",
              "@id": new URL("/#website", siteConfig.url).toString(),
              name: siteConfig.name,
              url: siteConfig.url.toString(),
              description: siteConfig.description,
              inLanguage: "en",
              publisher: { "@id": new URL("/#organization", siteConfig.url).toString() },
            },
            {
              "@type": "Organization",
              "@id": new URL("/#organization", siteConfig.url).toString(),
              name: siteConfig.name,
              url: siteConfig.url.toString(),
              logo: new URL("/apple-icon.png", siteConfig.url).toString(),
            },
          ],
        }}
      />

      {/* Hero */}
      <section aria-labelledby="hero-heading" className="border-b bg-surface">
        <PageContainer className="py-16 text-center sm:py-24">
          <p className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-sm font-medium text-muted-foreground">
            <ShieldCheck className="size-4 text-success" aria-hidden="true" />
            {siteConfig.tagline}
          </p>
          <h1
            id="hero-heading"
            className="mx-auto mt-6 max-w-3xl text-4xl font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl"
          >
            {HERO_TITLE}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground text-pretty sm:text-xl">
            {HERO_SUBTITLE}
          </p>
          <ToolSearch className="mx-auto mt-10 max-w-2xl" />
          <p className="mt-4 text-sm text-muted-foreground">
            No sign-up. No watermarks. Your files stay on your device.
          </p>
        </PageContainer>
      </section>

      {/* Popular tools */}
      <section aria-labelledby="popular-heading" id="popular-tools" className="scroll-mt-24">
        <PageContainer className="py-16 sm:py-20">
          <SectionHeading
            id="popular-heading"
            title="Popular tools"
            description="The tools people reach for most often."
          />
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {popularTools.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} />
            ))}
          </ul>
        </PageContainer>
      </section>

      {/* Categories */}
      <section
        aria-labelledby="categories-heading"
        id="categories"
        className="scroll-mt-24 border-y bg-surface"
      >
        <PageContainer className="py-16 sm:py-20">
          <SectionHeading
            id="categories-heading"
            title="Browse by category"
            description="Everything you need to prepare images, photos and PDF documents for email, the web, printing or official applications."
          />
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {categoryOrder.map((category) => (
              <CategoryCard key={category} category={categories[category]} />
            ))}
          </div>
        </PageContainer>
      </section>

      {/* How it works */}
      <section aria-labelledby="how-heading">
        <PageContainer className="py-16 sm:py-20">
          <SectionHeading
            id="how-heading"
            title="How it works"
            description="Every tool follows the same three steps."
          />
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {steps.map(({ icon: Icon, title, text }, index) => (
              <li key={title} className="relative rounded-2xl border bg-card p-6 shadow-card">
                <div className="flex items-center gap-3">
                  <span
                    className="inline-flex size-10 items-center justify-center rounded-lg bg-primary-soft text-primary"
                    aria-hidden="true"
                  >
                    <Icon className="size-5" />
                  </span>
                  <span className="text-sm font-semibold text-primary">Step {index + 1}</span>
                </div>
                <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
        </PageContainer>
      </section>

      {/* Privacy */}
      <section aria-labelledby="privacy-heading" className="border-y bg-surface">
        <PageContainer className="grid gap-10 py-16 sm:py-20 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div>
            <p className="text-sm font-semibold text-primary">Privacy first</p>
            <h2
              id="privacy-heading"
              className="mt-2 text-3xl font-bold tracking-tight text-balance sm:text-4xl"
            >
              Your files never leave your device
            </h2>
            <p className="mt-5 text-lg text-muted-foreground">
              Most online converters upload your documents to a remote server. {siteConfig.name}{" "}
              works differently: each tool runs inside your web browser, so your images and PDFs are
              processed locally and are not uploaded to our servers.
            </p>
            <p className="mt-4 text-muted-foreground">
              That makes it a safer choice for personal photos, ID documents, contracts and anything
              else you would rather keep to yourself.
            </p>
            <Link
              href="/privacy"
              className="mt-6 inline-flex items-center gap-1.5 rounded-sm font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              Read our privacy policy
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {privacyPoints.map(({ icon: Icon, title, text }) => (
              <li key={title} className="rounded-2xl border bg-card p-5 shadow-card">
                <Icon className="size-5 text-success" aria-hidden="true" />
                <h3 className="mt-3 font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
        </PageContainer>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq-heading">
        <PageContainer size="narrow" className="py-16 sm:py-20">
          <SectionHeading
            id="faq-heading"
            title="Frequently asked questions"
            description="Quick answers about how DocPicTools works."
            align="center"
          />
          <FaqList items={homeFaq} className="mt-10" />
        </PageContainer>
      </section>
    </>
  );
}

function SectionHeading({
  id,
  title,
  description,
  align = "left",
}: {
  id: string;
  title: string;
  description: string;
  align?: "left" | "center";
}) {
  return (
    <div className={align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <h2 id={id} className="text-2xl font-bold tracking-tight sm:text-3xl">
        {title}
      </h2>
      <p className="mt-3 text-muted-foreground">{description}</p>
    </div>
  );
}
