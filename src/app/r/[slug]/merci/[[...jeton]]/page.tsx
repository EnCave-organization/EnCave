import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Lien } from "@/composants/attente";
import { trouverCavePublique } from "@/db/offres";
import { lireParJeton } from "@/db/lien-personnel";
import { delaiReponse, langueDuModule } from "@/domaine/module/regles";
import { TEXTES_MODULE } from "@/domaine/module/textes";
import { jourEnLangue } from "@/domaine/notifications/regles";
import { LIBELLES, TEXTES_LIEN, TYPE_OFFRE_PAR_LANGUE } from "@/domaine/notifications/textes";
import { estAnnulee } from "@/domaine/reservations/regles";
import { adresse, Coquille, Lieu } from "../../commun";
import { formaterChf } from "@/domaine/offres/format";
import { majuscule } from "@/domaine/calendrier/format";

// La page porte le jeton du lien personnel : ni indexée ni transmise par Referer.
export const metadata: Metadata = { title: "EnCave", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** E5.3 — Fin du parcours : « C'est réservé », « Demande envoyée ». La réservation est relue en base, pas dans l'adresse. */
export default async function PageMerci({ params, searchParams }: PageProps<"/r/[slug]/merci/[[...jeton]]">) {
  const { slug, jeton } = await params;
  const q = await searchParams;
  const s = (k: string) => (typeof q[k] === "string" ? (q[k] as string) : undefined);
  const etat = { lang: s("lang"), cadre: s("cadre") };
  const cave = await trouverCavePublique(slug);
  if (!cave) notFound();
  const enTetes = await headers();
  const choix = etat.lang ? langueDuModule(etat.lang, null, cave.langues) : undefined;
  const r = jeton?.[0] ? await lireParJeton(cave, jeton[0], new Date(), undefined, choix) : null;
  if (jeton?.[0] && !r) notFound();
  // La langue touchée par le visiteur passe d'abord : changer de langue ici garde « C'est réservé », sans retour au début.
  const langue = choix ?? r?.langue ?? langueDuModule(undefined, enTetes.get("accept-language"), cave.langues);
  const T = TEXTES_MODULE[langue];
  const L = LIBELLES[langue];
  const annulee = r && estAnnulee(r.statut);
  const [titre, texte] = annulee ? [TEXTES_LIEN[langue].annulee, null] :
    r?.statut === "demandee" ? (r.devis ? [T.devis, T.devisFin] : [T.demande, T.demandeTexte(delaiReponse(r.date, r.heure, cave.demandeDelaiHeures, new Date()))]) : [T.fait, T.faitTexte];

  return (
    <Coquille visite={r} cave={cave} langue={langue} T={T} etat={etat} slug={slug} etape={null} chemin={`/r/${slug}/merci${jeton?.[0] ? `/${jeton[0]}` : ""}`}>
      <div className="mod-done" role="status">
        <h1 className="mod-titre mod-titre--fin">{titre}</h1>
        {texte && <p className="mod-lead">{texte}</p>}
        {r && !annulee && (
          <dl className="mod-fiche">
            <div>
              <dt>{L.offre}</dt>
              <dd>{r.offreTitre ?? TYPE_OFFRE_PAR_LANGUE[langue][r.typeOffre]}</dd>
            </div>
            <div>
              <dt>{L.date}</dt>
              <dd>
                {majuscule(jourEnLangue(r.date, langue, { annee: false }))}, {L.heure(r.heure)}
              </dd>
            </div>
            <div>
              <dt>{L.qui}</dt>
              <dd>{T.personnes(r.personnes)}</dd>
            </div>
            {r.lieu && (
              <div>
                <dt>{L.lieu}</dt>
                <dd><Lieu visite={r} mention={T.enFrancais} /></dd>
              </div>
            )}
            {r.paye.centimes > 0 && (
              <div>
                <dt>{L.montant}</dt>
                <dd>
                  {L.paye(formaterChf(r.paye.centimes), r.paye.moyen ? L.moyens[r.paye.moyen] : "")}
                  {r.montantCentimes && r.montantCentimes > r.paye.centimes ? `, ${L.solde(formaterChf(r.montantCentimes - r.paye.centimes))}` : ""}
                </dd>
              </div>
            )}
          </dl>
        )}
        {/* Une demande sur devis n'a pas de créneau vérifié : on ne le dit pas (campagne E5 de la secrétaire). */}
        {r && !annulee && !r.devis && <p className="mod-hint">{T.reverifiees}</p>}
        <div className="mod-foot mod-foot--center">
          {r && jeton && (
            <a className="mod-btn" href={`/v/${slug}/${jeton[0]}`} target="_blank" rel="noopener noreferrer">
              {T.voirReservation}
            </a>
          )}
          <Lien className="mod-btn mod-btn--quiet" href={adresse(slug, etat)}>
            {T.encore}
          </Lien>
        </div>
      </div>
    </Coquille>
  );
}
