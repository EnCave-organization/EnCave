import { caveOu404 } from "../../donnees";
import { Boite } from "../boite";

export const metadata = { title: "Demande · EnCave" };

/** E6.5 — Une demande ouverte, à côté de la liste (sur téléphone : seule). */
export default async function PageDemande({ params, searchParams }: PageProps<"/cave/[slug]/demandes/[id]">) {
  const { slug, id } = await params;
  const cave = await caveOu404(slug, "demandes");
  return <Boite cave={cave} id={id} q={await searchParams} />;
}
