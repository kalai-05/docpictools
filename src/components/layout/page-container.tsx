import { type ComponentProps, type ReactNode } from "react";

import { cn } from "@/lib/utils";

const containerSizes = {
  /** Long-form reading: privacy, help articles. */
  narrow: "max-w-3xl",
  /** A single tool workspace. */
  default: "max-w-5xl",
  /** Directory pages, header and footer. */
  wide: "max-w-7xl",
} as const;

export type ContainerSize = keyof typeof containerSizes;

interface PageContainerProps extends ComponentProps<"div"> {
  size?: ContainerSize;
}

/** Centres content with the site's standard horizontal padding and max width. */
export function PageContainer({ size = "wide", className, ...props }: PageContainerProps) {
  return (
    <div
      className={cn("mx-auto w-full px-4 sm:px-6 lg:px-8", containerSizes[size], className)}
      {...props}
    />
  );
}

interface PageSectionProps extends ComponentProps<"section"> {
  size?: ContainerSize;
  /** "surface" gives the section the light grey band background. */
  tone?: "default" | "surface";
}

/** A full-width band with vertically consistent spacing and a centred container. */
export function PageSection({
  size = "wide",
  tone = "default",
  className,
  children,
  ...props
}: PageSectionProps) {
  return (
    <section
      className={cn("py-12 sm:py-16", tone === "surface" && "border-y bg-surface", className)}
      {...props}
    >
      <PageContainer size={size}>{children}</PageContainer>
    </section>
  );
}

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** Small label above the title, e.g. a category. */
  eyebrow?: ReactNode;
  /** Rendered above the eyebrow, typically <Breadcrumbs />. */
  breadcrumbs?: ReactNode;
  /** Buttons or badges aligned to the right on wide screens. */
  actions?: ReactNode;
  className?: string;
}

/** The page's single <h1> with optional supporting text. */
export function PageHeader({
  title,
  description,
  eyebrow,
  breadcrumbs,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {breadcrumbs}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          {eyebrow ? <p className="mb-2 text-sm font-semibold text-primary">{eyebrow}</p> : null}
          <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">{title}</h1>
          {description ? (
            <p className="mt-3 text-base text-muted-foreground text-pretty sm:text-lg">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? <div className="flex shrink-0 gap-2">{actions}</div> : null}
      </div>
    </div>
  );
}
