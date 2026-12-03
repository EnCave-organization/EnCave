import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { apercuMessage } from "@/db/notifications";
import { configEnvoi, libelleEnvoi } from "@/domaine/notifications/regles";
import { LIBELLES_LANGUE } from "@/domaine/offres/choix";
import { caveOu404 } from "../../../../donnees";

export const metadata = { title: "Message au visiteur · EnCave" };

const fmtHeure = new Intl.DateTimeFormat("fr-CH", { timeZone: "Europe/Zurich", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** E4.1 — Le message tel que le visiteur le reçoit, dans sa langue. */
export default async function PageMessage({ params }: PageProps<"/cave/[slug]/reservations/[id]/messages/[message]">) {
  const { slug, id, message } = await params;
  const cave = await caveOu404(slug, "reservations");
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
            {libelleEnvoi(m, configEnvoi(process.env), m.destinataire, (d) => fmtHeure.format(d))} · {LIBELLES_LANGUE[m.langue].toLowerCase()}
            {m.destinataire ? ` · à ${m.destinataire}` : ""}
          </p>
        </div>
      </div>
      <section className="ec-card apercu-message">
        <p className="quiet">De : {cave.nom}{cave.email ? `, réponses à ${cave.email}` : ""}</p>
        <iframe title={`Aperçu : ${m.sujet}`} srcDoc={m.html} sandbox="" className="apercu-cadre" />
      </section>
    </>
  );
}
