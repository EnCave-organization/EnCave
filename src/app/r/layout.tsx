import { Suspense } from "react";
import { MemoireVisiteur } from "../memoire-visiteur";

/** E5 — Le module de réservation et la page hébergée : lus à la demande, derrière un Suspense comme les pages du visiteur. */
export default function LayoutModule({ children }: LayoutProps<"/r">) {
  return <MemoireVisiteur><Suspense fallback={<main className="hpage" aria-busy="true" />}>{children}</Suspense></MemoireVisiteur>;
}
