import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { apercuMessage } from "@/db/notifications";
import { configEnvoi, configPourCave, libelleEnvoi } from "@/domaine/notifications/regles";
import { LIBELLES_LANGUE } from "@/domaine/offres/choix";
import { caveOu404 } from "../../../../donnees";
import { FORMAT_INSTANT } from "@/domaine/offres/format";

export const metadata = { title: "Message au visiteur · EnCave" };

/** Les liens du message s'ouvrent hors du cadre : le premier `<base target>` du document compte. */
function dansUnOnglet(html: string) {
  const base = '<base target="_blank">';
  return /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (h) => h + base) : base + html;
}

/** E4.1 — Le message tel que le visiteur le reçoit, dans sa langue. */
export default async function PageMessage({ params }: PageProps<"/cave/[slug]/reservations/[id]/messages/[message]">) {
  const { slug, id, message } = await params;
  const cave = await caveOu404(slug, "gerer_reservations");
  const m = await apercuMessage(cave, message);
  if (!m) notFound();
  return (
    <>
      <Lien className="backlink" href={`/cave/${slug}/reservations/${id}`}>
        <Icone icone={ChevronLeft} />
        Réservation
      </Lien>
      <div className="head">
        <div>
          <h1 className="title-page">{m.sujet}</h1>
          <p className="sum">
            {cave.validation !== "validee" && m.etat === "a_envoyer" ? "En attente de validation de la cave" : libelleEnvoi(m, configPourCave(configEnvoi(process.env), cave.demonstration), m.destinataire, (d) => FORMAT_INSTANT.format(d))} · {LIBELLES_LANGUE[m.langue].toLowerCase()}
            {m.destinataire ? ` · à ${m.destinataire}` : ""}
          </p>
        </div>
      </div>
      <section className="ec-card apercu-message">
        <p className="quiet">De : {cave.nom}{cave.email ? `, réponses à ${cave.email}` : ""}</p>
        {/* Retour de Sam (4.12.2026) : un lien touché dans l'aperçu ouvrait une page grise dans le cadre.
            Les liens s'ouvrent maintenant dans un nouvel onglet, comme dans une boîte e-mail. */}
        <iframe
          title={`Aperçu : ${m.sujet}`}
          srcDoc={dansUnOnglet(m.html)}
          sandbox="allow-popups allow-popups-to-escape-sandbox"
          className="apercu-cadre"
        />
      </section>
    </>
  );
}
