import { Suspense } from "react";
import { MemoireVisiteur } from "../memoire-visiteur";

/** Les pages du visiteur (E4.3) : lues à la demande, derrière un Suspense comme l'application de la cave. */
export default function LayoutVisiteur({ children }: LayoutProps<"/v">) {
  return <MemoireVisiteur><Suspense fallback={<main className="visiteur" aria-busy="true" />}>{children}</Suspense></MemoireVisiteur>;
}
