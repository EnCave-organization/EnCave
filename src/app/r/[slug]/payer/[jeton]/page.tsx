import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AttenteEnvoi, Lien } from "@/composants/attente";
import { trouverCavePublique } from "@/db/offres";
import { lirePaiementVisiteur } from "@/db/paiements";
import { REGLES_PAIEMENT } from "@/domaine/paiement/regles";
import { configPaiement, enLigneDisponible } from "@/connecteurs/paiement/prestataire";
import { langueDuModule, preuvePaiement } from "@/domaine/module/regles";
import { TEXTES_MODULE } from "@/domaine/module/textes";
import { jourEnLangue } from "@/domaine/notifications/regles";
import { LIBELLES } from "@/domaine/notifications/textes";
import { formaterChf } from "@/domaine/offres/format";
import { adresse, Coquille } from "../../commun";
import { payer, payerAvecStripe } from "./actions";
import { majuscule } from "@/domaine/calendrier/format";

// La page porte le jeton de la réservation : ni indexée ni transmise par Referer.
export const metadata: Metadata = { title: "EnCave", robots: { index: false, follow: false }, referrer: "no-referrer" };

/**
 * E8.2 — Payer par TWINT ou par carte. En mode essai (D-079), c'est une simulation, et la page le dit :
 * aucun montant n'est débité. Avec Stripe (D-083), le visiteur part sur la page de paiement Stripe de la cave ;
 * en mode test, la page le dit aussi.
 */
export default async function PagePayer({ params, searchParams }: PageProps<"/r/[slug]/payer/[jeton]">) {
  const { slug, jeton } = await params;
  const q = await searchParams;
  const s = (k: string) => (typeof q[k] === "string" ? (q[k] as string) : undefined);
  const etat = { lang: s("lang"), cadre: s("cadre") };
  const cave = await trouverCavePublique(slug);
  if (!cave) notFound();
  const p = await lirePaiementVisiteur(cave, jeton, new Date());
  if (!p) notFound();
  const surPlace = !enLigneDisponible(cave) || (p.fournisseur === "simulation" && (!cave.demonstration || configPaiement().mode === "reel"));
  const suite = new URLSearchParams(Object.entries(etat).filter((x): x is [string, string] => !!x[1]));
  if (p.etat === "payee") redirect(`/r/${slug}/merci/${jeton}${suite.size ? `?${suite}` : ""}`);
  // La langue touchée par le visiteur passe d'abord : changer de langue ici garde la page de paiement.
  const langue = etat.lang ? langueDuModule(etat.lang, null, cave.langues) : p.langue;
  const T = TEXTES_MODULE[langue];
  const L = LIBELLES[langue];
  const simulation = p.fournisseur === "simulation";
  const test = configPaiement().mode !== "reel";
  const attente = s("attente") === "1";
  const erreur = !!s("erreur") && s("erreur") !== "expiree";
  // Une action React naviguerait dans l’iframe, même avec target="_top".
  const cadre = etat.cadre === "1";
  const formulaire = (action: (fd: FormData) => Promise<void>) =>
    cadre ? { action: `/r/${slug}/payer/${jeton}/ouvrir`, method: "post", target: "_top" } : { action };
  const champs = (
    <>
      <input type="hidden" name="lang" value={etat.lang ?? ""} />
      {cadre && <input type="hidden" name="preuve" value={preuvePaiement(slug, jeton)} />}
      {!cadre && <input type="hidden" name="cadre" value={etat.cadre ?? ""} />}
    </>
  );

  return (
    <Coquille cave={cave} langue={langue} T={T} etat={etat} slug={slug} etape={null} chemin={`/r/${slug}/payer/${jeton}`}>
      <div className="mod-done">
        <h1 className="mod-titre mod-titre--fin">{surPlace && p.etat !== "expiree" ? T.surPlace : T.paiementTitre}</h1>
        <div className="mod-recap">
          <div>
            <b>{p.offreTitre ?? cave.nom}</b>
            <span>
              {majuscule(jourEnLangue(p.date, langue, { annee: false }))}, {L.heure(p.heure)} · {T.personnes(p.personnes)}
            </span>
          </div>
        </div>
        {p.etat === "expiree" ? (
          <>
            <p role="alert">{T.paiementExpire}</p>
            <div className="mod-foot mod-foot--center">
              <Lien className="mod-btn" href={adresse(slug, etat)}>
                {T.encore}
              </Lien>
            </div>
          </>
        ) : surPlace ? (
          <p>{T.paiementSurPlace}</p>
        ) : (
          <>
            <p className="pay-total num">{formaterChf(p.aPayerCentimes)}</p>
            {p.aPayerCentimes < p.totalCentimes && <p>{T.payerAcompte(formaterChf(p.aPayerCentimes), formaterChf(p.totalCentimes - p.aPayerCentimes))}</p>}
            <p className="mod-hint">{T.paiementTenue(REGLES_PAIEMENT.tenueMinutes)}</p>
            {simulation ? (
              <>
                <p className="mod-hint" role="note">
                  {T.paiementEssai}
                </p>
                <div className="pay-moyens">
                  <form {...formulaire(payer.bind(null, slug, jeton, "twint"))}>
                    {champs}
                    {cadre && <input type="hidden" name="moyen" value="twint" />}
                    <button type="submit" className="mod-btn">
                      {T.paiementTwint}
                      <AttenteEnvoi />
                    </button>
                  </form>
                  <form {...formulaire(payer.bind(null, slug, jeton, "carte"))}>
                    {champs}
                    {cadre && <input type="hidden" name="moyen" value="carte" />}
                    <button type="submit" className="mod-btn mod-btn--quiet">
                      {T.paiementCarte}
                      <AttenteEnvoi />
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <>
                {attente && <p role="status">{T.paiementAttente}</p>}
                {erreur && <p role="alert">{T.paiementErreur}</p>}
                <p className="mod-hint">{T.paiementStripe(cave.paiementTwint)}</p>
                {test && (
                  <p className="mod-hint" role="note">
                    {T.paiementTest}
                  </p>
                )}
                <div className="pay-moyens">
                  <form {...formulaire(payerAvecStripe.bind(null, slug, jeton))}>
                    {champs}
                    <button type="submit" className="mod-btn">
                      {T.payer(formaterChf(p.aPayerCentimes))}
                      <AttenteEnvoi />
                    </button>
                  </form>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </Coquille>
  );
}
