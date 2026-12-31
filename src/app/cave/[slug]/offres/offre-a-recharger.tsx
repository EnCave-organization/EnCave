import { ARecharger } from "@/composants/a-recharger";

export function OffreARecharger({ adresse, apresCoupure }: { adresse: string; apresCoupure?: boolean }) {
  return (
    <ARecharger adresse={adresse} bouton="Recharger l'offre" apresCoupure={apresCoupure}>
      Cette offre a été modifiée entre-temps, dans un autre onglet ou par quelqu&apos;un d&apos;autre. Note ce que tu viens de changer
      ici, puis recharge-la : tu repartiras de la dernière version.
    </ARecharger>
  );
}
