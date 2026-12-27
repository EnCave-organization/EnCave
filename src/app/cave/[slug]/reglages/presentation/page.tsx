import { ExternalLink } from "lucide-react";
import { Icone } from "@/composants/icones";
import { JOURS_SEMAINE } from "@/domaine/calendrier/regles";
import { LANGUES, LIBELLES_LANGUE } from "@/domaine/offres/choix";
import { REGLES_PAGE_CAVE } from "@/domaine/page-cave/regles";
import { caveOu404 } from "../../donnees";
import { OngletsReglages } from "../onglets";
import { empreintePresentation } from "@/domaine/caves/empreinte";
import { FormulaireReglage } from "../formulaire-reglage";
import { enregistrerPageCave } from "./actions";
import { Histoire } from "./histoire";
import { PhotosCave } from "./photos";

export const metadata = { title: "Page de la cave · Réglages · EnCave" };

/**
 * D-116 — Réglages, Page de la cave : ce que la page de réservation (`/r/<slug>`) montre sous les offres,
 * et ce que lisent Google et les assistants IA (schema.org, llms.txt). Écrit par la cave, rien d'inventé.
 */
export default async function PageReglagesPresentation({ params }: PageProps<"/cave/[slug]/reglages/presentation">) {
  const { slug } = await params;
  const cave = await caveOu404(slug, "module");
  const langues = LANGUES.filter((l) => l === "fr" || cave.langues.includes(l));

  return (
    <>
      <div className="head">
        <div>
          <h1 className="title-page">Page de la cave</h1>
          <p className="sum">Ce que les visiteurs lisent sous tes offres, et ce que Google et les assistants IA apprennent de ta cave.</p>
        </div>
        <a className="ec-btn" href={`/r/${cave.slug}`} target="_blank" rel="noopener">
          <Icone icone={ExternalLink} />
          Voir ma page
        </a>
      </div>
      <OngletsReglages slug={slug} courant="presentation" role={cave.acces.role} />
      <div className="detail reglages-module">
        <FormulaireReglage
          className="stack"
          enregistrer={enregistrerPageCave.bind(null, slug)}
          version={empreintePresentation(cave)}
          adresse={`/cave/${slug}/reglages/presentation`}
          fait="Page enregistrée."
        >
          <section className="ec-card">
            <h2 className="ec-card-title" id="t-langues">Langues de l&apos;accueil</h2>
            <div className="form">
              <div className="ec-field">
                <div className="jours" role="group" aria-labelledby="t-langues">
                  {LANGUES.map((l) => (
                    <label key={l} className="ec-chip">
                      {/* Le français est la langue de saisie : coché et fixe (un champ désactivé ne s'envoie pas, d'où le champ caché). */}
                      <input type="checkbox" name="langues" value={l} defaultChecked={l === "fr" || cave.langues.includes(l)} disabled={l === "fr"} />
                      {LIBELLES_LANGUE[l]}
                    </label>
                  ))}
                  <input type="hidden" name="langues" value="fr" />
                </div>
                <span className="ec-help">Tes visiteurs choisissent parmi ces langues, le français reste toujours. Une offre publiée s&apos;affiche dans une langue dès que tu as relu son texte.</span>
              </div>
            </div>
          </section>
          <section className="ec-card">
            <h2 className="ec-card-title" id="t-jours">Jours d&apos;ouverture</h2>
            <div className="form">
              <div className="ec-field">
                <div className="jours" role="group" aria-labelledby="t-jours">
                  {JOURS_SEMAINE.map((j) => (
                    <label key={j.jour} className="ec-chip">
                      <input type="checkbox" name="jours" value={j.jour} defaultChecked={cave.joursOuverture?.includes(j.jour)} aria-label={j.nom} />
                      {j.court}
                    </label>
                  ))}
                </div>
                <span className="ec-help">Pour toi seulement : tu les retrouves d&apos;un toucher en créant une offre. Tes offres déjà créées ne changent pas.</span>
              </div>
            </div>
          </section>
          <section className="ec-card">
            <h2 className="ec-card-title">Ton histoire</h2>
            <div className="form">
              <Histoire slug={slug} langues={langues} depart={cave.histoire} />
            </div>
          </section>
          <section className="ec-card">
            <h2 className="ec-card-title">Tes vins</h2>
            <div className="form">
              <label className="ec-field">
                <span className="ec-label">Cépages</span>
                <input className="ec-input" name="cepages" defaultValue={cave.cepages.join(", ")} placeholder="Petite Arvine, Cornalin, Humagne rouge" maxLength={REGLES_PAGE_CAVE.cepagesMax * (REGLES_PAGE_CAVE.cepageMax + 2)} />
                <span className="ec-help">Séparés par des virgules. Ils restent tels quels dans toutes les langues.</span>
              </label>
            </div>
          </section>
          <section className="ec-card">
            <h2 className="ec-card-title">Venir à la cave</h2>
            <div className="form">
              <div className="row2 keep">
                <label className="ec-field">
                  <span className="ec-label">Gare la plus proche</span>
                  <input className="ec-input" name="gare" defaultValue={cave.gare} placeholder="Fully" maxLength={REGLES_PAGE_CAVE.gareMax} />
                </label>
                <label className="ec-field">
                  <span className="ec-label">Minutes à pied</span>
                  <input className="ec-input" name="gareMinutes" inputMode="numeric" pattern="\d*" defaultValue={cave.gareMinutes ?? ""} placeholder="10" />
                </label>
              </div>
              <label className="ec-field">
                <span className="ec-label">Places de parking à la cave</span>
                <input className="ec-input" name="parkingPlaces" inputMode="numeric" pattern="\d*" defaultValue={cave.parkingPlaces ?? ""} placeholder="6" />
                <span className="ec-help">0 s&apos;il n&apos;y en a pas. Vide : rien n&apos;est affiché.</span>
              </label>
              <div className="jours">
                <label className="ec-chip">
                  <input type="checkbox" name="accueilCars" value="oui" defaultChecked={cave.accueilCars} />
                  Un car de groupe peut venir jusqu&apos;à la cave
                </label>
              </div>
              <p className="ec-help">L&apos;adresse de la cave s&apos;affiche aussi.</p>
            </div>
          </section>
          <section className="ec-card">
            <h2 className="ec-card-title">Site et réseaux</h2>
            <div className="form">
              <label className="ec-field">
                <span className="ec-label">Site de la cave</span>
                <input className="ec-input" name="siteWeb" type="url" inputMode="url" defaultValue={cave.siteWeb ?? ""} placeholder="https://" maxLength={REGLES_PAGE_CAVE.lienMax} />
              </label>
              <label className="ec-field">
                <span className="ec-label">Autres pages (Instagram, Facebook…)</span>
                <textarea className="ec-input" name="liens" rows={3} defaultValue={cave.liens.join("\n")} placeholder="https://instagram.com/…" />
                <span className="ec-help">Une adresse par ligne, {REGLES_PAGE_CAVE.liensMax} au plus. Elles aident Google et les assistants à reconnaître ta cave.</span>
              </label>
            </div>
          </section>
        </FormulaireReglage>
        <aside className="stack">
          <section className="ec-card">
            <h2 className="ec-card-title">Photos</h2>
            <div className="form">
              <PhotosCave slug={slug} photos={cave.photos} />
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}
