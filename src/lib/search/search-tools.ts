import { type ToolDefinition } from "@/types/tool";

/** Lowercases, strips accents and collapses punctuation to single spaces. */
export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

interface ScoredTool {
  tool: ToolDefinition;
  score: number;
}

/**
 * Ranks tools against a free-text query. Every word in the query must appear
 * in the tool's name, summary, category name or search terms. Name matches
 * rank above search-term matches, which rank above summary matches; ties keep
 * registry order. An empty query returns no results.
 */
export function searchTools(
  query: string,
  toolList: readonly ToolDefinition[],
  categoryNames: Readonly<Record<string, string>> = {},
): ToolDefinition[] {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return [];
  const words = normalizedQuery.split(" ");

  const scored: ScoredTool[] = [];

  toolList.forEach((tool) => {
    const name = normalizeSearchText(tool.name);
    const terms = normalizeSearchText(tool.searchTerms.join(" "));
    const summary = normalizeSearchText(tool.summary);
    const category = normalizeSearchText(categoryNames[tool.category] ?? tool.category);

    let score = 0;
    for (const word of words) {
      if (name.split(" ").some((part) => part.startsWith(word))) score += 10;
      else if (name.includes(word)) score += 6;
      else if (terms.includes(word)) score += 4;
      else if (category.includes(word)) score += 2;
      else if (summary.includes(word)) score += 1;
      else return; // Every word must match somewhere.
    }

    if (name === normalizedQuery) score += 20;
    else if (name.startsWith(normalizedQuery)) score += 8;

    scored.push({ tool, score });
  });

  return scored.sort((a, b) => b.score - a.score).map(({ tool }) => tool);
}
