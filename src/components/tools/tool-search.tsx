"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useId,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";

import { ToolIcon } from "@/components/tools/tool-icon";
import { categories, getToolPath, tools } from "@/config/tools";
import { searchTools } from "@/lib/search/search-tools";
import { cn } from "@/lib/utils";

const categoryNames = Object.fromEntries(
  Object.values(categories).map((category) => [category.slug, category.name]),
);

interface ToolSearchProps {
  className?: string;
}

/**
 * Site search over the tool registry, with results shown as links below the field.
 *
 * Keyboard: type to filter, Enter opens the best match, Arrow Down moves into
 * the results, Arrow Up/Down moves between them and Escape closes the list.
 * The number of matches is announced through a polite live region.
 */
export function ToolSearch({ className }: ToolSearchProps) {
  const router = useRouter();
  const inputId = useId();
  const resultsId = useId();
  const statusId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const results = useMemo(() => searchTools(query, tools, categoryNames), [query]);
  const hasQuery = query.trim().length > 0;
  const showPanel = open && hasQuery;

  const statusMessage = !hasQuery
    ? ""
    : results.length === 0
      ? `No tools found for ${query.trim()}.`
      : `${results.length} ${results.length === 1 ? "tool" : "tools"} found.`;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const [best] = results;
    if (best) router.push(getToolPath(best));
  }

  function resultLinks(): HTMLAnchorElement[] {
    return Array.from(resultsRef.current?.querySelectorAll("a") ?? []);
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" && results.length > 0) {
      event.preventDefault();
      setOpen(true);
      // The panel may render this frame; focus on the next one.
      requestAnimationFrame(() => resultLinks()[0]?.focus());
    } else if (event.key === "Escape") {
      if (showPanel) {
        event.preventDefault();
        setOpen(false);
      } else if (query) {
        setQuery("");
      }
    }
  }

  function handleResultsKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    const links = resultLinks();
    const index = links.findIndex((link) => link === document.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      links[Math.min(links.length - 1, index + 1)]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (index <= 0) inputRef.current?.focus();
      else links[index - 1]?.focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      inputRef.current?.focus();
    }
  }

  function handleBlur(event: FocusEvent<HTMLFormElement>) {
    // Close only when focus leaves the whole search widget.
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }

  return (
    <form
      role="search"
      aria-label="Tools"
      onSubmit={handleSubmit}
      onBlur={handleBlur}
      className={cn("relative", className)}
    >
      <label htmlFor={inputId} className="sr-only">
        Search tools
      </label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          id={inputId}
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleInputKeyDown}
          placeholder="Search tools, e.g. compress, merge, passport"
          autoComplete="off"
          spellCheck={false}
          aria-describedby={statusId}
          aria-controls={showPanel ? resultsId : undefined}
          className="h-14 w-full rounded-xl border border-input bg-background pr-12 pl-12 text-base text-foreground shadow-card transition-[border-color,box-shadow] outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-3 focus:ring-ring/30 [&::-webkit-search-cancel-button]:appearance-none"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute top-1/2 right-3 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <p id={statusId} role="status" aria-live="polite" className="sr-only">
        {statusMessage}
      </p>

      {showPanel ? (
        <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-xl border bg-popover text-left shadow-overlay">
          {results.length > 0 ? (
            <ul
              id={resultsId}
              ref={resultsRef}
              aria-label="Search results"
              onKeyDown={handleResultsKeyDown}
              className="max-h-80 overflow-y-auto p-2"
            >
              {results.map((tool) => (
                <li key={tool.slug}>
                  <Link
                    href={getToolPath(tool)}
                    className="flex items-center gap-3 rounded-lg p-2.5 transition-colors outline-none hover:bg-muted focus-visible:bg-primary-soft focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    <ToolIcon slug={tool.slug} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">
                        {tool.name}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {categories[tool.category].name}
                      </span>
                    </span>
                    {tool.status === "planned" ? (
                      <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                        Coming soon
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-4 text-sm text-muted-foreground">
              <p>
                No tools match{" "}
                <span className="font-medium text-foreground">&ldquo;{query.trim()}&rdquo;</span>.
              </p>
              <p className="mt-1">
                Try a word like &ldquo;compress&rdquo; or &ldquo;PDF&rdquo;, or{" "}
                <Link
                  href="#categories"
                  onClick={() => setOpen(false)}
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  browse all categories
                </Link>
                .
              </p>
            </div>
          )}
        </div>
      ) : null}
    </form>
  );
}
