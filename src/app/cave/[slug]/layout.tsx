import { Suspense } from "react";
import { Coquille } from "./coquille";

/** La structure de l'application d'une cave : barre latérale sur ordinateur, onglets sur téléphone (D-048). */
export default function LayoutCave({ children, params }: LayoutProps<"/cave/[slug]">) {
  return (
    <div className="frame">
      <Suspense fallback={<div className="app" aria-busy="true" />}>
        <Coquille params={params}>{children}</Coquille>
      </Suspense>
    </div>
  );
}
