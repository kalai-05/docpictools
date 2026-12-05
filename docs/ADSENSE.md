# AdSense readiness report

Checked on 5 December 2026 against a local production build. **Approval is decided by Google and can't be predicted or guaranteed.** This report covers what we can check and control in the code, and lists what's still needed.

## Summary

The site's code is ready for review. **Four things must be done outside the code before you apply.** They are marked "Blocking" below.

| Area                | Result                                                                                                                         |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Required pages      | ✅ Privacy Policy, About Us, Contact Us, Terms of Service and Disclaimer exist and are linked from every page's footer         |
| Navigation          | ✅ Header, mobile menu, breadcrumbs, footer, category guides and related tools. No dead ends                                   |
| Original content    | ✅ 7 working tools, each with 560–881 words of original help (steps, 6+ FAQs). Unfinished tools are `noindex` and carry no ads |
| Tool functionality  | ✅ All 7 tools pass their browser tests (362 checks). The Image Compressor was also tested end to end with ads switched on     |
| Mobile              | ✅ No horizontal scrolling on any page at 390 px. Footer links now have larger tap areas on phones                             |
| Page speed          | ✅ Lab only: LCP about 0.8 s, CLS 0, TBT ≤ 10 ms on a throttled mobile profile (local server)                                  |
| Broken links        | ✅ The crawl found no broken internal links. Unknown URLs return a real 404                                                    |
| Accessibility       | ✅ axe-core (WCAG 2.1 AA + best practices): 0 violations on all 16 pages, desktop and mobile                                   |
| Privacy disclosures | ✅ Google's required advertising disclosures appear automatically once ads are configured                                      |
| Ad placement        | ✅ Ready, and off until a publisher ID is set                                                                                  |
| Contact method      | ❌ **Blocking:** no contact email is set                                                                                       |
| Domain              | ❌ **Blocking:** not deployed to its own domain yet                                                                            |
| Consent (EEA/UK/CH) | ❌ **Blocking:** a Google-certified consent message must be turned on                                                          |
| Auto ads            | ⚠️ **Blocking if left on:** turn off Auto ads, or limit them (see below)                                                       |

## Blocking issues

1. **Set a contact email.** Without `NEXT_PUBLIC_CONTACT_EMAIL`, the contact page says "Our contact address is on its way", and reviewers look for a working way to reach the site owner. A production build with ads configured but no email prints a warning.
2. **Deploy to a domain you own and set `NEXT_PUBLIC_SITE_URL` to it.** You add a site to AdSense by its domain. Shared hosting subdomains (for example `*.vercel.app`) generally can't be added as your own site. Canonical URLs, the sitemap and `ads.txt` must all use the final domain.
3. **Turn on a consent message for Europe.** Google requires a Google-certified consent management platform (CMP) for users in the EEA, the UK and Switzerland. The simplest option is AdSense → Privacy & messaging → European regulations message. It works with the AdSense script without code changes. The Privacy Policy says users there are asked for consent, so this must be on before ads go live.
4. **Control Auto ads.** Auto ads let Google place ads anywhere on a page that loads the AdSense script, which could include spots near a tool's buttons. Our code only loads the script on working tool pages, and puts a manual unit away from the tool. Choose one of these:
   - Turn Auto ads off for the site (recommended), or
   - Turn off in-page placements, and turn off anchor and vignette formats, which can cover the tool on phones.

## Recommended (not blocking)

- **Say who runs the site.** The About page explains what the site does and how it's funded, but not who is behind it. Add your name or organisation and your country. Readers and reviewers trust a named owner more.
- **Terms of Service: governing law.** The terms don't name a country or jurisdiction, because that depends on where you are. Add it, and consider having the legal pages reviewed by someone qualified where you live.
- **Content and age.** Google publishes no minimum word count or site age, but new sites with little content or traffic are often asked to improve before approval. Some countries have extra requirements: check AdSense Help for yours. More useful pages, such as guides on common form-photo requirements with cited sources, would strengthen the site. Thin keyword pages would weaken it.
- **Measure real-world speed after launch** with PageSpeed Insights. AdSense adds its own scripts, which will raise blocking time. The ad slot reserves its height so it can't cause layout shift.

## How ads are implemented

Ads are off unless a valid publisher ID is set. There is no example or placeholder ID anywhere in the code.

| Variable                        | Value                                                                                                                                 |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_ADSENSE_CLIENT`    | Your publisher ID: `ca-pub-` plus 16 digits (AdSense → Account → Account information). Anything else is ignored, and the build warns. |
| `NEXT_PUBLIC_ADSENSE_SLOT_TOOL` | The ID of a responsive display ad unit you create in AdSense → Ads → By ad unit.                                                      |

When the publisher ID is valid:

- **Verification meta tag:** `<meta name="google-adsense-account">` appears on every page, so AdSense can verify the site.
- **`/ads.txt`:** serves Google's line for your publisher ID. Until then it returns 404.
- **AdSense script:** loads only on working tool pages, through `<AdSlot>`. Home, category, legal and error pages load no ad code.
- **Privacy, Terms, Disclaimer, About and Contact:** gain their advertising sections. While ads are off they say, truthfully, that there are no advertising cookies.

Components (`src/components/ads/`):

- **`AdSlot`:** one responsive unit, labelled "Advertisement".
  - It renders nothing without both IDs, so there are never fake or empty ads.
  - It reserves 250 px of height, so it causes no layout shift.
  - It hides itself, label included, when Google has no ad to fill it.
  - It requests one ad per mount, which is safe with client-side navigation.
  - In development it sets `data-adtest="on"`.
  - To add a placement, add it to `AdPlacement` in `src/config/ads.ts`, together with its slot variable.
- **`AdSenseScript`:** the library tag, loaded once per page.

**Placement rules.** These are checked by the browser test in the next section.

- **One unit per tool page**, between "How to use" and the FAQ. The tool's whole workspace and its how-to section separate it from the download buttons: about 600 px on desktop and 1,100 px on mobile.
- **Never** inside a tool, next to action or download buttons, among navigation cards (which is why category pages have no ads), on legal pages or on error pages.
- **No** pop-ups, sticky ads, or wording that asks people to click ads.

## What was tested

| Check                                        | Result                                                                                                                                                   |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit tests                                   | 167 passed, including ID validation, rejecting placeholder IDs, and `ads.txt` being in the 404 allow list                                                |
| Build with ads off                           | No ad code on any page; `ads.txt` returns 404; Privacy says "no advertising cookies"                                                                     |
| Build with a test ID (never saved to a file) | Ad code only on tool pages; meta tag on all pages; `ads.txt` correct                                                                                     |
| Browser test, ads on (21 checks)             | Library loads once; one ad request per slot; unit labelled; tool still processes and downloads; CLS 0; unfilled slots hide; client-side navigation works |
| Network during that test                     | Google requests were intercepted and answered with a stub, so no request with the test ID reached Google                                                 |

**Not tested:** real ads (they need an approved account), Google's review itself, real-network speed, and browsers other than Chrome.
