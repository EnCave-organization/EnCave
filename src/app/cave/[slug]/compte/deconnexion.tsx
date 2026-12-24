"use client";

import { seDeconnecter } from "@/app/connexion/actions";
import { effacerCreations } from "../offres/reprise";

export function Deconnexion() {
  return (
    <form action={seDeconnecter} onSubmit={effacerCreations}>
      <button type="submit" className="ec-btn ec-btn--block">Se déconnecter</button>
    </form>
  );
}
