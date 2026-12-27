import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { emailConnecte } from "@/app/acces";
import { seDeconnecter } from "@/app/connexion/actions";
import { Icone } from "@/composants/icones";
import { dernierRetrait } from "@/db/connexion";
import { FormulaireOuvrir } from "./formulaire";
import { Logo } from "@/composants/logo";

export const metadata = { title: "Ouvrir ma cave · EnCave", robots: { index: false } };

/** Une sortie qui marche toujours : elle ferme la session de cet appareil et ramène à l'écran de connexion. */
function BoutonChangerAdresse({ classe, children }: { classe: string; children: React.ReactNode }) {
  return (
    <form action={seDeconnecter} className="inscription-sortie">
      <button type="submit" className={classe}>
        {children}
      </button>
    </form>
  );
}

/**
 * Ouvrir ma cave : l'adresse est confirmée par un code, la cave se retrouve dans le registre ou se saisit à la main (D-099).
 * Si l'adresse a été retirée d'une équipe (2.6), on le dit ici, après le code : avant le code, cela dirait à n'importe qui
 * qui a travaillé dans quelle cave.
 */
export default async function PageOuvrirMaCave({ searchParams }: PageProps<"/inscription/cave">) {
  const email = await emailConnecte();
  if (!email) redirect("/inscription");
  const q = await searchParams;
  const retrait = q.ouvrir === "1" ? null : await dernierRetrait(email);

  if (retrait) {
    return (
      <main className="connexion inscription">
        <div className="connexion-boite">
          <p className="mark"><Logo complet /></p>
          <p className="eyebrow">Accès retiré</p>
          <h1 className="title-page">Tu as été retiré de l&apos;équipe de {retrait.caveNom}</h1>
          <p className="sum">
            <b>{email}</b> n&apos;a plus accès à cette cave. Si c&apos;est une erreur, demande à un propriétaire de t&apos;ajouter de nouveau (Réglages, Équipe).
          </p>
          <BoutonChangerAdresse classe="ec-btn ec-btn--primary ec-btn--block">
            Retour à la connexion
            <Icone icone={ArrowRight} />
          </BoutonChangerAdresse>
          <p className="quiet">
            Tu as ta propre cave à ouvrir ?{" "}
            <a className="ec-btn--lien" href="/inscription/cave?ouvrir=1">
              Ouvrir ma cave
            </a>
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="connexion inscription">
      <div className="connexion-boite">
        <p className="mark"><Logo complet /></p>
        <p className="eyebrow">Ouvrir ma cave</p>
        <h1 className="title-page">Bienvenue. Retrouve ta cave</h1>
        <p className="sum">
          <b>{email}</b> est confirmée et n&apos;a pas encore de cave. Cherche la tienne par nom ou par commune, on remplit le reste.
        </p>
        <BoutonChangerAdresse classe="ec-btn--lien">Pas la bonne adresse ? Changer d&apos;adresse</BoutonChangerAdresse>
        <FormulaireOuvrir />
      </div>
    </main>
  );
}
