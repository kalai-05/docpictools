import Link from "next/link";

import { ContentPage } from "@/components/layout/content-page";
import { adsConfig } from "@/config/ads";
import { siteConfig } from "@/config/site";
import { categories, categoryOrder, getCategoryPath, getToolsByCategory } from "@/config/tools";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata({
  title: "About Us: Private Image and PDF Tools",
  description: `${siteConfig.name} builds free image and PDF tools that run in your browser, so your files stay private on your own device.`,
  path: "/about",
});

export default function AboutPage() {
  return (
    <ContentPage
      title="About Us"
      description={`${siteConfig.name} makes everyday file tasks simple, free and private.`}
    >
      <section>
        <h2>What we do</h2>
        <p>
          {siteConfig.name} is a collection of online tools for the small jobs that come up all the
          time: making an image smaller for email, resizing a photo for a form, turning scans into a
          PDF or combining documents into one file.
        </p>
      </section>
      <section>
        <h2>Why we built it</h2>
        <p>
          Many online converters ask you to upload your files to their servers, often with sign-up
          walls, watermarks or limits. We think tasks this simple shouldn&apos;t require handing
          over personal photos or documents.
        </p>
        <p>
          Every {siteConfig.name} tool runs inside your web browser instead. Your files are
          processed on your own device and are not uploaded to our servers.{" "}
          <Link href="/privacy">Read how we handle privacy</Link>.
        </p>
      </section>
      <section>
        <h2>Our tools</h2>
        <ul>
          {categoryOrder.map((category) => (
            <li key={category}>
              <Link href={getCategoryPath(category)}>{categories[category].name}</Link>:{" "}
              {getToolsByCategory(category)
                .filter((tool) => tool.status === "available")
                .map((tool) => tool.name)
                .join(", ")}
              .
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2>How the tools work</h2>
        <p>
          Modern browsers can decode images, draw them onto a canvas and re-encode them, and
          JavaScript libraries can read and write PDF files. {siteConfig.name} uses these built-in
          abilities, so the work happens on your phone or computer. Heavy jobs run in a background
          worker, so the page stays responsive while a large file is processed.
        </p>
        <p>
          Because nothing is uploaded, the speed depends on your device rather than your internet
          connection, and very large files are limited by your device&apos;s memory. Each tool page
          explains its own limits in its FAQ.
        </p>
      </section>
      <section>
        <h2>How the site is funded</h2>
        <p>
          {siteConfig.name} is free to use, with no premium plan.{" "}
          {adsConfig.enabled
            ? "Its costs are covered by advertising from Google AdSense. Ads are clearly labelled and kept apart from the tools, so they never get in the way of your work or your files."
            : "We may show clearly labelled ads in the future to cover running costs. If we do, they will be kept apart from the tools, and our Privacy Policy will explain them first."}
        </p>
      </section>
      <section>
        <h2>What we stand for</h2>
        <ul>
          <li>
            <strong className="text-foreground">Simple:</strong> clear tools that do one job well.
          </li>
          <li>
            <strong className="text-foreground">Free:</strong> no account, no subscription and no
            watermark.
          </li>
          <li>
            <strong className="text-foreground">Fast:</strong> no upload or download queue.
          </li>
          <li>
            <strong className="text-foreground">Private:</strong> your files stay on your device.
          </li>
        </ul>
      </section>
      <section>
        <h2>Get in touch</h2>
        <p>
          Questions, ideas for new tools or found a problem? <Link href="/contact">Contact us</Link>
          .
        </p>
      </section>
    </ContentPage>
  );
}
