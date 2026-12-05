import {
  FileImage,
  FileStack,
  Images,
  Minimize2,
  Repeat,
  Scaling,
  Scissors,
  SquareUser,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

/** Icons live here rather than in the tool registry so config stays plain data. */
const toolIcons: Record<string, LucideIcon> = {
  "image-compressor": Minimize2,
  "image-resizer": Scaling,
  "image-converter": Repeat,
  "pdf-merger": FileStack,
  "pdf-splitter": Scissors,
  "jpg-to-pdf": FileImage,
  "passport-photo-resizer": SquareUser,
};

interface ToolIconProps {
  slug: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const tileSizes = {
  sm: "size-8 rounded-md [&_svg]:size-4",
  md: "size-10 rounded-lg [&_svg]:size-5",
  lg: "size-12 rounded-xl [&_svg]:size-6",
} as const;

/** A tool's icon on a soft blue tile. Decorative: the tool name carries the meaning. */
export function ToolIcon({ slug, size = "md", className }: ToolIconProps) {
  const Icon = toolIcons[slug] ?? Images;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center bg-primary-soft text-primary",
        tileSizes[size],
        className,
      )}
      aria-hidden="true"
    >
      <Icon />
    </span>
  );
}
