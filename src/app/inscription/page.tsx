import { EcranEntrer } from "@/app/connexion/ecran-entrer";

export const metadata = { title: "Ouvrir ma cave · EnCave", robots: { index: false } };

/** Ouvrir ma cave : une adresse e-mail, puis le code. Le même écran que la connexion (D-099). */
export default async function PageInscription({ searchParams }: PageProps<"/inscription">) {
  return <EcranEntrer depuis="inscription" q={await searchParams} />;
}
