"use client";
/**
 * Le code reçu par e-mail, en 6 cases (D-099, maquette « Code à 6 cases ») : le curseur avance seul,
 * le collage et le remplissage automatique du téléphone (`one-time-code`) répartissent les chiffres,
 * l'envoi part tout seul au 6e chiffre. Le champ caché `code` porte la valeur au serveur.
 * L'erreur se lit sous les cases et dans leur couleur, pas dans une alerte du navigateur.
 */
import { useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { CODE_CHIFFRES } from "@/domaine/connexion/choix";

export function SaisieCode({ erreur, nom = "code", libelle = "Code reçu" }: { erreur?: string; nom?: string; libelle?: string }) {
  const [chiffres, setChiffres] = useState<string[]>(() => Array(CODE_CHIFFRES).fill(""));
  const cases = useRef<(HTMLInputElement | null)[]>([]);
  const champ = useRef<HTMLInputElement>(null);
  const [aErreur, setAErreur] = useState(!!erreur);

  function ecrire(depuis: number, brut: string) {
    const lus = brut.replace(/\D/g, "").slice(0, CODE_CHIFFRES - depuis).split("");
    if (!lus.length) {
      setChiffres((c) => c.map((x, i) => (i === depuis ? "" : x)));
      return;
    }
    const suite = chiffres.map((x, i) => (i >= depuis && i < depuis + lus.length ? lus[i - depuis] : x));
    setChiffres(suite);
    setAErreur(false);
    const prochain = Math.min(depuis + lus.length, CODE_CHIFFRES - 1);
    cases.current[prochain]?.focus();
    if (suite.every(Boolean)) {
      // Le champ caché prend sa valeur avant l'envoi.
      if (champ.current) champ.current.value = suite.join("");
      champ.current?.form?.requestSubmit();
    }
  }

  function toucher(i: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !chiffres[i] && i > 0) {
      e.preventDefault();
      setChiffres((c) => c.map((x, k) => (k === i - 1 ? "" : x)));
      cases.current[i - 1]?.focus();
    } else if (e.key === "ArrowLeft" && i > 0) cases.current[i - 1]?.focus();
    else if (e.key === "ArrowRight" && i < CODE_CHIFFRES - 1) cases.current[i + 1]?.focus();
  }

  function coller(i: number, e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    ecrire(i, e.clipboardData.getData("text"));
  }

  const idErreur = "saisie-code-erreur";
  return (
    <div className={`ec-field saisie-code${aErreur && erreur ? " is-error" : ""}`}>
      <span className="ec-label" id="saisie-code-libelle">
        {libelle}
      </span>
      <div className="saisie-code-cases" role="group" aria-labelledby="saisie-code-libelle">
        {chiffres.map((c, i) => (
          <input
            key={i}
            ref={(el) => {
              cases.current[i] = el;
            }}
            className="ec-input saisie-code-case"
            value={c}
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            autoFocus={i === 0}
            aria-label={`Chiffre ${i + 1} sur ${CODE_CHIFFRES}`}
            aria-invalid={aErreur && !!erreur}
            aria-describedby={aErreur && erreur ? idErreur : undefined}
            onChange={(e) => ecrire(i, e.target.value)}
            onKeyDown={(e) => toucher(i, e)}
            onPaste={(e) => coller(i, e)}
            onFocus={(e) => e.target.select()}
          />
        ))}
      </div>
      <input ref={champ} type="hidden" name={nom} value={chiffres.join("")} readOnly />
      {aErreur && erreur && (
        <span className="ec-help saisie-code-erreur" id={idErreur} role="alert">
          {erreur}
        </span>
      )}
    </div>
  );
}
