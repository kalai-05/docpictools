import Link from "next/link";

import { ContentPage } from "@/components/layout/content-page";
import { adsConfig } from "@/config/ads";
import { siteConfig } from "@/config/site";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata({
  title: "Disclaimer: Limits of Our Free Tools",
  description: `Important information about the limits of ${siteConfig.name}'s free image and PDF tools and how results should be checked.`,
  path: "/disclaimer",
});

export default function DisclaimerPage() {
  return (
    <ContentPage
      title="Disclaimer"
      description="Important information about using our tools."
      updated="Last updated 5 December 2026"
    >
      <section>
        <h2>General information</h2>
        <p>
          {siteConfig.name} provides free tools for everyday image and PDF tasks. While we work hard
          to make them accurate and reliable, we make no guarantees about the results they produce.
        </p>
      </section>
      <section>
        <h2>Check your results</h2>
        <p>
          Always review the output before you rely on it, and keep a copy of your original file.
          Compression, resizing and conversion can change quality, dimensions or layout.
        </p>
      </section>
      <section>
        <h2>Official photos and documents</h2>
        <p>
          Passport, visa and ID photo requirements differ between countries and change over time.
          Our photo tools help you prepare a photo, but they cannot guarantee it will be accepted.
          Check the current requirements with the issuing authority before you submit.
        </p>
      </section>
      <section>
        <h2>No professional advice</h2>
        <p>Nothing on this website is legal, financial or other professional advice.</p>
      </section>
      {adsConfig.enabled ? (
        <section>
          <h2>Advertising</h2>
          <p>
            Ads on {siteConfig.name} are served by Google AdSense and are labelled
            &ldquo;Advertisement&rdquo;. We don&apos;t choose individual ads and don&apos;t endorse
            the products or services they promote. Ads have no access to the files you process.
          </p>
        </section>
      ) : null}
      <section>
        <h2>External links</h2>
        <p>
          If we link to other websites, we are not responsible for their content or privacy
          practices.
        </p>
      </section>
      <section>
        <h2>More information</h2>
        <p>
          See our <Link href="/terms">Terms of Service</Link> and{" "}
          <Link href="/privacy">Privacy Policy</Link>, or <Link href="/contact">contact us</Link>.
        </p>
      </section>
    </ContentPage>
  );
}
