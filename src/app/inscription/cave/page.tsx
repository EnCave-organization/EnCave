import { redirect } from "next/navigation";
import { emailConnecte } from "@/app/acces";
import { FormulaireOuvrir } from "./formulaire";

export const metadata = { title: "Ouvrir ma cave · EnCave", robots: { index: false } };

/** Ouvrir ma cave : l'adresse est confirmée par un code, la cave se retrouve dans le registre ou se saisit à la main (D-099). */
export default async function PageOuvrirMaCave() {
  const email = await emailConnecte();
  if (!email) redirect("/inscription");
  return (
    <main className="connexion inscription">
      <div className="connexion-boite">
        <p className="mark">EnCave</p>
        <p className="eyebrow">Ouvrir ma cave</p>
        <h1 className="title-page">Bienvenue. Retrouve ta cave</h1>
        <p className="sum">
          <b>{email}</b> est confirmée et n&apos;a pas encore de cave. Cherche la tienne par nom ou par commune, on remplit le reste.{" "}
          <a className="ec-btn--lien" href="/inscription?changer=1">
            Pas la bonne adresse ?
          </a>
        </p>
        <FormulaireOuvrir />
      </div>
    </main>
  );
}
