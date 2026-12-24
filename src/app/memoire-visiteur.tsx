"use client";

import { createContext, useCallback, useContext, useRef, useState, type ComponentPropsWithoutRef, type ReactNode, type RefCallback } from "react";

type Saisie = { adresse: string; champs: Map<string, string> };
type Apparence = {
  langue?: string;
  bouton?: { backgroundColor: string; color: string };
};
export const Memoire = createContext<Apparence & {
  page: RefCallback<HTMLElement>;
} | null>(null);

/** Le layout reste monté pendant l'erreur. Rien n'est écrit dans le stockage du navigateur. */
export function MemoireVisiteur({ children }: { children: ReactNode }) {
  const [apparence, noterApparence] = useState<Apparence>({});
  const saisie = useRef<Saisie | null>(null);
  const page = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    const backgroundColor = element.style.getPropertyValue("--mod");
    const color = element.style.getPropertyValue("--mod-ink");
    noterApparence({ langue: element.lang, bouton: backgroundColor && color ? { backgroundColor, color } : undefined });
    // Les étapes changent les paramètres de l'adresse, une autre cave change le chemin.
    const chemin = location.pathname;
    const champs = () => element.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      ".mod-form :is([name=nom], [name=email], [name=telephone], [name=remarques])",
    );
    if (saisie.current?.adresse === location.href) {
      for (const champ of champs()) champ.value = saisie.current.champs.get(champ.name) ?? champ.value;
    }
    saisie.current = null;
    return () => {
      if (location.pathname !== chemin) return;
      const actuels = champs();
      if (actuels.length) saisie.current = { adresse: location.href, champs: new Map(Array.from(actuels, (c) => [c.name, c.value])) };
    };
  }, []);
  return <Memoire value={{ ...apparence, page }}>{children}</Memoire>;
}

export function PageVisiteur(props: ComponentPropsWithoutRef<"main">) {
  const memoire = useContext(Memoire);
  return <main ref={memoire?.page} {...props} />;
}
