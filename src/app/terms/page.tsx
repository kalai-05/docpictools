import Link from "next/link";

import { ContentPage } from "@/components/layout/content-page";
import { adsConfig } from "@/config/ads";
import { siteConfig } from "@/config/site";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata({
  title: "Terms of Service",
  description: `The terms that apply when you use ${siteConfig.name}'s free online image and PDF tools.`,
  path: "/terms",
});

export default function TermsPage() {
  return (
    <ContentPage
      title="Terms of Service"
      description={`Please read these terms before using ${siteConfig.name}.`}
      updated="Last updated 5 December 2026"
    >
      <section>
        <h2>1. Acceptance of these terms</h2>
        <p>
          By using {siteConfig.name} (the &ldquo;service&rdquo;), you agree to these terms. If you
          do not agree, please do not use the service.
        </p>
      </section>
      <section>
        <h2>2. The service</h2>
        <p>
          {siteConfig.name} provides free tools for working with images and PDF documents. The tools
          run in your web browser and process files on your own device. We may add, change or remove
          tools at any time.
        </p>
      </section>
      <section>
        <h2>3. Your files and responsibilities</h2>
        <ul>
          <li>You keep all rights to the files you process. We do not receive or store them.</li>
          <li>
            You are responsible for having the right to use, modify and convert any file you
            process.
          </li>
          <li>You are responsible for keeping your own backups of original files.</li>
        </ul>
      </section>
      <section>
        <h2>4. Acceptable use</h2>
        <p>You agree not to:</p>
        <ul>
          <li>use the service for any unlawful purpose;</li>
          <li>attempt to disrupt, overload or gain unauthorised access to the service;</li>
          <li>copy, resell or redistribute the service or its design as your own.</li>
        </ul>
      </section>
      <section>
        <h2>5. Advertising and other websites</h2>
        <p>
          {adsConfig.enabled
            ? `${siteConfig.name} is free because it shows ads from Google AdSense. Ads are chosen and served by Google, not by us, and we don't endorse the products or services they promote. `
            : ""}
          Links to other websites are provided for convenience. We don&apos;t control those websites
          and are not responsible for their content, offers or privacy practices.
        </p>
      </section>
      <section>
        <h2>6. No warranty</h2>
        <p>
          The service is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;, without
          warranties of any kind. We do not guarantee that the service will be uninterrupted,
          error-free or that results will meet your requirements. See our{" "}
          <Link href="/disclaimer">Disclaimer</Link>.
        </p>
      </section>
      <section>
        <h2>7. Limitation of liability</h2>
        <p>
          To the fullest extent permitted by law, {siteConfig.name} is not liable for any loss or
          damage arising from your use of the service, including loss of data or files.
        </p>
      </section>
      <section>
        <h2>8. Privacy</h2>
        <p>
          How we handle information is described in our <Link href="/privacy">Privacy Policy</Link>.
        </p>
      </section>
      <section>
        <h2>9. Changes to these terms</h2>
        <p>
          We may update these terms from time to time. The date at the top of this page shows when
          they last changed. Continuing to use the service means you accept the updated terms.
        </p>
      </section>
      <section>
        <h2>10. Contact</h2>
        <p>
          Questions about these terms? <Link href="/contact">Contact us</Link>.
        </p>
      </section>
    </ContentPage>
  );
}
