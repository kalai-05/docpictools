"use client";

import dynamic from "next/dynamic";
import { type ComponentType } from "react";

/**
 * The interactive workspace for each working tool, keyed by slug. A tool with
 * status "available" must have an entry here (checked by tool-workspaces.test.ts).
 *
 * Each workspace is its own chunk, so a tool page only downloads the code for
 * its own tool. They are still rendered on the server, so the page's HTML is
 * complete without waiting for JavaScript.
 */
export const toolWorkspaces: Partial<Record<string, ComponentType>> = {
  "image-compressor": dynamic(() =>
    import("@/components/tools/image-compressor/image-compressor").then((m) => m.ImageCompressor),
  ),
  "image-resizer": dynamic(() =>
    import("@/components/tools/image-resizer/image-resizer").then((m) => m.ImageResizer),
  ),
  "image-converter": dynamic(() =>
    import("@/components/tools/image-converter/image-converter").then((m) => m.ImageConverter),
  ),
  "jpg-to-pdf": dynamic(() =>
    import("@/components/tools/jpg-to-pdf/jpg-to-pdf").then((m) => m.JpgToPdf),
  ),
  "pdf-merger": dynamic(() =>
    import("@/components/tools/pdf-merger/pdf-merger").then((m) => m.PdfMerger),
  ),
  "pdf-splitter": dynamic(() =>
    import("@/components/tools/pdf-splitter/pdf-splitter").then((m) => m.PdfSplitter),
  ),
  "passport-photo-resizer": dynamic(() =>
    import("@/components/tools/passport-photo/passport-photo").then((m) => m.PassportPhoto),
  ),
};

/** Renders the workspace for one tool. A client component, so only that tool's chunk is loaded. */
export function ToolWorkspace({ slug }: { slug: string }) {
  const Workspace = toolWorkspaces[slug];
  return Workspace ? <Workspace /> : null;
}
