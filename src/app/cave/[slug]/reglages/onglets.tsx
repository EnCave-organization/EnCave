import { Lien } from "@/composants/attente";
import { peutAcceder, type Partie, type Role } from "@/domaine/connexion/regles";

/** Les réglages développés à ce jour, dans l'ordre de la maquette (reglages). Chacun ne voit que ceux de son rôle (D-075). */
const ONGLETS: { cle: "messages" | "assistant" | "site" | "presentation" | "equipe" | "agenda" | "paiement"; libelle: string; partie: Partie }[] = [
  { cle: "messages", libelle: "Messages", partie: "messages" },
  { cle: "assistant", libelle: "Assistant", partie: "reglages_assistant" },
  { cle: "site", libelle: "Module du site", partie: "module" },
  { cle: "presentation", libelle: "Page de la cave", partie: "module" },
  { cle: "equipe", libelle: "Équipe", partie: "equipe" },
  { cle: "agenda", libelle: "Agenda relié", partie: "agendas" },
  { cle: "paiement", libelle: "Paiement", partie: "reglages_paiement" },
];

export function OngletsReglages({ slug, courant, role }: { slug: string; courant: (typeof ONGLETS)[number]["cle"]; role: Role }) {
  return (
    <nav className="ec-seg reglages-onglets" aria-label="Réglages">
      {ONGLETS.filter((o) => peutAcceder(role, o.partie)).map((o) => (
        <Lien key={o.cle} href={`/cave/${slug}/reglages/${o.cle}`} aria-current={o.cle === courant ? "page" : undefined}>
          {o.libelle}
        </Lien>
      ))}
    </nav>
  );
}
