import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CreditCard, Info, Smartphone } from "lucide-react";
import { Icone } from "@/composants/icones";
import { AttenteEnvoi, Lien } from "@/composants/attente";
import { trouverCave } from "@/db/offres";
import { lirePaiementVisiteur } from "@/db/paiements";
import { REGLES_PAIEMENT } from "@/domaine/paiement/regles";
import { configPaiement } from "@/connecteurs/paiement/prestataire";
import { TEXTES_MODULE } from "@/domaine/module/textes";
import { jourEnLangue } from "@/domaine/notifications/regles";
import { LIBELLES } from "@/domaine/notifications/textes";
import { formaterChf } from "@/domaine/offres/format";
import { adresse, Coquille } from "../../commun";
import { payer } from "./actions";

// La page porte le jeton de la réservation : ni indexée ni transmise par Referer.
export const metadata: Metadata = { title: "EnCave", robots: { index: false, follow: false }, referrer: "no-referrer" };

const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * E8.2 — Payer par TWINT ou par carte. En mode essai (D-079), c'est une simulation, et la page le dit :
 * aucun montant n'est débité. Avec Stripe, le visiteur irait sur la page de paiement de Stripe, au nom de la cave.
 */
export default async function PagePayer({ params, searchParams }: PageProps<"/r/[slug]/payer/[jeton]">) {
  const { slug, jeton } = await params;
  const q = await searchParams;
  const s = (k: string) => (typeof q[k] === "string" ? (q[k] as string) : undefined);
  const etat = { lang: s("lang"), cadre: s("cadre") };
  const cave = await trouverCave(slug);
  if (!cave) notFound();
  const p = await lirePaiementVisiteur(cave, jeton, new Date());
  if (!p) notFound();
  const suite = new URLSearchParams(Object.entries(etat).filter((x): x is [string, string] => !!x[1]));
  if (p.etat === "payee") redirect(`/r/${slug}/merci/${jeton}${suite.size ? `?${suite}` : ""}`);
  const T = TEXTES_MODULE[p.langue];
  const L = LIBELLES[p.langue];
  const simulation = configPaiement().mode === "simulation";

  return (
    <Coquille cave={cave} langue={p.langue} T={T} etat={etat} slug={slug} etape={null}>
      <div className="mod-done">
        <h1 className="mod-titre">{T.paiementTitre}</h1>
        <div className="mod-recap">
          <div>
            <b>{p.offreTitre ?? cave.nom}</b>
            <span>
              {majuscule(jourEnLangue(p.date, p.langue, { annee: false }))}, {L.heure(p.heure)} · {T.personnes(p.personnes)}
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
        ) : (
          <>
            <p className="pay-total num">{formaterChf(p.aPayerCentimes)}</p>
            {p.aPayerCentimes < p.totalCentimes && <p>{T.payerAcompte(formaterChf(p.aPayerCentimes), formaterChf(p.totalCentimes - p.aPayerCentimes))}</p>}
            <p className="mod-hint">{T.paiementTenue(REGLES_PAIEMENT.tenueMinutes)}</p>
            {simulation && (
              <p className="mod-hint" role="note">
                <Icone icone={Info} taille={14} />
                {T.paiementEssai}
              </p>
            )}
            <div className="pay-moyens">
              <form action={payer.bind(null, slug, jeton, "twint")}>
                <input type="hidden" name="lang" value={etat.lang ?? ""} />
                <input type="hidden" name="cadre" value={etat.cadre ?? ""} />
                <button type="submit" className="mod-btn">
                  <Icone icone={Smartphone} />
                  {T.paiementTwint}
                  <AttenteEnvoi />
                </button>
              </form>
              <form action={payer.bind(null, slug, jeton, "carte")}>
                <input type="hidden" name="lang" value={etat.lang ?? ""} />
                <input type="hidden" name="cadre" value={etat.cadre ?? ""} />
                <button type="submit" className="mod-btn mod-btn--quiet">
                  <Icone icone={CreditCard} />
                  {T.paiementCarte}
                  <AttenteEnvoi />
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </Coquille>
  );
}
