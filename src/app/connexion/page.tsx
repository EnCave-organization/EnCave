import { EcranEntrer } from "./ecran-entrer";

export const metadata = { title: "Se connecter · EnCave" };

/** Se connecter : le même écran que l'inscription (D-099). */
export default async function PageConnexion({ searchParams }: PageProps<"/connexion">) {
  return <EcranEntrer depuis="connexion" q={await searchParams} />;
}
