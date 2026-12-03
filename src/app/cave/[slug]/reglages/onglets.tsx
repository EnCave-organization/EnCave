import { Lien } from "@/composants/attente";

/** Les réglages développés à ce jour, dans l'ordre de la maquette (reglages). */
const ONGLETS = [
  { cle: "messages", libelle: "Messages" },
  { cle: "site", libelle: "Module du site" },
] as const;

export function OngletsReglages({ slug, courant }: { slug: string; courant: (typeof ONGLETS)[number]["cle"] }) {
  return (
    <nav className="ec-seg reglages-onglets" aria-label="Réglages">
      {ONGLETS.map((o) => (
        <Lien key={o.cle} href={`/cave/${slug}/reglages/${o.cle}`} aria-current={o.cle === courant ? "page" : undefined}>
          {o.libelle}
        </Lien>
      ))}
    </nav>
  );
}
