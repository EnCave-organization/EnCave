import { Suspense } from "react";

/** La validation des caves (D-125) : lue à la demande (cookies), derrière un Suspense, comme la connexion. */
export default function LayoutValider({ children }: LayoutProps<"/valider">) {
  return <Suspense fallback={<main className="connexion" aria-busy="true" />}>{children}</Suspense>;
}
