import { Lien } from "@/composants/attente";
import { CalendarDays, List, Settings, Users, Wine } from "lucide-react";
import { Icone } from "@/composants/icones";
import { caveOu404, initiales } from "./donnees";
import { NavLien } from "./nav-lien";

/**
 * Les sections de l'application, dans l'ordre de la maquette (D-048).
 * Seules celles déjà développées apparaissent ; les autres arrivent avec leur epic.
 */
const SECTIONS = [
  { chemin: "agenda", libelle: "Agenda", icone: CalendarDays },
  { chemin: "reservations", libelle: "Réservations", icone: List },
  { chemin: "offres", libelle: "Offres", icone: Wine },
  { chemin: "visiteurs", libelle: "Visiteurs", icone: Users },
  { chemin: "reglages/messages", libelle: "Réglages", icone: Settings, section: "reglages" },
] as const;

export async function Coquille({ params, children }: { params: Promise<{ slug: string }>; children: React.ReactNode }) {
  const { slug } = await params;
  const cave = await caveOu404(slug);
  const sigle = initiales(cave.nom);
  return (
    <div className="app">
      <aside className="side ec-sidenav">
        <div className="mark">EnCave</div>
        <Lien className="cave" href={`/cave/${slug}/offres`}>
          <span className="logo" aria-hidden="true">{sigle}</span>
          <span>
            <b>{cave.nom}</b>
          </span>
        </Lien>
        <nav aria-label="Menu">
          {SECTIONS.map((s) => (
            <NavLien key={s.chemin} href={`/cave/${slug}/${s.chemin}`} section={`/cave/${slug}/${"section" in s ? s.section : s.chemin}`}>
              <Icone icone={s.icone} />
              <span>{s.libelle}</span>
            </NavLien>
          ))}
        </nav>
      </aside>
      <div className="main" id="main">
        <div className="in">
          <div className="top">
            <Lien className="topcave" href={`/cave/${slug}/offres`}>
              <span className="logo" aria-hidden="true">{sigle}</span>
              {cave.nom}
            </Lien>
          </div>
          {children}
        </div>
      </div>
      <nav className="tabs ec-tabbar" aria-label="Menu">
        {SECTIONS.map((s) => (
          <NavLien key={s.chemin} href={`/cave/${slug}/${s.chemin}`} section={`/cave/${slug}/${"section" in s ? s.section : s.chemin}`}>
            <Icone icone={s.icone} taille={23} />
            <span>{s.libelle}</span>
          </NavLien>
        ))}
      </nav>
    </div>
  );
}
