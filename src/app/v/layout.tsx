import { Suspense } from "react";

/** Les pages du visiteur (E4.3) : lues à la demande, derrière un Suspense comme l'application de la cave. */
export default function LayoutVisiteur({ children }: LayoutProps<"/v">) {
  return <Suspense fallback={<main className="visiteur" aria-busy="true" />}>{children}</Suspense>;
}
