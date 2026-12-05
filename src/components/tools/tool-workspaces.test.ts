import { describe, expect, it } from "vitest";

import { workspaceSlugs } from "@/components/tools/tool-workspace-slugs";
import { toolWorkspaces } from "@/components/tools/tool-workspaces";
import { toolContent } from "@/config/tool-content";
import { tools } from "@/config/tools";

describe("working tools", () => {
  it("every available tool has page content and a workspace", () => {
    for (const tool of tools.filter((t) => t.status === "available")) {
      expect(toolContent[tool.slug], tool.slug).toBeDefined();
      // A component: a function, or the object next/dynamic returns.
      expect(["function", "object"], tool.slug).toContain(typeof toolWorkspaces[tool.slug]);
      expect(toolWorkspaces[tool.slug], tool.slug).toBeTruthy();
    }
  });

  it("the server-side list of workspaces matches the workspace map", () => {
    expect([...workspaceSlugs].sort()).toEqual(Object.keys(toolWorkspaces).sort());
  });

  it("tool titles and headings are unique", () => {
    const entries = Object.values(toolContent).filter((c) => c !== undefined);
    expect(new Set(entries.map((c) => c.title)).size).toBe(entries.length);
    expect(new Set(entries.map((c) => c.heading)).size).toBe(entries.length);
  });
});
