/** "1 page", "3 pages". For regular plurals only. */
export function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}
