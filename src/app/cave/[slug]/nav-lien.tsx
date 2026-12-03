"use client";
import { Lien } from "@/composants/attente";
import { usePathname } from "next/navigation";

/** Un lien du menu, marqué comme courant quand on est dans sa section (ou dans une des `autres`, pour « Plus »). */
export function NavLien({ href, section = href, autres = [], children }: { href: string; section?: string; autres?: string[]; children: React.ReactNode }) {
  const chemin = usePathname();
  const courant = [section, ...autres].some((s) => chemin.startsWith(s));
  return (
    <Lien href={href} aria-current={courant ? "page" : undefined}>
      {children}
    </Lien>
  );
}
