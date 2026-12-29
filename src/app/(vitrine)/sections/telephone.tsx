import Image from "next/image";
import type { CSSProperties } from "react";

/** Un vrai écran d'EnCave (cave inventée) dans un téléphone. `decalage` : la part de l'image déjà défilée, en %. */
export function Telephone({ src, hauteur, alt, decalage = 0, immediat }: { src: string; hauteur: number; alt: string; decalage?: number; immediat?: boolean }) {
  return (
    <div className="tel">
      <div className="v-ecran" style={{ "--defile": `-${decalage}%` } as CSSProperties}>
        <Image src={src} alt={alt} width={780} height={hauteur} sizes="320px" loading={immediat ? "eager" : "lazy"} />
      </div>
    </div>
  );
}
