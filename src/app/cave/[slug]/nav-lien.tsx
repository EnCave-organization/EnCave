"use client";
import { Lien } from "@/composants/attente";
import { usePathname } from "next/navigation";

/** Un lien du menu, marqué comme courant quand on est dans sa section. */
export function NavLien({ href, section = href, children }: { href: string; section?: string; children: React.ReactNode }) {
  const courant = usePathname().startsWith(section);
  return (
    <Lien href={href} aria-current={courant ? "page" : undefined}>
      {children}
    </Lien>
  );
}
