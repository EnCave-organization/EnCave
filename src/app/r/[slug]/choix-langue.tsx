"use client";
/**
 * Le choix de langue du module. Changer de langue ne fait jamais revenir au début (retour de Sam, 5.12.2026) :
 * l'étape est dans l'adresse, et les nombres déjà choisis à l'étape 3 (adultes, enfants, options), pas encore envoyés,
 * partent avec le lien. Sans JavaScript, c'est un lien ordinaire : l'étape reste, les nombres retombent à leurs valeurs de départ.
 */
import { useRouter } from "next/navigation";
import { Lien } from "@/composants/attente";

type Choix = { langue: string; href: string; courant: boolean };

export function ChoixLangue({ choix, libelle }: { choix: Choix[]; libelle: string }) {
  const routeur = useRouter();
  const aller = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const nombres = [...document.querySelectorAll<HTMLInputElement>(".mod-form input[type=number]")].filter((i) => /^(a|e|o_.+)$/.test(i.name) && i.value !== "");
    if (!nombres.length) return;
    e.preventDefault();
    const url = new URL(href, window.location.origin);
    for (const i of nombres) url.searchParams.set(i.name, i.value);
    routeur.push(`${url.pathname}${url.search}`);
  };
  return (
    <nav className="v-lang" aria-label={libelle}>
      {choix.map((c) => (
        <Lien key={c.langue} href={c.href} aria-current={c.courant ? "true" : undefined} hrefLang={c.langue} lang={c.langue} onClick={(e) => aller(e, c.href)}>
          {c.langue.toUpperCase()}
        </Lien>
      ))}
    </nav>
  );
}
