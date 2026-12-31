import { enLigneDisponible, paiementVisible } from "@/connecteurs/paiement/prestataire";
import { Lien } from "@/composants/attente";
import { notFound } from "next/navigation";
import { CalendarDays, ChevronLeft, Mic } from "lucide-react";
import { Icone } from "@/composants/icones";
import { Toast } from "@/composants/toast";
import { chargerCalendrier, contexteDe } from "@/db/calendrier";
import { dateLocale } from "@/domaine/calendrier/heure";
import { creneauxAVenir, etatOffreCalendrier } from "@/domaine/calendrier/regles";
import { LANGUES, LIBELLES_TYPE, type Langue } from "@/domaine/offres/choix";
import { libelleDuree, libellePersonnes, libellePrix } from "@/domaine/offres/format";
import { messageLanguesAjoutees, retirerLangues, titreOffre, verifierPublication } from "@/domaine/offres/regles";
import { TEXTES_ATTENTE } from "@/domaine/inscription/choix";
import { caveOu404 } from "../../donnees";
import { FicheOffre } from "../fiche";
import { messageDe } from "@/lib/message";

export const metadata = { title: "Offre · EnCave" };

const MESSAGES: Record<string, string> = {
  enregistree: "Offre enregistrée.",
  publiee: "Offre publiée. Elle sera réservable dès qu'elle aura un créneau à venir.",
  copiee: "Copie créée en brouillon. Relis-la avant de publier.",
  "deja-creee": "Cette offre était déjà créée au premier envoi. Si tu as changé quelque chose après la coupure, ce n'est pas repris : vérifie-la.",
  dictee: "Fiche remplie par l'IA à partir de ta dictée. Relis-la avant de publier.",
  "dictee-traduite": "Fiche remplie et traduite par l'IA à partir de ta dictée. Relis chaque langue avant de publier.",
  "dictee-non-traduite": "Fiche remplie par l'IA à partir de ta dictée. Il manque une traduction : demande-la dans l'onglet de la langue.",
  traduite: "Texte proposé par l'IA. Relis-le avant de publier.",
  "non-traduite": "Offre enregistrée, mais l'IA n'a pas pu proposer le texte. Réessaie ou écris-le toi-même.",
};

const PASTILLES = {
  brouillon: ["ec-pill--draft", "Brouillon"],
  sans_creneau: ["ec-pill--attention", "Publiée, sans créneau"],
  reservable: ["ec-pill--ok", "Réservable"],
  archivee: ["ec-pill--neutral", "Archivée"],
} as const;

/** E1.1 — Modifier une offre. Une offre d'une autre cave n'existe pas ici (404). */
export default async function PageOffre({ params, searchParams }: PageProps<"/cave/[slug]/offres/[id]">) {
  const { slug, id } = await params;
  const { fait, a, l, sans, plus } = await searchParams;
  const cave = await caveOu404(slug, "offres");
  // Une seule transaction pour l'offre et son calendrier (D-057).
  const { offres, dispo } = await chargerCalendrier(cave.id);
  const offre = offres.find((o) => o.id === id);
  if (!offre) notFound();
  const maintenant = new Date();
  const avecHoraires = dispo.horaires.some((h) => h.offreId === offre.id);
  const aVenir = creneauxAVenir(offre, offres, dispo, contexteDe(cave, maintenant), dateLocale(maintenant), cave.horizonJours);
  const etat = etatOffreCalendrier(offre, aVenir.length);
  const verifiee = cave.validation === "validee";
  const [classe, libelle] = !verifiee && etat === "reservable" ? ["ec-pill--neutral", "Prête"] : PASTILLES[etat];
  const [montant, base] = libellePrix(offre);
  const ajoutees = typeof plus === "string" ? LANGUES.filter((x) => plus.split(",").includes(x)) : [];
  const annonce = messageLanguesAjoutees(ajoutees, etat, verifiee);
  // L'annonce dit déjà « Offre enregistrée » : le message qui suit ne le répète pas.
  const suite = annonce && fait === "non-traduite" ? "L'IA n'a pas pu proposer le texte. Réessaie ou écris-le toi-même." : !verifiee && fait === "publiee" ? TEXTES_ATTENTE.offreSansCreneau : messageDe(MESSAGES, fait);
  const message = [annonce, suite].filter(Boolean).join(" ") || null;
  // Après « Publier » refusé : on montre pourquoi, en tenant compte des langues que la cave a déjà retirées.
  const retirees = LANGUES.filter((x) => (Array.isArray(sans) ? sans : [sans]).includes(x));
  const verdict = a === "relire" ? verifierPublication(retirerLangues({ ...offre, languesPubliees: [...cave.langues] }, retirees)) : null;
  const langueInitiale = LANGUES.find((x) => x === l) as Langue | undefined;
  const etatInitial = verdict && !verdict.ok ? { message: verdict.raisons.join(" "), languesARelire: verdict.languesARelire } : undefined;
  return (
    <>
      <Lien className="backlink" href={`/cave/${slug}/offres`}>
        <Icone icone={ChevronLeft} />
        Offres
      </Lien>
      <div className="head">
        <div>
          <h1 className="title-page">{titreOffre(offre) || "Sans titre"}</h1>
          <p className="sum">
            <span className={`ec-pill ${classe}`}>{libelle}</span>{" "}
            <span>
              {LIBELLES_TYPE[offre.type]} · {libelleDuree(offre.dureeMinutes)} ·{" "}
              {libellePersonnes(offre.personnesMin, offre.personnesMax)} · {montant} {base}
            </span>
          </p>
        </div>
        <div className="acts">
          <Lien className="ec-btn" href={`/cave/${slug}/offres/${offre.id}/disponibilites`}>
            <Icone icone={CalendarDays} />
            Disponibilités
          </Lien>
        </div>
      </div>
      {offre.dictee && offre.statut === "brouillon" && (
        <div className="banner banner--ai">
          <Icone icone={Mic} />
          <span className="t">
            <b>Dictée, remplie par l&apos;IA</b>« {offre.dictee} » Vérifie chaque champ avant de publier.{avecHoraires && " Les heures sont dans Disponibilités."}
          </span>
        </div>
      )}
      <FicheOffre paiementDisponible={enLigneDisponible(cave)} paiementVisible={paiementVisible(cave)} cave={{ adresse: cave.adresse, langues: cave.langues }} key={offre.modifieeLe.toISOString()} version={offre.modifieeLe.toISOString()} slug={slug} offreId={offre.id} offre={offre} ageMaxEnfant={cave.ageMaxEnfant} etatInitial={etatInitial} langueInitiale={langueInitiale} photos={offre.photos} />
      {message && <Toast key={`${fait}-${offre.modifieeLe.toISOString()}`} texte={message} />}
    </>
  );
}
