import { Suspense } from "react";

/** L'inscription des caves (D-099) : lue à la demande (cookies), derrière un Suspense, comme la connexion. */
export default function LayoutInscription({ children }: LayoutProps<"/inscription">) {
  return <Suspense fallback={<main className="connexion" aria-busy="true" />}>{children}</Suspense>;
}
