/**
 * Le registre des caves du Valais (D-099) : `caves/registre.csv` importé en base au build,
 * puis cherché par une cave qui s'inscrit. Données publiques : aucun cloisonnement.
 */
import { readFileSync } from "node:fs";
import { sql } from "drizzle-orm";
import { base, type Base, type Transaction } from "./client";
import { registreCaves } from "./schema";
import { enregistrementsCsv } from "@/domaine/inscription/csv";
import { aplatir, languesDuRegistre, motsDeRecherche, normaliserSite, rechercheDe, RESULTATS_RECHERCHE_MAX } from "@/domaine/inscription/regles";
import type { Langue } from "@/domaine/offres/choix";

/** Importe (ou remet à jour) toutes les fiches du CSV. Une fiche = un `slug` : l'import peut se rejouer sans doublon. */
export async function importerRegistre(csv: string, b: Base = base()): Promise<number> {
  const fiches = enregistrementsCsv(csv)
    .filter((f) => f.slug && f.nom)
    .map((f) => ({
      slug: f.slug.trim(),
      nom: f.nom.trim(),
      commune: (f.commune ?? "").trim(),
      site: normaliserSite(f.site ?? "") || null,
      langues: languesDuRegistre(f.langues ?? ""),
      recherche: rechercheDe(f.nom, f.commune ?? ""),
    }));
  // Un seul envoi, par paquets : le build ne multiplie pas les allers-retours vers la base.
  for (let i = 0; i < fiches.length; i += 200) {
    await b
      .insert(registreCaves)
      .values(fiches.slice(i, i + 200))
      .onConflictDoUpdate({
        target: registreCaves.slug,
        set: {
          nom: sql`excluded.nom`,
          commune: sql`excluded.commune`,
          site: sql`excluded.site`,
          langues: sql`excluded.langues`,
          recherche: sql`excluded.recherche`,
          importeLe: sql`now()`,
        },
      });
  }
  return fiches.length;
}

/** Lit `caves/registre.csv` (à la racine du dépôt) et l'importe. */
export function importerRegistreDuDepot(b?: Base): Promise<number> {
  return importerRegistre(readFileSync("caves/registre.csv", "utf8"), b);
}

/** Le pilote peut avoir choisi une autre adresse que celle du registre. */
export async function fichePourCreation(tx: Transaction, slug: string, nom: string, explicite?: string) {
  const fiches = await tx.select({ slug: registreCaves.slug, nom: registreCaves.nom }).from(registreCaves);
  if (explicite) {
    if (!fiches.some((f) => f.slug === explicite)) throw new Error("Fiche inconnue dans le registre.");
    return explicite;
  }
  const cible = aplatir(nom);
  const possibles = fiches.filter((f) => f.slug === slug || aplatir(f.nom) === cible);
  if (possibles.length > 1) throw new Error("Plusieurs fiches possibles. Précise --registre <slug>.");
  return possibles[0]?.slug ?? null;
}

export class RechercheRefusee extends Error {}

export type FicheRegistre = { slug: string; nom: string; commune: string; site: string | null; langues: Langue[]; dejaOuverte: boolean };

/**
 * Cherche une cave par nom ou commune (sans accents ni majuscules, tous les mots présents).
 * Une seule requête. Le nom qui commence par le premier mot passe d'abord, puis l'ordre alphabétique.
 * Chaque page vient d'une seule requête. La session se vérifie avant, dans l'action (le registre lui-même est public).
 */
export type PageRegistre = { fiches: FicheRegistre[]; reste: boolean };

/** Une page de résultats : `decalage` fiches sautées, `RESULTATS_RECHERCHE_MAX` rendues, `reste` dit s'il y en a d'autres. */
export async function chercherDansRegistre(saisie: string, b: Base = base(), decalage = 0): Promise<PageRegistre> {
  const mots = motsDeRecherche(saisie);
  if (!mots) throw new RechercheRefusee("Écris au moins deux lettres du nom ou de la commune.");
  const motifs = sql.join(
    mots.map((m) => sql`${`%${m}%`}`),
    sql`, `,
  );
  const lignes = await b.execute<{ slug: string; nom: string; commune: string; site: string | null; langues: Langue[]; deja_ouverte: boolean }>(sql`
    select r.slug, r.nom, r.commune, r.site, r.langues,
           exists (select 1 from caves c where c.registre_slug = r.slug) as deja_ouverte
    from registre_caves r
    where r.recherche like all (array[${motifs}])
  `);
  const triees = lignes.rows
    .map((l) => ({ slug: l.slug, nom: l.nom, commune: l.commune, site: l.site, langues: l.langues, dejaOuverte: l.deja_ouverte }))
    .sort((x, y) => {
      const dx = aplatir(x.nom).startsWith(mots[0]) ? 0 : 1;
      const dy = aplatir(y.nom).startsWith(mots[0]) ? 0 : 1;
      return dx - dy || x.nom.localeCompare(y.nom, "fr");
    });
  const debut = Math.max(0, Math.floor(decalage));
  return { fiches: triees.slice(debut, debut + RESULTATS_RECHERCHE_MAX), reste: triees.length > debut + RESULTATS_RECHERCHE_MAX };
}
