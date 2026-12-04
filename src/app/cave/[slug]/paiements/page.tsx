import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { lireReleve } from "@/db/paiements";
import { configPaiement, prestatairePour } from "@/connecteurs/paiement/prestataire";
import { dateLocale } from "@/domaine/calendrier/heure";
import { formaterChf } from "@/domaine/offres/format";
import { LIBELLES_MOYEN } from "@/domaine/paiement/choix";
import { libelleMois, moisValide, moisVoisin, totauxReleve } from "@/domaine/paiement/regles";
import { caveOu404 } from "../donnees";

export const metadata = { title: "Paiements · EnCave" };

const fmtJour = new Intl.DateTimeFormat("fr-CH", { timeZone: "Europe/Zurich", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** E8.5 — Le relevé du mois : ce qui est arrivé, ce qui est reparti, et l'export pour la comptabilité. */
export default async function PagePaiements({ params, searchParams }: PageProps<"/cave/[slug]/paiements">) {
  const { slug } = await params;
  const q = await searchParams;
  const cave = await caveOu404(slug, "paiements");
  const courant = dateLocale(new Date()).slice(0, 7);
  const mois = moisValide(q.mois) ? q.mois : courant;
  const lignes = await lireReleve(cave.id, mois);
  const t = totauxReleve(lignes);
  const config = configPaiement();
  const prestataire = config.mode === "reel" ? null : prestatairePour(cave, config);
  const essai = prestataire?.nom === "simulation";
  const test = prestataire?.nom === "stripe";
  const base = `/cave/${slug}/paiements`;

  return (
    <>
      <div className="head">
        <div>
          <h1 className="title-page">Paiements</h1>
          <p className="sum">Ce que les visiteurs ont payé en ligne, et ce qui leur a été rendu. L&apos;argent arrive directement sur le compte de la cave.</p>
        </div>
        <div className="acts">
          <a className="ec-btn" href={`${base}/export?mois=${mois}`} download>
            <Icone icone={Download} />
            Exporter pour la comptabilité
          </a>
        </div>
      </div>
      {essai && (
        <div className="banner banner--info">
          <span className="t">
            <b>Mode essai</b>
            Les paiements sont simulés : aucun argent ne bouge tant que le compte de paiement de la cave n&apos;est pas relié (Réglages, Paiement).
          </span>
        </div>
      )}
      {test && (
        <div className="banner banner--info">
          <span className="t">
            <b>Mode test</b>
            Les paiements passent par Stripe en test : aucun argent réel ne bouge.
          </span>
        </div>
      )}
      <nav className="pay-ligne" aria-label="Mois" style={{ margin: "var(--space-4) 0" }}>
        <Lien className="ec-btn" href={`${base}?mois=${moisVoisin(mois, -1)}`} aria-label="Mois précédent">
          <Icone icone={ChevronLeft} />
        </Lien>
        <h2 className="ec-card-title" style={{ margin: 0 }}>
          {libelleMois(mois)}
        </h2>
        {mois < courant ? (
          <Lien className="ec-btn" href={`${base}?mois=${moisVoisin(mois, 1)}`} aria-label="Mois suivant">
            <Icone icone={ChevronRight} />
          </Lien>
        ) : (
          <span style={{ width: 44 }} />
        )}
      </nav>
      <div className="releve-totaux">
        <div>
          <b className="num">{formaterChf(t.encaisse)}</b>
          <span>Encaissé</span>
        </div>
        <div>
          <b className="num">{formaterChf(t.rembourse)}</b>
          <span>Remboursé</span>
        </div>
        <div>
          <b className="num">{formaterChf(t.net)}</b>
          <span>Net</span>
        </div>
      </div>
      {lignes.length === 0 ? (
        <p className="muted" style={{ marginTop: "var(--space-4)" }}>
          Aucun paiement en ligne ce mois-ci.
        </p>
      ) : (
        <ul className="ec-list" style={{ marginTop: "var(--space-4)" }}>
          {lignes.map((l, i) => (
            <li key={i} className="ec-row tr releve-ligne">
              <span className="t" style={{ flex: 1 }}>
                <b>
                  {l.nom} · N° {l.numero}
                </b>
                <span className="quiet">
                  {fmtJour.format(l.le)} · {l.offre}
                  {l.moyen ? ` · ${LIBELLES_MOYEN[l.moyen]}` : ""}
                </span>
              </span>
              <span className={`num ${l.sens === "remboursement" ? "releve-moins" : ""}`}>
                {l.sens === "remboursement" ? "− " : "+ "}
                {formaterChf(l.montantCentimes)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
