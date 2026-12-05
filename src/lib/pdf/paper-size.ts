import { type PageSize } from "@/lib/pdf/merge-pdfs";

/** Common paper sizes in points, portrait. */
const PAPER_SIZES: readonly { name: string; width: number; height: number }[] = [
  { name: "A3", width: 841.89, height: 1190.55 },
  { name: "A4", width: 595.28, height: 841.89 },
  { name: "A5", width: 419.53, height: 595.28 },
  { name: "Letter", width: 612, height: 792 },
  { name: "Legal", width: 612, height: 1008 },
  { name: "Tabloid", width: 792, height: 1224 },
];

/** Within 2 points (under 1 mm), sizes count as the same paper. */
const TOLERANCE = 2;

/** "A4 portrait", "Letter landscape", or "120 × 80 mm" for other sizes. */
export function describePageSize({ width, height }: PageSize): string {
  const short = Math.min(width, height);
  const long = Math.max(width, height);
  const paper = PAPER_SIZES.find(
    (size) =>
      Math.abs(size.width - short) <= TOLERANCE && Math.abs(size.height - long) <= TOLERANCE,
  );
  if (paper) {
    if (width === height) return paper.name;
    return `${paper.name} ${width < height ? "portrait" : "landscape"}`;
  }
  const mm = (points: number) => Math.round((points * 25.4) / 72);
  return `${mm(width)} × ${mm(height)} mm`;
}
