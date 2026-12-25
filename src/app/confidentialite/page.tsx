import Link from "next/link";
import { PageLegale } from "@/composants/page-legale";
import { SESSION_JOURS } from "@/domaine/connexion/choix";
import { EDITEUR } from "@/lib/editeur";

export const metadata = { title: "Politique de confidentialité · EnCave" };

/** Qui reçoit des données, pour quoi, et où (docs/technique/architecture.md, « Données et nLPD »). Un nouveau prestataire s'annonce 30 jours avant. */
const PRESTATAIRES = [
  { nom: "Vercel", role: "héberge l'application et les photos", ou: "Francfort, société américaine" },
  { nom: "Neon", role: "héberge la base de données", ou: "Francfort, société américaine" },
  { nom: "Brevo", role: "envoie les e-mails", ou: "Union européenne, société française" },
  { nom: "OpenRouter et les modèles d'IA qu'il appelle, dont Mistral", role: "traduit, transcrit une dictée ou un message vocal, lit une demande et répond dans l'assistant", ou: "traitement en Europe, sans conservation, OpenRouter est une société américaine" },
  { nom: "GitHub", role: "fait chaque nuit la copie de sauvegarde et l'essaie sur une de ses machines, puis la garde chiffrée", ou: "États-Unis possible, société américaine" },
  { nom: "Google (Gmail)", role: "reçoit les e-mails que tu nous écris", ou: "Europe et États-Unis" },
  { nom: "Anthropic (Claude)", role: "aide à entretenir EnCave et peut lire des données quand il faut les corriger, les remettre ou les effacer", ou: "États-Unis possible, société américaine" },
  { nom: "Stripe", role: "encaisse, si la cave propose le paiement en ligne", ou: "Europe et États-Unis" },
  { nom: "Meta (WhatsApp)", role: "transmet les messages, si la cave relie son WhatsApp", ou: "Europe et États-Unis" },
];

export default function PageConfidentialite() {
  return (
    <PageLegale titre="Politique de confidentialité" resume="Quelles données passent par EnCave, pourquoi, qui les voit, et comment les faire corriger ou effacer.">
      <h2 className="ec-card-title">Qui est responsable</h2>
      <ul>
        <li>EnCave est responsable des données de ses clients : le compte de la cave et de son équipe.</li>
        <li>Pour une réservation, c&apos;est la cave qui est responsable. EnCave traite les données pour elle. Si tu as réservé dans une cave, écris-lui d&apos;abord ; tu peux aussi nous écrire, nous lui transmettons ta demande.</li>
      </ul>

      <h2 className="ec-card-title">Les données et leur usage</h2>
      <ul>
        <li>
          <strong>Ton compte.</strong> Ton nom, ton adresse e-mail, ton rôle et ta cave, pour te connecter, te prévenir des réservations et t&apos;aider.
        </li>
        <li>
          <strong>Une demande ou une réservation.</strong> Le nom, l&apos;e-mail, le téléphone et la langue du visiteur, sa visite, ses messages et ses remarques, pour organiser la visite et lui écrire à son sujet. La cave lui envoie des nouvelles seulement s&apos;il l&apos;a accepté.
        </li>
        <li>
          <strong>L&apos;agenda relié.</strong> Si une cave relie son agenda Google ou Outlook, nous lisons et gardons l&apos;heure et le titre de ses rendez-vous, pour ne pas proposer un créneau déjà pris.
        </li>
        <li>
          <strong>Le registre des caves.</strong> Des informations déjà publiques sur les caves du Valais (nom, commune, site), pour préremplir l&apos;inscription et vérifier qui ouvre une cave.
        </li>
        <li>
          <strong>La technique.</strong> Pour limiter les abus, notre base garde les adresses IP seulement sous forme d&apos;empreinte. Notre hébergeur tient aussi ses propres journaux techniques.
        </li>
      </ul>
      <p>Aucune donnée n&apos;est vendue ni utilisée pour de la publicité. Une cave ne voit jamais les réservations ni les visiteurs d&apos;une autre.</p>

      <h2 className="ec-card-title">Cookies</h2>
      <p>EnCave ne pose que des cookies utiles à son fonctionnement : rester connecté ({SESSION_JOURS} jours), garder une saisie en cours, et savoir pendant une journée qu&apos;un visiteur vient d&apos;un assistant IA. Pas de publicité ni de mesure d&apos;audience. Une cave qui relie son WhatsApp ouvre une fenêtre de Meta, qui peut poser ses propres cookies.</p>

      <h2 className="ec-card-title">L&apos;intelligence artificielle</h2>
      <p>L&apos;IA reçoit le texte utile à la tâche, ou l&apos;enregistrement à transcrire. Quand elle lit la demande d&apos;un visiteur ou répond à une question de la cave, elle peut y trouver un nom, un contact ou une remarque. Tout est traité en Europe et n&apos;est pas conservé par les fournisseurs d&apos;IA. L&apos;assistant prépare. La cave décide, ou choisit elle-même les réponses qui partent toutes seules.</p>

      <h2 className="ec-card-title">Nos prestataires</h2>
      <ul>
        {PRESTATAIRES.map((p) => (
          <li key={p.nom}>
            <strong>{p.nom}</strong> {p.role} ({p.ou}).
          </li>
        ))}
      </ul>
      <p>La base et les photos sont à Francfort. Des sociétés américaines peuvent, dans certains cas, y accéder depuis les États-Unis, où la protection des données n&apos;est pas toujours la même qu&apos;en Suisse. Les contrats de Neon et d&apos;OpenRouter prévoient pour cela les clauses contractuelles types de l&apos;Union européenne. Pour les autres prestataires, écris-nous. Si une cave relie son agenda Google ou Outlook, ses réservations y apparaissent aussi.</p>

      <h2 className="ec-card-title">Combien de temps</h2>
      <p>Les données restent tant que la cave utilise EnCave. Quand elle arrête, nous lui remettons ses données puis les effaçons, comme le disent les <Link href="/conditions">conditions d&apos;utilisation</Link>. Les copies de sauvegarde sont effacées après 30 jours. Ce que la loi oblige à garder, comme les pièces comptables, reste le temps qu&apos;elle fixe.</p>

      <h2 className="ec-card-title">Tes droits</h2>
      <p>
        Tu peux demander à voir tes données, à les corriger, à les recevoir ou à les faire effacer. Écris à <a href={`mailto:${EDITEUR.email}`}>{EDITEUR.email}</a> : nous répondons dans les 30 jours. Tu peux aussi t&apos;adresser au{" "}
        <a href="https://www.edoeb.admin.ch/fr" target="_blank" rel="noopener">
          Préposé fédéral à la protection des données
        </a>
        , ou à l&apos;autorité de ton pays si tu vis dans l&apos;Union européenne.
      </p>

      <h2 className="ec-card-title">Si ce texte change</h2>
      <p>La date en haut de la page change aussi. Pour un changement important, nous écrivons aux caves 30 jours avant.</p>
    </PageLegale>
  );
}
