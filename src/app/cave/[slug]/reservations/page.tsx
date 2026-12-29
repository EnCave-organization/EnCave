import { Plus, Search } from "lucide-react";
import { Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { RechercheVive } from "@/composants/recherche-vive";
import { chargerListe, LIMITE_LISTE, type LigneReservation } from "@/db/reservations";
import { dateLocale, estDateLocale } from "@/domaine/calendrier/heure";
import { avecAnnee, libelleJour, libelleJourRelatif } from "@/domaine/calendrier/format";
import { FILTRES, LIBELLES_CANAL, compteEncore, type Filtre } from "@/domaine/reservations/regles";
import { MESSAGE_REFUS_ROLE, peutAcceder } from "@/domaine/connexion/regles";
import { ChampDate } from "@/composants/selecteur-date";
import { Toast } from "@/composants/toast";
import { ficheDepuis } from "../retour";
import { ToastRetour } from "../toast-retour";
import { caveOu404 } from "../donnees";
import { ActionsDemande, Montant, Nouvelle, Statut } from "./ui";
import { formaterChf } from "@/domaine/offres/format";

export const metadata = { title: "Réservations · EnCave" };

const estFiltre = (v: unknown): v is Filtre => FILTRES.some(([f]) => f === v);
/** Les listes qui regardent en arrière se lisent de la plus récente à la plus ancienne. */
const DECROISSANT: readonly Filtre[] = ["passees", "annulees", "toutes"];

function Ligne({ r, slug, de, gere }: { r: LigneReservation; slug: string; de: string; gere: boolean }) {
  // Retour des testeurs (D-091) : une demande simple se confirme ou se refuse sans ouvrir la fiche. Un groupe à chiffrer garde la fiche.
  const rapide = gere && r.statut === "demandee" && !r.devis;
  return (
    <li className="ec-row tr tr--b" style={{ "--cols": "var(--bcols)" } as React.CSSProperties}>
      <div className="num c-strong b-time">{r.heure}</div>
      <div className="c-main">
        <Lien className="cover ec-row-title" href={ficheDepuis(slug, r.id, de)}>
          {r.nom}
        </Lien>
        <div className="ec-row-sub">
          <span className="num">{r.adultes + r.enfants} pers.</span> · {r.langue.toUpperCase()}
          {/* Une réservation prise seule par le visiteur se voit sans ouvrir la fiche (campagnes E5). */}
          {r.canal === "site" && <b className="b-site"> · Du site</b>}
          {r.remarques && ` · ${r.remarques.length > 34 ? `${r.remarques.slice(0, 32)}…` : r.remarques}`}
        </div>
      </div>
      <div className="b-offer">{r.titreOffre}</div>
      <div className="c-hide">{LIBELLES_CANAL[r.canal]}</div>
      <div className={rapide ? "b-etat" : undefined}>
        <Nouvelle r={r} /> <Statut statut={r.statut} devis={r.devis} tenueJusquAu={r.tenueJusquAu} />
        {rapide && <ActionsDemande slug={slug} id={r.id} version={r.modifieeLe?.toISOString()} de={de} />}
      </div>
      <div className="num c-end c-strong">
        <Montant centimes={r.montantCentimes} />
        {r.payeCentimes > 0 && (
          <span className="b-paye">
            {/* Comme la fiche : un trop-perçu se voit dès la liste (campagne de l'audit). */}
            {r.montantCentimes !== null && r.payeCentimes > r.montantCentimes
              ? `Trop-perçu : ${formaterChf(r.payeCentimes - r.montantCentimes)}`
              : r.montantCentimes !== null && r.payeCentimes >= r.montantCentimes
                ? "Payé"
                : `${formaterChf(r.payeCentimes)} payés`}
          </span>
        )}
      </div>
    </li>
  );
}

/** E3.9 — Liste et recherche des réservations (maquette : reservations). */
export default async function PageReservations({ params, searchParams }: PageProps<"/cave/[slug]/reservations">) {
  const { slug } = await params;
  const q = await searchParams;
  const cave = await caveOu404(slug, "reservations");
  const texte = typeof q.q === "string" ? q.q.trim() : "";
  const filtre: Filtre = estFiltre(q.f) ? q.f : texte ? "toutes" : "avenir";
  const offreId = typeof q.o === "string" ? q.o : "";
  const date = typeof q.d === "string" && estDateLocale(q.d) ? q.d : "";
  const maintenant = new Date();
  const aujourdhui = dateLocale(maintenant);
  const gere = peutAcceder(cave.acces.role, "gerer_reservations");
  const { lignes: liste, aTraiter, aVenir, offres } = await chargerListe(cave.id, { filtre, q: texte, offreId, date }, maintenant, aujourdhui);
  const ordre = DECROISSANT.includes(filtre) ? [...liste].reverse() : liste;
  const jours = [...new Set(ordre.map((r) => r.date))];
  const lien = (m: Record<string, string>) => {
    const p = new URLSearchParams({ ...(texte && { q: texte }), f: filtre, ...(offreId && { o: offreId }), ...(date && { d: date }), ...m });
    for (const [k, v] of [...p.entries()]) if (!v) p.delete(k);
    return `/cave/${slug}/reservations?${p}`;
  };

  return (
    <>
      <div className="head">
        <div>
          <h1 className="title-page">Réservations</h1>
          <a className="ec-btn b-chercher" href="#recherche">Rechercher</a>
          <p className="sum">
            {/* Une recherche ou un filtre : le compteur dit ce que la liste montre (campagne métier du 3.12.2026). */}
            {(texte || offreId || date) && (
              <>
                <b role="status">
                  {liste.length} {liste.length > 1 ? "résultats" : "résultat"}
                  {texte && ` pour « ${texte} »`}
                </b>
                {" · "}
              </>
            )}
            <b>
              {aVenir} {aVenir > 1 ? "réservations" : "réservation"} à venir
            </b>
            {aTraiter > 0 && ` · ${aTraiter} à traiter`}
          </p>
        </div>
        {gere && (
          <div className="acts">
            <Lien className="ec-btn ec-btn--primary" href={`/cave/${slug}/reservations/nouvelle`}>
              <Icone icone={Plus} />
              Nouvelle réservation
            </Lien>
          </div>
        )}
      </div>

      <div className="filters">
        <RechercheVive id="recherche" adresse={`/cave/${slug}/reservations`} texte={texte} parametres={{ f: "toutes" }} exemple="Nom, téléphone, numéro" libelle="Chercher dans les réservations" />
        <div className="chips" role="group" aria-label="Filtrer par état">
          {FILTRES.map(([f, libelle]) => (
            <Lien key={f} className="ec-chip" href={lien({ f })} aria-current={f === filtre ? "true" : undefined}>
              {libelle}
              {f === "traiter" && aTraiter > 0 && <span className="num">{aTraiter}</span>}
            </Lien>
          ))}
        </div>
        <form className="filtres-plus" action={`/cave/${slug}/reservations`} aria-label="Filtrer par offre et par date">
          {texte && <input type="hidden" name="q" value={texte} />}
          <input type="hidden" name="f" value={filtre} />
          <select className="ec-input" name="o" defaultValue={offreId} aria-label="Filtrer par offre">
            <option value="">Toutes les offres</option>
            {offres.map((o) => (
              <option key={o.id} value={o.id}>
                {o.titre}
              </option>
            ))}
          </select>
          <ChampDate key={date} nom="d" libelle="Filtrer par date" vide="Toutes les dates" valeurInitiale={date} aujourdhui={aujourdhui} effacable />
          <button type="submit" className="ec-btn ec-btn--sm">
            Filtrer
          </button>
        </form>
      </div>

      {ordre.length ? (
        <>
          <div className="cols" style={{ "--cols": "var(--bcols)" } as React.CSSProperties} aria-hidden="true">
            <span>Heure</span>
            <span>Visiteur</span>
            <span>Offre</span>
            <span>Venue par</span>
            <span>État</span>
            <span className="c-end">Montant</span>
          </div>
          {jours.map((d) => {
            const duJour = ordre.filter((r) => r.date === d);
            const personnes = duJour.filter((r) => compteEncore(r, maintenant)).reduce((n, r) => n + r.adultes + r.enfants, 0);
            const relatif = libelleJourRelatif(d, aujourdhui);
            return (
              <section key={d} className="grp" aria-label={avecAnnee(libelleJour(d), d, aujourdhui)}>
                <h2 className="ec-group-title">
                  {/^(Aujourd|Demain)/.test(relatif) ? `${relatif} · ${libelleJour(d, { debutDePhrase: false })}` : avecAnnee(libelleJour(d), d, aujourdhui)} <span>· {personnes} pers.</span>
                </h2>
                <ul className="ec-list cards">
                  {duJour.map((r) => (
                    <Ligne key={r.id} r={r} slug={slug} de={lien({})} gere={gere} />
                  ))}
                </ul>
              </section>
            );
          })}
          {liste.length >= LIMITE_LISTE && <p className="quiet">Seules les {LIMITE_LISTE} premières sont montrées : précise la recherche.</p>}
        </>
      ) : filtre === "avenir" && !texte && !aVenir && aTraiter > 0 ? (
        <div className="empty">
          <b>Aucune réservation à venir</b>
          <Lien className="ec-btn" href={lien({ f: "traiter", o: "", d: "" })}>
            {aTraiter === 1 ? "Voir la demande à traiter" : "Voir les demandes à traiter"}
          </Lien>
        </div>
      ) : (
        <div className="empty">
          <Icone icone={Search} />
          <b>{texte ? `Aucune réservation pour « ${texte} »` : "Rien ici pour l'instant"}</b>
          <p>
            {texte
              ? "Essaie un autre nom, un numéro de téléphone ou le numéro de réservation."
              : filtre === "traiter"
                ? "Les demandes à valider ou à chiffrer apparaîtront ici."
                : "Les réservations de ce filtre apparaîtront ici."}
          </p>
          {(texte || filtre !== "toutes" || offreId || date) && (
            <Lien className="lnk" href={`/cave/${slug}/reservations?f=toutes`}>
              Voir toutes les réservations
            </Lien>
          )}
        </div>
      )}
      <p className="foot">Montants en CHF, TVA incluse. Les heures sont en heure suisse.</p>
      {q.refus === "role" && <Toast texte={MESSAGE_REFUS_ROLE} />}
      <ToastRetour slug={slug} q={q} />
    </>
  );
}
