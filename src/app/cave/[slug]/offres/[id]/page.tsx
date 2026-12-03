import { Lien } from "@/composants/attente";
import { notFound } from "next/navigation";
import { ChevronLeft, Mic } from "lucide-react";
import { Icone } from "@/composants/icones";
import { Toast } from "@/composants/toast";
import { lireOffre } from "@/db/offres";
import { LANGUES, LIBELLES_TYPE, type Langue } from "@/domaine/offres/choix";
import { libelleDuree, libellePersonnes, libellePrix } from "@/domaine/offres/format";
import { etatOffre, retirerLangues, titreOffre, verifierPublication } from "@/domaine/offres/regles";
import { caveOu404 } from "../../donnees";
import { FicheOffre } from "../fiche";

export const metadata = { title: "Offre · EnCave" };

const MESSAGES: Record<string, string> = {
  enregistree: "Offre enregistrée.",
  publiee: "Offre publiée. Elle sera réservable dès qu'elle aura un créneau à venir.",
  copiee: "Copie créée en brouillon. Relis-la avant de publier.",
  dictee: "Fiche remplie par l'IA à partir de ta dictée. Relis-la avant de publier.",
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
  const { fait, a, l } = await searchParams;
  const cave = await caveOu404(slug);
  const offre = await lireOffre(cave.id, id);
  if (!offre) notFound();
  // Les créneaux arrivent avec E2 (calendrier).
  const [classe, libelle] = PASTILLES[etatOffre(offre, 0)];
  const [montant, base] = libellePrix(offre);
  const message = typeof fait === "string" ? MESSAGES[fait] : undefined;
  // Après « Publier » sur une nouvelle offre refusée : on montre pourquoi.
  const verdict = a === "relire" ? verifierPublication(retirerLangues({ ...offre, languesPubliees: [...cave.langues] }, [])) : null;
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
      </div>
      {offre.dictee && offre.statut === "brouillon" && (
        <div className="banner banner--ai">
          <Icone icone={Mic} />
          <span className="t">
            <b>Dictée, remplie par l&apos;IA</b>« {offre.dictee} » Vérifie chaque champ avant de publier.
          </span>
        </div>
      )}
      <FicheOffre key={offre.modifieeLe.toISOString()} slug={slug} offreId={offre.id} offre={offre} ageMaxEnfant={cave.ageMaxEnfant} etatInitial={etatInitial} langueInitiale={langueInitiale} photos={offre.photos} />
      {message && <Toast key={fait as string} texte={message} />}
    </>
  );
}
