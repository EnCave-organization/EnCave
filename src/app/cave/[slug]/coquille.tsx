import { cache, Suspense } from "react";
import { Lien } from "@/composants/attente";
import { LifeBuoy, Menu, Mic } from "lucide-react";
import { Icone } from "@/composants/icones";
import { compterDemandes } from "@/db/demandes";
import { lireAide } from "@/lib/aide";
import { peutAcceder } from "@/domaine/connexion/regles";
import { ONGLETS_TELEPHONE, sectionsDe, type Section } from "./sections";
import { initiales } from "@/domaine/caves/initiales";
import { caveOu404 } from "./donnees";
import { NavLien } from "./nav-lien";
import { Logo } from "@/composants/logo";

// Le compteur paraît deux fois au téléphone (menu et barre d'onglets) : une seule lecture par affichage.
const compter = cache(compterDemandes);

/** Le nombre de demandes qui attendent la cave. Rendu à part : il ne retarde pas la page. */
async function Compteur({ caveId }: { caveId: string }) {
  const n = await compter(caveId);
  return n ? (
    <span className="ec-count" aria-label={`${n} à traiter`}>
      {n}
    </span>
  ) : null;
}

export async function Coquille({ params, children }: { params: Promise<{ slug: string }>; children: React.ReactNode }) {
  const { slug } = await params;
  const cave = await caveOu404(slug, "agenda");
  const sigle = initiales(cave.nom);
  const role = cave.acces.role;
  const { sections, bas } = sectionsDe(cave, role);
  const onglets = sections.slice(0, ONGLETS_TELEPHONE);
  const lien = (s: Section, taille?: number) => (
    <NavLien key={s.chemin} href={`/cave/${slug}/${s.chemin}`} section={`/cave/${slug}/${s.section ?? s.chemin}`} sauf={s.sauf && `/cave/${slug}/${s.sauf}`}>
      <Icone icone={s.icone} taille={taille} />
      <span>{s.libelle}</span>
      {s.compteur && (
        <Suspense fallback={null}>
          <Compteur caveId={cave.id} />
        </Suspense>
      )}
    </NavLien>
  );
  const plus = [...sections.slice(ONGLETS_TELEPHONE), ...bas].map((s) => `/cave/${slug}/${s.section ?? s.chemin}`).concat(`/cave/${slug}/aide`);
  return (
    <div className="app">
      <aside className="side ec-sidenav">
        <div className="mark"><Logo /></div>
        <Lien className="cave" href={`/cave/${slug}/compte`}>
          <span className="logo" aria-hidden="true">{sigle}</span>
          <span>
            <b>{cave.nom}</b>
            <span className="qui">{cave.acces.nom}<span className="sr-only">, mon compte</span></span>
          </span>
        </Lien>
        <nav aria-label="Menu">{sections.map((s) => lien(s))}</nav>
        <nav className="low" aria-label="Assistant et réglages">
          {bas.map((s) => lien(s))}
          {lireAide(cave) && (
            <NavLien href={`/cave/${slug}/aide`}>
              <Icone icone={LifeBuoy} />
              <span>Un souci ?</span>
            </NavLien>
          )}
        </nav>
      </aside>
      <div className="main" id="main">
        <div className="in">
          <div className="top">
            <Lien className="topcave" href={`/cave/${slug}/compte`}>
              <span className="logo" aria-hidden="true">{sigle}</span>
              <span>{cave.nom}<span className="sr-only">, mon compte</span></span>
            </Lien>
            {peutAcceder(role, "assistant") && (
              <Lien className="ec-btn topmic" href={`/cave/${slug}/assistant?micro=1`} aria-label="Dicter à l'assistant">
                <Icone icone={Mic} />Dicter
              </Lien>
            )}
          </div>
          {cave.validation === "en_attente" && (
            <p className="banner banner--info" role="status">Ta cave est en cours de vérification, on te répond sous 24 h. <span>Tes messages aux visiteurs restent en attente jusqu’à la validation.</span></p>
          )}
          {cave.validation === "refusee" && (
            <p className="banner banner--warn">Ta cave n’a pas été validée. Tes messages aux visiteurs restent en attente. Contacte EnCave pour en savoir plus.</p>
          )}
          {children}
        </div>
      </div>
      <nav className="tabs ec-tabbar" aria-label="Menu">
        {onglets.map((s) => lien(s, 23))}
        <NavLien href={`/cave/${slug}/plus`} section={`/cave/${slug}/plus`} autres={plus}>
          <Icone icone={Menu} taille={23} />
          <span>Plus</span>
        </NavLien>
      </nav>
    </div>
  );
}
