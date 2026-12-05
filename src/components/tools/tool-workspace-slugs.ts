/**
 * Tools that have a working workspace in tool-workspaces.tsx. Kept as a plain
 * list so server components can check it without importing the client
 * module (checked against the map by tool-workspaces.test.ts).
 */
export const workspaceSlugs: ReadonlySet<string> = new Set([
  "image-compressor",
  "image-resizer",
  "image-converter",
  "jpg-to-pdf",
  "pdf-merger",
  "pdf-splitter",
  "passport-photo-resizer",
]);

export function hasToolWorkspace(slug: string): boolean {
  return workspaceSlugs.has(slug);
}
