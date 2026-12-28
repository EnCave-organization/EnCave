"use client";
/**
 * Plus de bulles d'erreur du navigateur (retour de Sam, 4.12.2026, côté cave et côté visiteur).
 * Les attributs `required`, `min`, `max`, `type=email` restent : le clavier du téléphone et le serveur
 * s'en servent. Mais quand un champ ne va pas, c'est un message sous le champ qui parle, dans la langue
 * de la page, et le curseur va au premier champ à corriger. Le serveur revalide toujours.
 */
import { useEffect } from "react";

type Langue = "fr" | "de" | "en";
type Champ = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

const TEXTES: Record<Langue, { manque: string; choix: string; email: string; url: string; min: (v: string) => string; max: (v: string) => string; format: string }> = {
  fr: {
    manque: "Ce champ est à remplir.",
    choix: "Fais un choix.",
    email: "Cette adresse e-mail a l'air incomplète.",
    url: "Colle une adresse complète, qui commence par https://",
    min: (v) => `Au moins ${v}.`,
    max: (v) => `Au plus ${v}.`,
    format: "Vérifie ce qui est écrit ici.",
  },
  de: {
    manque: "Bitte füllen Sie dieses Feld aus.",
    choix: "Bitte treffen Sie eine Auswahl.",
    email: "Diese E-Mail-Adresse scheint unvollständig.",
    url: "Bitte eine vollständige Adresse mit https:// eingeben.",
    min: (v) => `Mindestens ${v}.`,
    max: (v) => `Höchstens ${v}.`,
    format: "Bitte prüfen Sie diese Angabe.",
  },
  en: {
    manque: "Please fill in this field.",
    choix: "Please choose an option.",
    email: "This email address looks incomplete.",
    url: "Please enter a full address starting with https://",
    min: (v) => `At least ${v}.`,
    max: (v) => `At most ${v}.`,
    format: "Please check this entry.",
  },
};

function langueDe(el: Element): Langue {
  const l = (el.closest("[lang]")?.getAttribute("lang") ?? "fr").slice(0, 2);
  return l === "de" || l === "en" ? l : "fr";
}

export function messageChamp(c: Champ): string {
  const T = TEXTES[langueDe(c)];
  const v = c.validity;
  // Un message posé par l'écran (setCustomValidity) est déjà écrit pour la cave.
  if (v.customError) return c.validationMessage;
  if (v.valueMissing) return c.type === "radio" ? T.choix : T.manque;
  if (v.typeMismatch) return c.type === "email" ? T.email : c.type === "url" ? T.url : T.format;
  if (v.rangeUnderflow && "min" in c) return T.min(c.min);
  if (v.rangeOverflow && "max" in c) return T.max(c.max);
  return T.format;
}

/** Le message se place sous le champ, dans son bloc `.ec-field` (ou son label). */
function bloc(c: Champ): Element {
  if (c.type === "radio" || c.type === "checkbox") return c.closest("fieldset, .ec-field, .chips") ?? c.parentElement ?? c;
  return c.closest(".ec-field, .mod-field, label") ?? c.parentElement ?? c;
}

function retirer(c: Champ) {
  // Un groupe de radios se nettoie en entier : chaque radio portait l'erreur.
  const groupe =
    c.type === "radio" && c.form && c.name
      ? [...c.form.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${CSS.escape(c.name)}"]`)]
      : [c];
  for (const g of groupe) {
    g.removeAttribute("aria-invalid");
    g.removeAttribute("aria-describedby");
  }
  const b = bloc(c);
  b.classList.remove("is-error");
  b.querySelector(":scope > .ec-erreur-champ[data-douce]")?.remove();
}

function montrer(c: Champ) {
  const b = bloc(c);
  let m = b.querySelector<HTMLElement>(":scope > .ec-erreur-champ[data-douce]");
  if (!m) {
    m = document.createElement("span");
    m.className = "ec-erreur-champ";
    m.dataset.douce = "";
    m.setAttribute("role", "alert");
    m.id = `erreur-${c.name || Math.random().toString(36).slice(2)}-${Date.now()}`;
    b.append(m);
  }
  m.textContent = messageChamp(c);
  b.classList.add("is-error");
  c.setAttribute("aria-invalid", "true");
  c.setAttribute("aria-describedby", m.id);
}

let dernierEnvoi = 0;

export function ValidationDouce() {
  useEffect(() => {
    const invalide = (e: Event) => {
      const c = e.target as Champ;
      if (!("validity" in c)) return;
      e.preventDefault();
      montrer(c);
      // Le premier champ en erreur d'un envoi reçoit le curseur.
      const maintenant = Date.now();
      if (maintenant - dernierEnvoi > 300) {
        dernierEnvoi = maintenant;
        c.focus({ preventScroll: true });
        c.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    };
    const corrige = (e: Event) => {
      const c = e.target as Champ;
      if (c.getAttribute?.("aria-invalid") !== "true" || !("validity" in c)) return;
      if (c.validity.valid) retirer(c);
      else montrer(c);
    };
    document.addEventListener("invalid", invalide, true);
    document.addEventListener("input", corrige, true);
    document.addEventListener("change", corrige, true);
    return () => {
      document.removeEventListener("invalid", invalide, true);
      document.removeEventListener("input", corrige, true);
      document.removeEventListener("change", corrige, true);
    };
  }, []);
  return null;
}
