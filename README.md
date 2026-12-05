# DocPicTools

Free online image and PDF utilities. **All processing happens locally in the browser**, so user files are never uploaded or stored.

## Tech stack

| Concern        | Choice                                               |
| -------------- | ---------------------------------------------------- |
| Framework      | Next.js 16 (App Router, Turbopack, Cache Components) |
| Language       | TypeScript (strict, `noUncheckedIndexedAccess`)      |
| Styling        | Tailwind CSS v4 + shadcn/ui (Base UI primitives)     |
| Icons          | lucide-react                                         |
| Image          | Canvas/OffscreenCanvas in a Web Worker (no library)  |
| PDF            | pdf-lib                                              |
| Forms / inputs | React Hook Form + Zod                                |

## Getting started

```bash
cp .env.example .env.local   # set NEXT_PUBLIC_SITE_URL
npm install
npm run dev                  # http://localhost:3000
```

### Scripts

| Script              | Purpose                                                                             |
| ------------------- | ----------------------------------------------------------------------------------- |
| `npm run dev`       | Development server                                                                  |
| `npm run build`     | Production build                                                                    |
| `npm run start`     | Serve the production build                                                          |
| `npm run lint`      | ESLint (zero warnings allowed)                                                      |
| `npm run typecheck` | Generate route types, then `tsc --noEmit`                                           |
| `npm run test`      | Unit tests (Vitest): compress/resize/PDF logic, validation, search, registry, proxy |
| `npm run check`     | Lint, typecheck, test and build together                                            |

## Project structure

```
src/
├── app/                    # Routes only: pages, layouts, metadata files
│   ├── layout.tsx          # Root layout, global metadata, header/footer
│   ├── page.tsx            # Home: hero + search, popular tools, categories, how it works, privacy, FAQ
│   ├── [category]/         # Category pages: /image, /pdf, /photo
│   ├── tools/[slug]/       # Tool pages: /tools/<slug> (workspace, how-to, FAQ)
│   ├── about/ contact/ terms/ disclaimer/
│   ├── privacy/page.tsx
│   ├── design-system/      # Component gallery, development only (404 in production)
│   ├── not-found.tsx
│   ├── robots.ts
│   └── sitemap.ts          # Indexable pages only (planned tools are noindex and left out)
├── components/
│   ├── brand/              # Logo mark and word mark
│   ├── ui/                 # Primitives: button, card, alert, toast (useNotify)
│   ├── layout/             # Header, mobile nav, footer, PageContainer/PageHeader, Breadcrumbs
│   ├── tools/              # Tool cards, search, FileDropzone, ProcessingProgress, DownloadResult,
│   │                       # tool-workspaces.tsx (slug → workspace), image-compressor/,
│   │                       # image-resizer/, jpg-to-pdf/, pdf-merger/, pdf-splitter/,
│   │                       # passport-photo/ (crop stage, size form, live preview),
│   │                       # image-converter/ (format checks, batch list, settings), sortable/
│   │                       # and image-shared/ (preview, format helpers)
│   ├── content/            # FAQ list (details/summary + FAQPage structured data)
│   ├── seo/                # JSON-LD helper
│   └── design-system/      # Dev-only showcase used by /design-system
├── config/
│   ├── site.ts             # Name, tagline, description, canonical URL
│   ├── navigation.ts       # Main nav items shared by desktop and mobile
│   ├── tools.ts            # Tool + category registry, popular tools (single source of truth)
│   ├── home.ts             # Home page FAQ copy
│   └── tool-content.ts     # Title, H1, intro, steps and FAQ for each working tool
├── hooks/
│   └── use-object-urls.ts  # Tracks and revokes object URLs
├── test/                   # Byte-level image fixtures for unit tests
├── lib/
│   ├── files/              # Validation (Zod), download helpers, ZIP writer
│   ├── image/              # Browser-only image processing: compress and resize cores, Web Workers,
│   │                       # canvas encoders, image header reader, shared worker runner and errors
│   ├── pdf/                # pdf-lib tools in Web Workers: images → PDF (page layout, EXIF
│   │                       # orientation matrix), merging, and splitting (page ranges, ZIP)
│   ├── search/             # Tool search ranking (pure, unit tested)
│   └── seo/                # Metadata builders
├── types/                  # Tool, category and content types
└── proxy.ts                # Real 404 status for unknown tool URLs (e.g. /tools/old-slug)
```

## Architecture decisions

- **Static first.** Every page is prerendered. Tool pages will be a server component that holds metadata and SEO content, wrapping a small client component that does the processing. This keeps JavaScript bundles small and Core Web Vitals good.
- **Tool registry.** `src/config/tools.ts` drives navigation, the home page, per-tool metadata and the sitemap. A tool stays `planned` (shown as "Coming soon", not linked, and left out of the sitemap) until its page fully works. This means no dead links or placeholder pages.
- **Logic separate from UI.** Processing code (compression, PDF operations) lives in `src/lib/` as plain, framework-free functions. Components only handle state and rendering.
- **Privacy guarantees.** Files are read with the File API, processed in memory, and returned with `downloadBlob`, which revokes its URL immediately. Previews use `useObjectUrls`, which revokes every URL on unmount. There are no API routes that accept files.
- **Heavy libraries stay out of the page bundle.** `pdf-lib` is only imported by the PDF Web Worker, or with `await import(...)` in the main-thread fallback, so it never lands in the initial bundle.
- **SEO.** Set `NEXT_PUBLIC_SITE_URL` in production. Unknown URLs return a real 404 through `src/proxy.ts`, so add each new top-level page to `STATIC_TOP_LEVEL`. See [docs/SEO.md](docs/SEO.md) for the full setup and the keyword map.
- **Ads are off by default.** Google AdSense only loads when `NEXT_PUBLIC_ADSENSE_CLIENT` holds a real publisher ID, and only on working tool pages, away from the tools. The legal pages add their advertising disclosures automatically. See [docs/ADSENSE.md](docs/ADSENSE.md) for the setup and the readiness report.

## Adding a tool

1. Add or update the entry in `src/config/tools.ts` (unique `summary` and `metaDescription`).
2. Put the processing logic in `src/lib/<category>/`.
3. Add the tool's client component under `src/components/tools/<tool>/`, and register it in `tool-workspaces.tsx` and `tool-workspace-slugs.ts`.
4. Add original page content to `src/config/tool-content.ts`: title, H1, steps, at least six FAQs and two or more `related` tools. Link to the new tool from a related tool or a category `guide`.
5. Validate inputs with `validateFile` / `createFileSchema` and handle every error with a visible message.
6. Set `status: "available"`, then run `npm run check`.

## Monetization (later)

Google AdSense will be added in clearly separated slots that never sit next to action buttons or the upload area, and the privacy page will be updated before ads go live.
