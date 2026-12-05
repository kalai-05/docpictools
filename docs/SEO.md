# SEO

This document explains how SEO works on DocPicTools and which searches each main tool page is written for. Read it before you change page titles, add a tool or change routing.

## Keyword map

**Search volumes are not measured.** We had no keyword research tool when this map was written. The terms below are the plain phrases people use for each task, taken from what the tool actually does. Before you invest in new content, check them in Google Search Console (once the site is live) or a keyword tool.

Rules for using this map:

- One page per task. Each primary keyword belongs to one page only, so our pages never compete with each other.
- Use a keyword only where it reads naturally: the title, the H1, one or two headings, and answers that are about that exact thing. Never repeat it to fill space.
- Only target a phrase if the tool really does it. For example, the passport tool doesn't remove backgrounds, so we don't target "passport photo background remover", and the FAQ says it can't.

### Image Compressor: `/tools/image-compressor`

|                                |                                                                                                                                         |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Intent                         | Do the task now: make an image file smaller, often to meet an upload limit.                                                             |
| Primary                        | compress image                                                                                                                          |
| Secondary                      | image compressor, reduce image size, compress jpg, compress png, compress webp                                                          |
| Long tail                      | compress image to 100 KB (or another size in KB), reduce photo size for an online form, compress image without losing quality           |
| Title                          | Image Compressor: Compress JPG, PNG and WebP Online                                                                                     |
| H1                             | Compress Images Online                                                                                                                  |
| Where the long tail is covered | The "Pick quality or a target size" step and the FAQs "How does the target size option work?" and "Which quality setting should I use?" |
| Related links                  | Image Resizer, Image Converter, JPG to PDF. The Passport Photo Resizer links back here for forms with a KB limit.                       |

### Image Resizer: `/tools/image-resizer`

|                                |                                                                                                               |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| Intent                         | Do the task now: change an image's width and height in pixels.                                                |
| Primary                        | resize image                                                                                                  |
| Secondary                      | image resizer, resize jpg, resize png, change image dimensions, resize image in pixels                        |
| Long tail                      | resize image without cropping, resize image for Instagram or social media, make an image bigger               |
| Title                          | Image Resizer: Resize JPG, PNG and WebP to Any Size                                                           |
| H1                             | Resize Images Online                                                                                          |
| Where the long tail is covered | The FAQs "Maintain aspect ratio", "different shape", "social media presets" and "Can I make an image bigger?" |
| Related links                  | Image Compressor, Passport Photo Resizer, Image Converter                                                     |

### JPG to PDF: `/tools/jpg-to-pdf`

|                                |                                                                                                                                                 |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Intent                         | Do the task now: turn one or more photos or scans into a PDF.                                                                                   |
| Primary                        | jpg to pdf                                                                                                                                      |
| Secondary                      | image to pdf, convert jpg to pdf, png to pdf, photos to pdf                                                                                     |
| Long tail                      | combine multiple images into one PDF, convert JPG to PDF without losing quality, JPG to PDF in A4 size                                          |
| Title                          | JPG to PDF: Convert JPG, PNG and WebP Images to PDF                                                                                             |
| H1                             | Convert Images to PDF                                                                                                                           |
| Where the long tail is covered | The "Put them in order" and "Choose the page layout" steps, and the FAQs "Will the images lose quality?" and "Which page size should I choose?" |
| Related links                  | PDF Merger, Image Compressor, PDF Splitter                                                                                                      |

### PDF Merger: `/tools/pdf-merger`

|                                |                                                                                                            |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| Intent                         | Do the task now: join several PDFs into one file.                                                          |
| Primary                        | merge pdf                                                                                                  |
| Secondary                      | combine pdf, pdf merger, join pdf files, merge pdf files into one                                          |
| Long tail                      | merge PDF without uploading, merge PDFs with different page sizes, change the order of PDFs before merging |
| Title                          | PDF Merger: Combine PDF Files into One Document                                                            |
| H1                             | Merge PDF Files                                                                                            |
| Where the long tail is covered | The "Are my PDFs uploaded?", "different page sizes" and "change the order" FAQs                            |
| Related links                  | PDF Splitter, JPG to PDF                                                                                   |

### Passport Photo Resizer: `/tools/passport-photo-resizer`

|                                |                                                                                                              |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| Intent                         | Do the task now: crop a photo to an official photo size. The searcher often also wants to know the rules.    |
| Primary                        | passport photo resizer                                                                                       |
| Secondary                      | passport size photo, resize photo to passport size, passport photo 35×45 mm, 2×2 photo                       |
| Long tail                      | make a passport photo online, visa photo size, ID photo maker                                                |
| Title                          | Passport Photo Resizer: Crop to 35×45 mm or 2×2 in                                                           |
| H1                             | Resize and Crop Passport Photos                                                                              |
| Where the long tail is covered | The "Set the size you need" step and the FAQs "Which size should I choose?" and "Will my photo be accepted?" |
| Not targeted                   | Background removal, "official" or "guaranteed accepted" photos. The tool does neither, and the FAQ says so.  |
| Related links                  | Image Compressor, Image Resizer, JPG to PDF                                                                  |

### Gaps and next steps

- **Size-specific pages** (for example "compress image to 50 KB" or "resize to 600×600") could rank on their own. Only make one if it is genuinely different, such as a preset already filled in plus guidance for that use. A copy of the main page with a different number is thin, duplicate content.
- **Country-specific passport sizes** (India, UK, US) are real searches. Each would need checked, cited rules for that country. Don't publish one without them.
- After launch, compare Search Console queries against this map, then update the titles and FAQs to match what people actually search for.

## How SEO is configured

| Area               | Where                                                                                                       | Notes                                                                                                                                                                                                                                                                               |
| ------------------ | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Site URL           | `NEXT_PUBLIC_SITE_URL` (`src/config/site.ts`)                                                               | **Required in production.** It is the base for canonicals, the sitemap, Open Graph URLs and JSON-LD. On Vercel it falls back to `VERCEL_PROJECT_PRODUCTION_URL`. `next build` warns when neither is set, and URLs then point at localhost.                                          |
| Metadata           | `src/lib/seo/metadata.ts`                                                                                   | `createPageMetadata` sets the title, description, canonical, Open Graph and Twitter tags. The tool and category helpers pass `ownImage: true`. Every other page gets the site image.                                                                                                |
| Titles and H1s     | `src/config/tool-content.ts`, `src/config/tools.ts`                                                         | `tools.test.ts` checks titles and H1s are unique, and that each title with " \| DocPicTools" is at most 65 characters.                                                                                                                                                              |
| Social images      | `opengraph-image.tsx` and `twitter-image.tsx` in `src/app`, `src/app/tools/[slug]` and `src/app/[category]` | Built at build time with `next/og` (`src/lib/seo/og-image.tsx`). Don't add explicit `images` to a page's metadata: they override these files.                                                                                                                                       |
| Sitemap and robots | `src/app/sitemap.ts`, `src/app/robots.ts`                                                                   | The sitemap lists the home page, category pages, working tools and content pages. Planned tools are `noindex` and left out. The design-system page is a 404 in production.                                                                                                          |
| 404s               | `src/proxy.ts`                                                                                              | Unknown URLs get a real 404 status, not a 200 "soft 404". **Add each new top-level page or metadata file to `STATIC_TOP_LEVEL`.** `proxy.test.ts` fails if you forget.                                                                                                              |
| Structured data    | `src/components/seo/` and the pages                                                                         | BreadcrumbList on every page except the home page. WebApplication on tools, with no ratings or reviews. WebSite + Organization on the home page. There is no FAQPage markup: Google only shows FAQ rich results for government and health sites. The FAQs stay visible on the page. |
| Internal links     | `related` in `tool-content.ts`, `guide` in `tools.ts`                                                       | Each tool page links to 2–3 related tools, with a reason. Each category page has a "Which tool do I need?" guide. Tests check every working tool is linked from another tool.                                                                                                       |
| Page weight        | `src/components/tools/tool-workspaces.tsx`                                                                  | A client component that uses `next/dynamic`, so each tool page downloads only its own tool's code. The HTML is still rendered on the server.                                                                                                                                        |
| Icons              | `src/app/icon.svg`, `apple-icon.png`, `favicon.ico`                                                         | Generated from the logo.                                                                                                                                                                                                                                                            |

## Before deploying

1. Set `NEXT_PUBLIC_SITE_URL` to the final domain (https, no trailing slash).
2. Run `npm run check` and `npm run build`.
3. After deploying, submit `/sitemap.xml` in Google Search Console. Then run a few URLs through the Rich Results Test and PageSpeed Insights (real network numbers, which we haven't measured).
