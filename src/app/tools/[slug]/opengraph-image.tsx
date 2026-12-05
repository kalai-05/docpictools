import { tools } from "@/config/tools";
import { renderToolImage, toolImageMetadata } from "@/lib/seo/route-images";

export function generateStaticParams() {
  return tools.map((tool) => ({ slug: tool.slug }));
}

export async function generateImageMetadata({ params }: { params: Promise<{ slug: string }> }) {
  return toolImageMetadata((await params).slug);
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  return renderToolImage((await params).slug);
}
