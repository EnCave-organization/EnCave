/**
 * `llms.txt` d'EnCave (format proposé sur llmstxt.org) : ce qu'est EnCave, pour qui, à quel prix, et comment
 * un assistant IA lit la page d'une cave. Pas de liste des caves : le guichet commun reste une question pour Sam
 * (vision IA 2031, section 9). Les prix viennent de `offre-commerciale.ts`, la seule source (D-092).
 */
import { configEnvoi } from "@/domaine/notifications/regles";
import { FORMULES, phraseEssai, phraseOffreFondatrice } from "@/lib/offre-commerciale";
import { urlDuSite } from "@/lib/url-site";

export function GET() {
  const base = urlDuSite();
  const lien = (chemin: string) => new URL(chemin, base).href;
  // Comme sur la page d'accueil : la phrase sur les adresses de test part seule au passage en réel (docs/technique/bascule-reel.md).
  const emails = configEnvoi(process.env).mode === "reel"
    ? "La confirmation et le rappel de la veille partent par e-mail au visiteur dès que la cave est en service."
    : "Seules les adresses de test reçoivent les e-mails. Les e-mails aux visiteurs sont prêts. La confirmation et le rappel de la veille partiront à la mise en service de la cave.";
  const formules = FORMULES.map((f) => `- ${f.nom}, ${f.prix} CHF par mois${f.statut === "bientot" ? " (pas encore disponible)" : ""} : ${f.caracteristiques.map((c) => c.texte.replace(/\.$/, "")).join(" ; ")}`);
  const texte = [
    "# EnCave",
    "",
    "> Le gestionnaire de réservations des caves du Valais (Suisse) : dégustations, visites, événements et forfaits. « Toi à la vigne, tes agents au bureau. »",
    "",
    "La cave saisit ses offres et ses disponibilités une fois. Ses visiteurs réservent en français, en allemand ou en anglais, sur son site ou sur sa page EnCave, et tout arrive dans le même agenda. La cave colle le message reçu dans EnCave. L'assistant prépare une réponse dans la langue du visiteur. La cave la relit avant de l'envoyer. La liaison directe avec l'e-mail et WhatsApp n'est pas encore ouverte.",
    "",
    "## Pour les caves",
    "",
    `- [Présentation](${lien("/")})`,
    `- [Voir une démo](${lien("/demo")})`,
    `- [Ouvrir ma cave](${lien("/inscription")})`,
    "",
    "## Formules",
    "",
    ...formules,
    "",
    `Le paiement en ligne est encore en mode test. ${emails}`,
    "",
    `${phraseOffreFondatrice()} ${phraseEssai()}`,
    "",
    "## Pour les assistants IA",
    "",
    "- Chaque cave a sa page de réservation à l'adresse /r/<cave>. Elle porte des données schema.org (Winery, Offer) et un texte lisible à /r/<cave>/llms.txt, avec les offres, les prix en CHF et le prochain jour libre, lus en direct.",
    "- Pour réserver, donnez à la personne le lien de l'offre : elle termine sur la page de la cave.",
    "",
  ].join("\n");
  return new Response(texte, { headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
