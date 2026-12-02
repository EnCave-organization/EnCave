/** Icônes lucide, réglées comme le demande le design system : trait 1,75, bouts ronds. */
import type { LucideIcon } from "lucide-react";

export function Icone({ icone: I, taille = 18, nom }: { icone: LucideIcon; taille?: number; nom?: string }) {
  return (
    <I
      className="ec-icon"
      width={taille}
      height={taille}
      strokeWidth={1.75}
      aria-hidden={nom ? undefined : true}
      aria-label={nom}
      role={nom ? "img" : undefined}
    />
  );
}
