import { Check, ChevronRight } from "lucide-react";
import { AttenteEnvoi, Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { BoutonCopierMonLien } from "@/app/premiers-pas/[slug]/[pas]/copier-lien";
import { avancementListe, type EntreeDeListe, type EtatOuverture } from "@/domaine/inscription/premiers-pas";
import { TEXTES_ATTENTE, TEXTES_LISTE, TEXTES_OUVERTURE, type EntreeListe } from "@/domaine/inscription/choix";
import { masquerListeAction, ouvrirPasAction } from "./actions";

/** La carte du premier jour : publier, ajouter les horaires, ou copier son lien (disparaît à la première réservation). */
export function CarteOuverture({ slug, etat, url, publiee }: { publiee: boolean; slug: string; etat: Exclude<EtatOuverture, "masquee">; url: string }) {
  const t = TEXTES_OUVERTURE[etat];
  return (
    <section className="carte-ouverture" aria-labelledby="carte-ouverture">
      <h2 id="carte-ouverture">{t.titre}</h2>
      <p>{publiee ? t.phrase : "Tu peux tout préparer avant la validation de ta cave."}</p>
      <div className="acts-ligne">
        {etat === "ouverte" ? (
          <BoutonCopierMonLien slug={slug} url={url} />
        ) : (
          <Lien className="ec-btn ec-btn--primary" href={`/premiers-pas/${slug}/${etat === "publier" ? "offre" : "horaires"}`}>
            {t.bouton}
          </Lien>
        )}
      </div>
    </section>
  );
}

function Corps({ cle, fait, publiee }: { cle: EntreeListe; fait: boolean; publiee?: boolean }) {
  const t = cle === "offre" && fait && !publiee ? { ...TEXTES_ATTENTE.liste, fait: TEXTES_ATTENTE.liste.aide } : TEXTES_LISTE[cle];
  return (
    <>
      <span className="coche">
        <Icone icone={Check} />
      </span>
      <span>
        <b>{t.titre}</b>
        <small>{fait && t.fait ? t.fait : t.aide}</small>
      </span>
    </>
  );
}

/** Où va chaque entrée qu'on ouvre (« Bientôt » et les entrées faites n'ont pas de lien). */
function adresse(slug: string, cle: EntreeListe): string | null {
  const a: Partial<Record<EntreeListe, string>> = {
    paiement: `/cave/${slug}/reglages/paiement`,
    equipe: `/cave/${slug}/reglages/equipe`,
    traduction: `/cave/${slug}/offres`,
  };
  return a[cle] ?? null;
}

/** La liste « Pour aller plus loin » : cochée d'après la base, avec « Masquer ». */
export function ListePlusLoin({ slug, liste, publiee }: { slug: string; publiee: boolean; liste: EntreeDeListe[] }) {
  const { faits, total } = avancementListe(liste);
  return (
    <section className="liste-loin" aria-labelledby="liste-loin">
      <div className="liste-loin-tete">
        <h2 id="liste-loin">Pour aller plus loin</h2>
        <form action={masquerListeAction.bind(null, slug)}>
          <button type="submit" className="ec-btn--lien masquer">
            Masquer
          </button>
        </form>
      </div>
      <div className="progres">
        <div className="jauge" aria-hidden="true">
          <b style={{ "--p": total ? faits / total : 0 } as React.CSSProperties} />
        </div>
        <span>
          {faits} sur {total}
        </span>
      </div>
      <ul>
        {liste.map((e) => {
          const lien = adresse(slug, e.cle);
          return (
            <li key={e.cle}>
              {e.bientot ? (
                <div className="entree is-bientot">
                  <Corps cle={e.cle} fait={false} />
                  <span className="bientot">Bientôt</span>
                </div>
              ) : e.fait ? (
                <div className="entree is-fait">
                  <Corps cle={e.cle} fait publiee={publiee} />
                </div>
              ) : e.cle === "module" || e.cle === "messages" ? (
                <form action={ouvrirPasAction.bind(null, slug, e.cle)}>
                  <button type="submit" className="entree">
                    <Corps cle={e.cle} fait={false} />
                    <Icone icone={ChevronRight} />
                    <AttenteEnvoi />
                  </button>
                </form>
              ) : (
                <Lien className="entree" href={lien ?? `/cave/${slug}/aujourdhui`}>
                  <Corps cle={e.cle} fait={false} />
                  <Icone icone={ChevronRight} />
                </Lien>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
