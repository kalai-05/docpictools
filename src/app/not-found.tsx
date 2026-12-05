import Link from "next/link";

import { PageContainer } from "@/components/layout/page-container";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <PageContainer size="narrow" className="flex flex-col items-start gap-4 py-24">
      <p className="text-sm font-semibold text-primary">404</p>
      <h1 className="text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="text-muted-foreground">
        The page you are looking for doesn&apos;t exist or has moved.
      </p>
      <Link href="/" className={buttonVariants()}>
        Back to all tools
      </Link>
    </PageContainer>
  );
}
