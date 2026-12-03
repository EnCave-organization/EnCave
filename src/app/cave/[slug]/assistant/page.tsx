import { caveOu404 } from "../donnees";
import { Conversation } from "./conversation";

export const metadata = { title: "Assistant · EnCave" };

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
          <p className="sum">Écris ou parle comme à un collègue : qui vient, combien de places, inscrire, bloquer.</p>
        </div>
      </div>
      <Conversation slug={slug} prenom={cave.acces.nom.split(" ")[0]} micro={q.micro === "1"} />
    </>
  );
}
