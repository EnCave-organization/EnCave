import { caveOu404 } from "../donnees";
import { Conversation } from "./conversation";

export const metadata = { title: "Assistant · EnCave" };

/** Une transcription, puis plusieurs recherches de l'IA. */
export const maxDuration = 120;

/** E6.7 et E6.8 — L'assistant du vigneron (maquette : assistant). `?micro=1` : arrivé par le micro du haut, il écoute. */
export default async function PageAssistant({ params, searchParams }: PageProps<"/cave/[slug]/assistant">) {
  const { slug } = await params;
  const q = await searchParams;
  const cave = await caveOu404(slug, "assistant");
  return (
    <>
      <div className="head">
        <div>
          <h1 className="title-page">Assistant</h1>
          <p className="sum">Écris ou parle comme à un collègue. Il connaît ton agenda, tes offres et tes visiteurs.</p>
        </div>
      </div>
      <Conversation slug={slug} membre={cave.acces.membreId} nom={cave.acces.nom} role={cave.acces.role} micro={q.micro === "1"} />
    </>
  );
}
