import { categories, getCategoryPath, getToolPath, getToolsByCategory } from "@/config/tools";
import { type ToolCategory } from "@/types/tool";

export interface NavItem {
  label: string;
  href: string;
  /**
   * Pathnames (or pathname prefixes) that mark this item as the current
   * section, e.g. "/image" and "/tools/image-compressor" for "Image Tools".
   */
  activePaths?: readonly string[];
}

function categoryNavItem(category: ToolCategory): NavItem {
  const href = getCategoryPath(category);
  return {
    label: categories[category].name,
    href,
    activePaths: [href, ...getToolsByCategory(category).map(getToolPath)],
  };
}

/** Primary navigation, shared by the desktop header and the mobile menu. */
export const mainNav: readonly NavItem[] = [
  categoryNavItem("image"),
  categoryNavItem("pdf"),
  categoryNavItem("photo"),
  { label: "About", href: "/about", activePaths: ["/about"] },
];

/** Footer links for company and legal pages. Every entry must have a page. */
export const companyLinks: readonly NavItem[] = [
  { label: "About Us", href: "/about" },
  { label: "Contact Us", href: "/contact" },
];

export const legalLinks: readonly NavItem[] = [
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms of Service", href: "/terms" },
  { label: "Disclaimer", href: "/disclaimer" },
];

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  return (item.activePaths ?? []).some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}
