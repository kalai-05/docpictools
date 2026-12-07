import { Mail, Phone } from "lucide-react";
import Link from "next/link";

import { ContentPage } from "@/components/layout/content-page";
import { Alert } from "@/components/ui/alert";
import { adsConfig } from "@/config/ads";
import { siteConfig } from "@/config/site";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata({
  title: "Contact Us: Questions and Feedback",
  description: `Get in touch with the ${siteConfig.name} team with questions, feedback or ideas for new image and PDF tools.`,
  path: "/contact",
});

export default function ContactPage() {
  const email = siteConfig.contactEmail;
  const phone = siteConfig.contactPhone;

  return (
    <ContentPage
      title="Contact Us"
      description="Questions, feedback or an idea for a new tool? We'd like to hear from you."
    >
      <section>
        <h2>Get in touch</h2>
        {email || phone ? (
          <>
            <p>
              {email
                ? "The quickest way to reach us is by email. We aim to reply within a few working days."
                : "Call or message us and we'll get back to you within a few working days."}
            </p>
            <ul className="!list-none !pl-0">
              {email ? (
                <li>
                  <a href={`mailto:${email}`} className="inline-flex items-center gap-2">
                    <Mail className="size-4" aria-hidden="true" />
                    <span className="sr-only">Email: </span>
                    {email}
                  </a>
                </li>
              ) : null}
              {phone ? (
                <li>
                  <a href={phone.href} className="inline-flex items-center gap-2">
                    <Phone className="size-4" aria-hidden="true" />
                    <span className="sr-only">Phone: </span>
                    {phone.display}
                  </a>
                </li>
              ) : null}
            </ul>
          </>
        ) : (
          <Alert variant="info" title="Our contact address is on its way" className="mt-3">
            We&apos;re setting up a dedicated inbox. Please check back soon.
          </Alert>
        )}
      </section>
      <section>
        <h2>What we can help with</h2>
        <ul>
          <li>A tool that gives an error, freezes or produces an unexpected result.</li>
          <li>Ideas for new tools or improvements to existing ones.</li>
          <li>
            Questions about privacy or a request about your personal information (see our{" "}
            <Link href="/privacy">Privacy Policy</Link>).
          </li>
          <li>
            {adsConfig.enabled
              ? "Reports of an inappropriate ad, or any other problem with the website."
              : "Any other problem with the website."}
          </li>
        </ul>
        <p>
          Many common questions are answered in the FAQ on each tool&apos;s page, for example why a
          file was rejected or what the size limits are.
        </p>
      </section>
      <section>
        <h2>Please don&apos;t send files</h2>
        <p>
          Because {siteConfig.name} never sees your files, we can&apos;t look at a document on your
          behalf. If a tool isn&apos;t working, tell us which tool, the file type and size, and the
          browser and device you used. Please don&apos;t attach personal documents.
        </p>
      </section>
    </ContentPage>
  );
}
