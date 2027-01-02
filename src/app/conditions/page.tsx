import Link from "next/link";
import { PageLegale } from "@/composants/page-legale";
import { FORMULES, GRATUITE_CONDITIONS, prixFondateur } from "@/lib/offre-commerciale";

export const metadata = { title: "Conditions d'utilisation · EnCave" };

const ouvertes = FORMULES.filter((f) => f.statut === "ouverte");
const PRIX = ouvertes.map((f) => `${f.nom}, ${f.prix} CHF par mois`).join(" ; ");
const PRIX_FONDATEURS = ouvertes.map((f) => `${prixFondateur(f.prix)} CHF`).join(" ou ");

/** Le contrat entre EnCave et la cave, accepté à l'inscription (D-099, D-159). Tout changement de fond : `src/lib/conditions.ts`. */
export default function PageConditions() {
  return (
    <PageLegale titre="Conditions d'utilisation" resume="Ce qui vaut entre EnCave et ta cave, à partir du moment où tu l'ouvres. Si nous avons signé un accord avec ta cave, il passe avant ce texte.">
      <h2 className="ec-card-title">Ce que fait EnCave</h2>
      <p>EnCave gère les réservations de ta cave : dégustations, visites, événements. Il te donne une page de réservation, un agenda, des messages pour tes visiteurs et un assistant qui prépare des réponses. Le contrat de la visite se fait entre toi et ton visiteur : EnCave n&apos;y participe pas.</p>

      <h2 className="ec-card-title">Ton compte</h2>
      <ul>
        <li>Tu ouvres une cave seulement si tu as le droit de la représenter. Nous pouvons le vérifier avant de publier ta page, et refuser ou suspendre une cave si ce n&apos;est pas le cas.</li>
        <li>On se connecte avec un code reçu par e-mail : protège ta boîte. Dis-nous tout de suite si quelqu&apos;un d&apos;autre a pu entrer.</li>
        <li>Tu choisis qui entre dans ta cave et avec quel rôle. Tu réponds de ce que ton équipe y fait.</li>
      </ul>

      <h2 className="ec-card-title">Ce qui reste à toi</h2>
      <ul>
        <li>Tes offres, tes prix, tes photos, tes textes et tes horaires : ils doivent être justes, et tu dois avoir le droit de les publier.</li>
        <li>Les réservations que tu confirmes, l&apos;accueil de tes visiteurs, et les règles de ton métier : autorisations, âge minimum pour l&apos;alcool, mentions légales de ta cave.</li>
        <li>Ce que tu envoies. L&apos;IA peut se tromper : relis une traduction, une offre ou une réponse avant de t&apos;en servir.</li>
      </ul>

      <h2 className="ec-card-title">Prix</h2>
      <ul>
        <li>{GRATUITE_CONDITIONS} Les trois mois partent du jour où ta cave ouvre ses réservations à ses visiteurs.</li>
        <li>Ensuite, tu paies le prix de ta formule, TVA comprise : {PRIX}. Rien n&apos;est facturé sans ton accord écrit.</li>
        <li>Chacune des cinq premières caves paie la moitié ({PRIX_FONDATEURS}), à vie tant que son abonnement n&apos;est pas interrompu.</li>
        <li>Si tu encaisses en ligne, l&apos;argent va directement à ta cave par Stripe, qui prend ses frais. EnCave ne prend pas de commission.</li>
      </ul>

      <h2 className="ec-card-title">Quand quelque chose ne marche pas</h2>
      <p>Nous corrigeons les pannes dès que possible, sans pouvoir garantir que le service soit toujours disponible. Garde chaque soir la liste du lendemain, sur papier ou sur ton téléphone.</p>

      <h2 className="ec-card-title">Les données de tes visiteurs</h2>
      <p>Elles sont à ta cave, qui en est responsable. EnCave les traite pour toi, et s&apos;engage à :</p>
      <ul>
        <li>s&apos;en servir seulement pour faire marcher ta cave, selon tes instructions, et les garder confidentielles ;</li>
        <li>les protéger, et te prévenir dès que possible si elles ont fui ou ont été perdues ;</li>
        <li>t&apos;aider quand un visiteur demande à les voir, à les corriger ou à les faire effacer ;</li>
        <li>
          travailler seulement avec les prestataires listés dans la <Link href="/confidentialite">politique de confidentialité</Link>, et t&apos;annoncer un nouveau prestataire 30 jours avant. Tu peux t&apos;y opposer, et partir si nous ne trouvons pas de solution.
        </li>
      </ul>

      <h2 className="ec-card-title">Arrêter</h2>
      <ul>
        <li>Tu peux arrêter quand tu veux, par e-mail. Si tu paies déjà un abonnement, le mois commencé reste dû, rien de plus.</li>
        <li>Nous pouvons arrêter aussi, en te prévenant 30 jours avant. En cas d&apos;abus grave ou de fraude, nous pouvons suspendre ta cave tout de suite.</li>
        <li>Dans les 10 jours qui suivent ta demande, tu reçois un fichier avec tes offres, tes réservations et tes visiteurs. Nous effaçons ensuite tes données sous 30 jours, sauf celles que la loi oblige à garder. Les copies de sauvegarde disparaissent 30 jours plus tard.</li>
      </ul>

      <h2 className="ec-card-title">Responsabilité</h2>
      <p>EnCave répond des dommages causés intentionnellement ou par une faute grave. Pour le reste, dans les limites de la loi, EnCave ne répond pas des pertes indirectes, comme une vente manquée, ni des pannes de ses prestataires.</p>

      <h2 className="ec-card-title">Si ce texte change</h2>
      <p>Nous t&apos;écrivons 30 jours avant. Si le changement ne te convient pas, tu peux arrêter avant qu&apos;il s&apos;applique.</p>

      <h2 className="ec-card-title">Droit applicable</h2>
      <p>Le droit suisse s&apos;applique. Parlons-nous d&apos;abord : sans accord, les tribunaux du siège d&apos;EnCave, en Valais, sont compétents, sauf si la loi en désigne d&apos;autres.</p>
    </PageLegale>
  );
}
