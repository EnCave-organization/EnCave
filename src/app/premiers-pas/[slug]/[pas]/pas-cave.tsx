import type { Cave } from "@/db/offres";
import { TITRES_PAS } from "@/domaine/inscription/choix";
import { Logo } from "@/app/cave/[slug]/reglages/site/logo";
import { Barre } from "./barre";
import { FormulaireCave } from "./formulaire-cave";

/** Pas 1 : le logo, les langues parlées à l'accueil, les jours d'ouverture, l'adresse et le téléphone de la cave. */
export function PasCave({ cave }: { cave: Cave }) {
  return (
    <>
      <Barre pas="cave" />
      <h1 className="title-page">{TITRES_PAS.cave.titre}</h1>
      <p className="sum">{TITRES_PAS.cave.phrase}</p>
      <Logo slug={cave.slug} url={cave.logoUrl} />
      <FormulaireCave
        slug={cave.slug}
        depart={{ langues: cave.langues, jours: (cave.joursOuverture ?? []).map(String), adresse: cave.adresse, telephone: cave.telephone ?? "" }}
      />
    </>
  );
}
