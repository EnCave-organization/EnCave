import { Download } from "lucide-react";
import { AttenteEnvoi, Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { Toast } from "@/composants/toast";
import { sessionCourante } from "@/app/acces";
import { LIBELLES_ROLE, DESCRIPTIONS_ROLE, pageDeDepart, peutAcceder } from "@/domaine/connexion/regles";
import { Deconnexion } from "./deconnexion";
import { caveOu404 } from "../donnees";
import { demoReglee } from "@/db/seed";
import { remettreDemoAction } from "./actions";

export const metadata = { title: "Mon compte · EnCave" };

const FICHIERS = [
  { fichier: "offres", nom: "Offres", aide: "Textes, prix et créneaux, brouillons et archives compris.", action: "Télécharger mes offres" },
  { fichier: "reservations", nom: "Réservations", aide: "Toutes, annulées comprises, avec tes notes.", action: "Télécharger mes réservations" },
  { fichier: "visiteurs", nom: "Visiteurs", aide: "Leurs coordonnées et leur accord pour recevoir des nouvelles.", action: "Télécharger mes visiteurs" },
];

/** Qui est connecté, son rôle, ses autres caves ; se déconnecter (D-075). Ouvert à tous les rôles. */
export default async function PageCompte({ params, searchParams }: PageProps<"/cave/[slug]/compte">) {
  const { slug } = await params;
  const q = await searchParams;
  const cave = await caveOu404(slug, "agenda");
  const session = await sessionCourante();
  const autres = session?.acces.filter((a) => a.slug !== slug) ?? [];

  return (
    <>
      <div className="head">
        <div>
          <h1 className="title-page">Mon compte</h1>
          <p className="sum">{cave.nom}</p>
        </div>
      </div>
      <div className="detail">
        <section className="stack">
          <section className="ec-card">
            <div className="line">
              <span className="t">
                <b>{cave.acces.nom}</b>
                <span>{session?.email}</span>
              </span>
            </div>
            <div className="line">
              <span className="t">
                <b>{LIBELLES_ROLE[cave.acces.role]}</b>
                <span>{DESCRIPTIONS_ROLE[cave.acces.role]}</span>
              </span>
            </div>
          </section>
          {autres.length > 0 && (
            <section className="ec-card">
              <h2 className="ec-card-title">Mes autres caves</h2>
              {autres.map((a) => (
                <Lien key={a.slug} className="line" href={pageDeDepart(a.slug)}>
                  <span className="t">
                    <b>{a.caveNom}</b>
                    <span>{LIBELLES_ROLE[a.role]}</span>
                  </span>
                </Lien>
              ))}
            </section>
          )}
          {peutAcceder(cave.acces.role, "donnees") && (
            <section className="ec-card">
              <h2 className="ec-card-title">Mes données</h2>
              {FICHIERS.map((f) => (
                <div key={f.fichier} className="line">
                  <span className="t">
                    <b>{f.nom}</b>
                    <span>{f.aide}</span>
                  </span>
                  {/* Un `Lien` préchargerait le fichier et écrirait au journal sans clic. */}
                  <a className="ec-btn" href={`/cave/${slug}/compte/export?fichier=${f.fichier}`} aria-label={f.action} download>
                    <Icone icone={Download} />
                    Télécharger
                  </a>
                </div>
              ))}
              <p className="ec-help">Trois fichiers qui s&apos;ouvrent dans Excel. Réservations et Visiteurs contiennent des données personnelles : garde-les pour toi.</p>
            </section>
          )}
          {cave.demonstration && cave.acces.role === "proprietaire" && (
            <section className="ec-card">
              <h2 className="ec-card-title">Cave de démonstration</h2>
              <details>
                <summary className="line">
                  <span className="t">
                    <b>Remettre la démo à zéro</b>
                    <span>Efface les essais : offres, réservations, visiteurs, paiements, demandes et réglages reviennent à leur état de départ.</span>
                  </span>
                </summary>
                <form action={remettreDemoAction.bind(null, slug)} className="stack" style={{ padding: "0 var(--space-4, 16px) var(--space-4, 16px)" }}>
                  <p className="sum">{demoReglee().equipe.length > 1 ? "Claire, Pierre et Léa restent." : "Ton accès reste."} Les personnes ajoutées à l&apos;équipe sont retirées. Ça prend quelques secondes.</p>
                  <button type="submit" className="ec-btn ec-btn--block">
                    Oui, remettre à zéro
                  </button>
                  <AttenteEnvoi />
                </form>
              </details>
            </section>
          )}
          <Deconnexion />
        </section>
      </div>
      {q.fait === "demo" && <Toast texte="La démo est remise à zéro." />}
    </>
  );
}
