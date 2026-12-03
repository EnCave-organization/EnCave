import { Suspense } from "react";

/** La connexion des caves (D-075) : lue à la demande (cookies), derrière un Suspense. */
export default function LayoutConnexion({ children }: LayoutProps<"/connexion">) {
  return <Suspense fallback={<main className="connexion" aria-busy="true" />}>{children}</Suspense>;
}
