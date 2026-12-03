"use client";
/**
 * E1.8 — Enregistrer un message vocal dans le navigateur, ou choisir un message déjà enregistré.
 * À l'arrêt, le message part tout de suite : l'IA remplit la fiche, la cave relit.
 */
import { useEffect, useRef, useState, useTransition } from "react";
import { Mic, Square } from "lucide-react";
import { Icone } from "@/composants/icones";
import { REGLES_DICTEE, verifierEnregistrement } from "@/domaine/offres/dictee";
import { dicter } from "../actions";

type Etat = "pret" | "ecoute" | "envoi";

/** Le premier format que le navigateur sait enregistrer parmi ceux que l'IA sait lire. */
function formatEnregistrement(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  const types = Object.keys(REGLES_DICTEE.formats).flatMap((t) => (t === "audio/webm" ? [`${t};codecs=opus`, t] : [t]));
  return types.find((t) => MediaRecorder.isTypeSupported(t));
}

const minutesSecondes = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function Dictaphone({ slug }: { slug: string }) {
  const [etat, setEtat] = useState<Etat>("pret");
  const [erreur, setErreur] = useState<string | null>(null);
  const [secondes, setSecondes] = useState(0);
  const [, demarrer] = useTransition();
  const enregistreur = useRef<MediaRecorder | null>(null);
  const minuterie = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(
    () => () => {
      if (minuterie.current) clearInterval(minuterie.current);
      enregistreur.current?.stream.getTracks().forEach((p) => p.stop());
    },
    [],
  );

  function envoyer(audio: Blob, nom: string) {
    // Même contrôle que le serveur, avant l'envoi : un fichier trop lourd serait refusé sans explication.
    const refus = verifierEnregistrement({ type: audio.type, taille: audio.size });
    if (refus) {
      setErreur(refus);
      setEtat("pret");
      return;
    }
    setEtat("envoi");
    setErreur(null);
    demarrer(async () => {
      const fd = new FormData();
      fd.append("audio", audio, nom);
      const r = await dicter(slug, fd);
      if (r?.erreur) {
        setErreur(r.erreur);
        setEtat("pret");
      }
    });
  }

  async function commencer() {
    setErreur(null);
    const type = formatEnregistrement();
    if (!type || !navigator.mediaDevices) {
      setErreur("Ce navigateur ne sait pas enregistrer. Choisis plutôt un message vocal déjà enregistré.");
      return;
    }
    let flux: MediaStream;
    try {
      flux = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setErreur("Le micro n'est pas autorisé. Autorise-le dans les réglages du navigateur, puis réessaie.");
      return;
    }
    const morceaux: Blob[] = [];
    const r = new MediaRecorder(flux, { mimeType: type, audioBitsPerSecond: REGLES_DICTEE.debitAudioBitsParSeconde });
    r.ondataavailable = (ev) => morceaux.push(ev.data);
    r.onstop = () => {
      flux.getTracks().forEach((p) => p.stop());
      if (minuterie.current) clearInterval(minuterie.current);
      envoyer(new Blob(morceaux, { type: r.mimeType || type }), "dictee");
    };
    enregistreur.current = r;
    r.start();
    const debut = Date.now();
    setSecondes(0);
    setEtat("ecoute");
    minuterie.current = setInterval(() => {
      const ecoulees = Math.floor((Date.now() - debut) / 1000);
      setSecondes(ecoulees);
      if (ecoulees >= REGLES_DICTEE.dureeMaxSecondes && r.state === "recording") r.stop();
    }, 1000);
  }

  const arreter = () => enregistreur.current?.state === "recording" && enregistreur.current.stop();

  return (
    <section className="ec-card">
      <div className="rec" data-state={etat === "ecoute" ? "live" : "idle"}>
        {etat !== "envoi" && (
          <button
            type="button"
            className="rec-btn"
            onClick={etat === "ecoute" ? arreter : commencer}
            aria-label={etat === "ecoute" ? "Arrêter et envoyer" : "Commencer à parler"}
          >
            <Icone icone={etat === "ecoute" ? Square : Mic} />
          </button>
        )}
        {etat === "pret" && <p className="rec-idle muted">Appuie pour parler. {REGLES_DICTEE.dureeMaxSecondes / 60} minutes au plus.</p>}
        {etat === "ecoute" && (
          <p className="rec-live" role="status">
            <span className="wave" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
            Je t&apos;écoute. Appuie pour arrêter. <span className="rec-time">{minutesSecondes(secondes)}</span>
          </p>
        )}
        {etat === "envoi" && (
          <p role="status" className="muted">
            L&apos;IA écoute et remplit la fiche…
          </p>
        )}
        {erreur && (
          <p className="ec-help" role="alert">
            {erreur}
          </p>
        )}
      </div>
      {etat === "pret" && (
        <label className="ec-field" style={{ marginTop: "var(--space-6)" }}>
          <span className="ec-label">Ou choisis un message vocal déjà enregistré</span>
          <input
            className="ec-input"
            type="file"
            accept="audio/*"
            onChange={(ev) => {
              const f = ev.currentTarget.files?.[0];
              if (f) envoyer(f, f.name);
            }}
          />
        </label>
      )}
    </section>
  );
}
