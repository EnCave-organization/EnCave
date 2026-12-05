import { Suspense } from "react";

/** Les premiers pas d'une cave (D-099) : lus à la demande (cookies), derrière un Suspense, comme l'inscription. */
export default function LayoutPremiersPas({ children }: LayoutProps<"/premiers-pas">) {
  return <Suspense fallback={<main className="connexion" aria-busy="true" />}>{children}</Suspense>;
}
