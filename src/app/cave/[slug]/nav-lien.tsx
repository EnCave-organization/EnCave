"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** Un lien du menu, marqué comme courant quand on est dans sa section. */
export function NavLien({ href, children }: { href: string; children: React.ReactNode }) {
  const courant = usePathname().startsWith(href);
  return (
    <Link href={href} aria-current={courant ? "page" : undefined}>
      {children}
    </Link>
  );
}
