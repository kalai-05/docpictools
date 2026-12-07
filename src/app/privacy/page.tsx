import Link from "next/link";

import { ContentPage } from "@/components/layout/content-page";
import { adsConfig } from "@/config/ads";
import { siteConfig } from "@/config/site";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata({
  title: "Privacy Policy",
  description: adsConfig.enabled
    ? `How ${siteConfig.name} handles your data: files are processed in your browser and never uploaded. Explains the cookies used by Google ads.`
    : `How ${siteConfig.name} handles your files: all image and PDF processing happens locally in your browser, and nothing is uploaded or stored.`,
  path: "/privacy",
});

/*
 * The advertising sections only appear when AdSense is configured (see
 * src/config/ads.ts), so this policy always describes what the site really does.
 */
export default function PrivacyPage() {
  const ads = adsConfig.enabled;

  return (
    <ContentPage
      title="Privacy Policy"
      description={`${siteConfig.name} is built so that your files never leave your device.`}
      updated="Last updated 5 December 2026"
    >
      <section>
        <h2>Summary</h2>
        <ul>
          <li>Your images and PDFs are processed in your browser and are never uploaded.</li>
          <li>There are no accounts, so we don&apos;t ask for your name or email address.</li>
          {ads ? (
            <li>
              We show ads from Google AdSense. Google and its partners may use cookies to show ads,
              as explained below. They never get access to your files.
            </li>
          ) : (
            <li>We don&apos;t use advertising or analytics cookies.</li>
          )}
        </ul>
      </section>
      <section>
        <h2>Your files stay on your device</h2>
        <p>
          Every {siteConfig.name} tool runs entirely in your web browser. When you choose an image
          or PDF, it is read into your device&apos;s memory, processed there, and offered back to
          you as a download. Files are not uploaded to our servers or sent to anyone else,
          {ads ? " including advertisers," : ""} and we can&apos;t see their contents, names or
          metadata.
        </p>
        <p>
          We do not keep copies of your documents. Temporary previews are released from memory when
          you leave the tool, pick another file or close the tab.
        </p>
      </section>
      <section>
        <h2>Information collected when you visit</h2>
        <p>
          Like any website, the servers that deliver our pages process basic technical information,
          such as your IP address, browser type and the page you asked for, in order to send the
          pages to you and protect the service against abuse. Our hosting provider may keep this in
          short-term server logs. It never includes your files.
        </p>
        <p>
          If you contact us by email or phone, we receive your email address or phone number and
          whatever you send us, and use them only to reply to you.
        </p>
      </section>
      <section>
        <h2>Cookies</h2>
        <p>
          {siteConfig.name}&apos;s own tools don&apos;t set cookies or store anything in your
          browser&apos;s storage.
          {ads
            ? " The advertising cookies described below are set by Google and its partners."
            : " We don't use advertising or analytics cookies."}
        </p>
      </section>
      {ads ? (
        <section>
          <h2>Advertising</h2>
          <p>
            We use Google AdSense to show ads, which keeps {siteConfig.name} free. Ads appear in
            clearly labelled spaces on tool pages, separate from the tools themselves.
          </p>
          <ul>
            <li>
              Third-party vendors, including Google, use cookies to serve ads based on your previous
              visits to this website or other websites.
            </li>
            <li>
              Google&apos;s use of advertising cookies enables it and its partners to serve ads to
              you based on your visits to this site and/or other sites on the internet.
            </li>
            <li>
              You can opt out of personalised advertising in{" "}
              <a href="https://adssettings.google.com" rel="noopener noreferrer">
                Google&apos;s Ads Settings
              </a>
              . You can also opt out of some third-party vendors&apos; use of cookies for
              personalised advertising at{" "}
              <a href="https://optout.aboutads.info" rel="noopener noreferrer">
                aboutads.info
              </a>{" "}
              or, in Europe,{" "}
              <a href="https://www.youronlinechoices.eu" rel="noopener noreferrer">
                youronlinechoices.eu
              </a>
              .
            </li>
            <li>If you opt out, you may still see ads, but they won&apos;t be personalised.</li>
            <li>
              Where the law requires it, for example in the European Economic Area, the United
              Kingdom and Switzerland, you are asked for consent before cookies are used for
              personalised ads, and you can change your choice later.
            </li>
          </ul>
          <p>
            Learn more about{" "}
            <a
              href="https://policies.google.com/technologies/partner-sites"
              rel="noopener noreferrer"
            >
              how Google uses information from sites that use its services
            </a>{" "}
            and{" "}
            <a href="https://policies.google.com/technologies/ads" rel="noopener noreferrer">
              how Google uses cookies in advertising
            </a>
            .
          </p>
        </section>
      ) : null}
      <section>
        <h2>Children</h2>
        <p>
          {siteConfig.name} is a general-audience service and is not directed at children under 13.
          We don&apos;t knowingly collect personal information from children.
        </p>
      </section>
      <section>
        <h2>Your choices and rights</h2>
        <p>
          You can block or delete cookies in your browser settings at any time. Depending on where
          you live, you may have the right to ask what personal information we hold about you and to
          have it corrected or deleted. Because we don&apos;t have accounts or receive your files,
          we usually hold nothing beyond any email you send us. To make a request,{" "}
          <Link href="/contact">contact us</Link>.
        </p>
      </section>
      <section>
        <h2>Changes to this policy</h2>
        <p>
          If we change how we handle information, for example by adding analytics or another
          advertising partner, we will update this page first and change the date at the top.
        </p>
      </section>
      <section>
        <h2>Contact</h2>
        <p>
          Questions about privacy? <Link href="/contact">Contact us</Link>.
        </p>
      </section>
    </ContentPage>
  );
}
