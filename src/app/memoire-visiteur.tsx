"use client";

import { createContext, useCallback, useContext, useRef, useState, type ComponentPropsWithoutRef, type ReactNode, type RefCallback } from "react";

type Saisie = { adresse: string; champs: Map<string, string> };
export const Memoire = createContext<{
  langue?: string;
  page: RefCallback<HTMLElement>;
} | null>(null);

/** Le layout reste monté pendant l'erreur. Rien n'est écrit dans le stockage du navigateur. */
export function MemoireVisiteur({ children }: { children: ReactNode }) {
  const [langue, noterLangue] = useState<string>();
  const saisie = useRef<Saisie | null>(null);
  const page = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    noterLangue(element.lang);
    const adresse = location.href;
    const champs = element.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      ".mod-form :is([name=nom], [name=email], [name=telephone], [name=remarques])",
    );
    if (saisie.current?.adresse === adresse) {
      for (const champ of champs) champ.value = saisie.current.champs.get(champ.name) ?? champ.value;
    }
    saisie.current = null;
    return () => {
      if (champs.length) saisie.current = { adresse, champs: new Map(Array.from(champs, (c) => [c.name, c.value])) };
    };
  }, []);
  return <Memoire value={{ langue, page }}>{children}</Memoire>;
}

export function PageVisiteur(props: ComponentPropsWithoutRef<"main">) {
  const memoire = useContext(Memoire);
  return <main ref={memoire?.page} {...props} />;
}
