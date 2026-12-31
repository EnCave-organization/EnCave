"use client";
/** E7.6 — Combien de visiteurs sans réservation, et s'ils dépassent les places du créneau : la cave le sait avant d'ajouter, rien n'est bloqué. */
import { useState } from "react";
import { phraseDepassement, REGLES_SUIVI } from "@/domaine/jour/regles";

export function Combien({ places, depart }: { places: { prises: number; capacite: number } | null; depart: number }) {
  const [nombre, setNombre] = useState(String(depart));
  const phrase = places && phraseDepassement(places, Number(nombre));
  return (
    <div className="ec-field">
      <label className="ec-field">
        <span className="ec-label">Combien de personnes</span>
        <input className="ec-input num" name="personnes" type="number" inputMode="numeric" min={REGLES_SUIVI.sansReservationMin} max={REGLES_SUIVI.sansReservationMax} value={nombre} onChange={(e) => setNombre(e.target.value)} required />
      </label>
      <p className="quiet" role="status">{phrase}</p>
    </div>
  );
}
