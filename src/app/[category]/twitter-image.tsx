import { categoryOrder } from "@/config/tools";
import { categoryImageMetadata, renderCategoryImage } from "@/lib/seo/route-images";

export function generateStaticParams() {
  return categoryOrder.map((category) => ({ category }));
}

export async function generateImageMetadata({ params }: { params: Promise<{ category: string }> }) {
  return categoryImageMetadata((await params).category);
}

export default async function Image({ params }: { params: Promise<{ category: string }> }) {
  return renderCategoryImage((await params).category);
}
