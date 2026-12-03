import { caveOu404 } from "../donnees";
import { Boite } from "./boite";

export const metadata = { title: "Demandes · EnCave" };

/** E6.9 — La boîte de réception (maquette : demandes). */
export default async function PageDemandes({ params, searchParams }: PageProps<"/cave/[slug]/demandes">) {
  const { slug } = await params;
  const cave = await caveOu404(slug, "demandes");
  return <Boite cave={cave} q={await searchParams} />;
}
