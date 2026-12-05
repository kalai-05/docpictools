"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ComponentProps } from "react";

import { isNavItemActive, type NavItem } from "@/config/navigation";

type LinkProps = Omit<ComponentProps<typeof Link>, "href" | "children">;

interface NavLinkProps extends LinkProps {
  item: NavItem;
}

/**
 * A navigation link that sets aria-current="page" for the current section.
 *
 * With Cache Components, usePathname must sit inside a Suspense boundary so the
 * header stays in the static shell. The fallback renders the same link without
 * the active state, so the link is usable before the pathname is known.
 * Style the active state with `aria-[current=page]:` utilities.
 */
export function NavLink({ item, ...props }: NavLinkProps) {
  return (
    <Suspense fallback={<StaticNavLink item={item} {...props} />}>
      <ActiveNavLink item={item} {...props} />
    </Suspense>
  );
}

function ActiveNavLink({ item, ...props }: NavLinkProps) {
  const pathname = usePathname();
  const isActive = isNavItemActive(item, pathname);
  return (
    <Link href={item.href} aria-current={isActive ? "page" : undefined} {...props}>
      {item.label}
    </Link>
  );
}

function StaticNavLink({ item, ...props }: NavLinkProps) {
  return (
    <Link href={item.href} {...props}>
      {item.label}
    </Link>
  );
}
