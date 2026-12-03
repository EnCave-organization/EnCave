import { Lien } from "@/composants/attente";
import { CalendarDays, List, Settings, Users, Wine } from "lucide-react";
import { Icone } from "@/composants/icones";
import { peutAcceder, type Partie } from "@/domaine/connexion/regles";
import { caveOu404, initiales } from "./donnees";
import { NavLien } from "./nav-lien";

/**
 * Les sections de l'application, dans l'ordre de la maquette (D-048).
 * Seules celles déjà développées apparaissent ; les autres arrivent avec leur epic.
 */
const SECTIONS: { chemin: string; libelle: string; icone: typeof Wine; partie: Partie; section?: string }[] = [
  { chemin: "agenda", libelle: "Agenda", icone: CalendarDays, partie: "agenda" },
  { chemin: "reservations", libelle: "Réservations", icone: List, partie: "reservations" },
  { chemin: "offres", libelle: "Offres", icone: Wine, partie: "offres" },
  { chemin: "visiteurs", libelle: "Visiteurs", icone: Users, partie: "visiteurs" },
  { chemin: "reglages/messages", libelle: "Réglages", icone: Settings, partie: "messages", section: "reglages" },
];

export async function Coquille({ params, children }: { params: Promise<{ slug: string }>; children: React.ReactNode }) {
  const { slug } = await params;
  const cave = await caveOu404(slug, "agenda");
  const sigle = initiales(cave.nom);
  // Section 9 : chacun ne voit que ce que son rôle permet (l'accueil : agenda et réservations).
  const sections = SECTIONS.filter((s) => peutAcceder(cave.acces.role, s.partie));
  return (
    <div className="app">
      <aside className="side ec-sidenav">
        <div className="mark">EnCave</div>
        <Lien className="cave" href={`/cave/${slug}/compte`} aria-label={`${cave.nom}, mon compte`}>
          <span className="logo" aria-hidden="true">{sigle}</span>
          <span>
            <b>{cave.nom}</b>
            <span className="qui">{cave.acces.nom}</span>
          </span>
        </Lien>
        <nav aria-label="Menu">
          {sections.map((s) => (
            <NavLien key={s.chemin} href={`/cave/${slug}/${s.chemin}`} section={`/cave/${slug}/${s.section ?? s.chemin}`}>
              <Icone icone={s.icone} />
              <span>{s.libelle}</span>
            </NavLien>
          ))}
        </nav>
      </aside>
      <div className="main" id="main">
        <div className="in">
          <div className="top">
            <Lien className="topcave" href={`/cave/${slug}/compte`} aria-label={`${cave.nom}, mon compte`}>
              <span className="logo" aria-hidden="true">{sigle}</span>
              {cave.nom}
            </Lien>
          </div>
          {children}
        </div>
      </div>
      <nav className="tabs ec-tabbar" aria-label="Menu">
        {sections.map((s) => (
          <NavLien key={s.chemin} href={`/cave/${slug}/${s.chemin}`} section={`/cave/${slug}/${s.section ?? s.chemin}`}>
            <Icone icone={s.icone} taille={23} />
            <span>{s.libelle}</span>
          </NavLien>
        ))}
      </nav>
    </div>
  );
}
