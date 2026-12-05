/**
 * E5 — L'habillage du module de réservation : en-tête de la cave (page hébergée), étapes, couleur de la cave.
 * Repris de la maquette (`docs/maquettes/app/e-visiteur.js`, `.mod`, `.hpage`).
 */
import { Lock, MapPin, Wine } from "lucide-react";
import { Icone } from "@/composants/icones";
import type { Cave } from "@/db/offres";
import { ENCRES, texteSurCouleur } from "@/domaine/module/regles";
import type { TextesModule } from "@/domaine/module/textes";
import { LANGUES, type Langue } from "@/domaine/offres/choix";
import { formaterChf } from "@/domaine/offres/format";
import type { OffreModule } from "@/db/en-ligne";
import { Hauteur } from "./hauteur";
import { ChoixLangue } from "./choix-langue";

/** Les paramètres de l'adresse qui portent l'état du parcours (aucun état dans le navigateur). */
export type Etat = Partial<Record<"lang" | "offre" | "mois" | "date" | "heure" | "a" | "e" | "etape" | "cadre" | "erreur", string>> & { options?: Record<string, string> };

/** Ce que le visiteur a tapé, rendu au formulaire après un refus (cookie de 10 minutes, jamais en base). */
export type Saisie = { nom: string; email: string; telephone: string; remarques: string };
export const COOKIE_SAISIE = "encave_saisie";

export function lireSaisie(v: string | undefined): Saisie | null {
  if (!v) return null;
  try {
    const x = JSON.parse(v) as Partial<Saisie>;
    const t = (s: unknown, n: number) => (typeof s === "string" ? s.slice(0, n) : "");
    return { nom: t(x.nom, 120), email: t(x.email, 254), telephone: t(x.telephone, 40), remarques: t(x.remarques, 1000) };
  } catch {
    return null;
  }
}

/** L'adresse d'une étape : l'état courant, avec des changements (`undefined` retire une valeur). */
export function adresse(slug: string, etat: Etat, changements: Etat = {}): string {
  const tout = { ...etat, ...changements };
  const q = new URLSearchParams();
  for (const k of ["lang", "cadre", "offre", "mois", "date", "heure", "a", "e", "etape", "erreur"] as const) {
    const v = tout[k];
    if (v) q.set(k, v);
  }
  for (const [id, n] of Object.entries(tout.options ?? {})) if (n && n !== "0") q.set(`o_${id}`, n);
  const s = q.toString();
  return `/r/${slug}${s ? `?${s}` : ""}`;
}

/** Le style qui habille le module aux couleurs de la cave (E5.5). */
export function styleCave(cave: Pick<Cave, "couleur">): React.CSSProperties {
  return { "--mod": cave.couleur, "--mod-ink": texteSurCouleur(cave.couleur, ENCRES.claire, ENCRES.foncee) } as React.CSSProperties;
}

export function prixOffre(o: Pick<OffreModule, "modePrix" | "prixCentimes">, T: TextesModule): string {
  if (o.modePrix === "sur_devis") return T.surDevis;
  if (o.modePrix === "gratuit" || !o.prixCentimes) return T.gratuit;
  return `${formaterChf(o.prixCentimes)} ${o.modePrix === "par_personne" ? T.parPersonne : T.parGroupe}`;
}

export function Vignette({ photo }: { photo: string | null }) {
  // Une photo de l'offre, à taille fixe (règle de performance : images légères, taille fixe à l'affichage).
  // Sans photo, une vignette dessinée garde la même place : la liste reste alignée.
  return photo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="ec-thumb mod-photo" src={photo} alt="" width={64} height={64} loading="lazy" />
  ) : (
    <span className="mod-photo mod-photo--vide" aria-hidden="true">
      <Icone icone={Wine} taille={24} />
    </span>
  );
}

export function Coquille({
  cave,
  langue,
  T,
  etat,
  slug,
  etape,
  chemin,
  children,
}: {
  cave: Cave;
  langue: Langue;
  T: TextesModule;
  etat: Etat;
  slug: string;
  /** 0 à 3, ou `null` pour l'écran de fin. */
  etape: number | null;
  /** La page courante, quand elle n'est pas dans le parcours (« C'est réservé », paiement) : le changement de langue y reste. */
  chemin?: string;
  children: React.ReactNode;
}) {
  const cadre = etat.cadre === "1";
  const langues = LANGUES.filter((l) => cave.langues.includes(l));
  // Sur les pages de fin et de paiement (`chemin`), la langue change sans quitter la page : jamais de retour au début.
  const lienLangue = (l: Langue) => {
    if (!chemin) return adresse(slug, etat, { lang: l, erreur: undefined });
    const q = new URLSearchParams({ lang: l });
    if (etat.cadre) q.set("cadre", etat.cadre);
    return `${chemin}?${q}`;
  };
  const choixLangue = langues.length > 1 ? <ChoixLangue libelle={T.langue} choix={langues.map((l) => ({ langue: l, href: lienLangue(l), courant: l === langue }))} /> : null;
  const corps = (
    <div className={`mod${cadre ? "" : " mod--in"}`} lang={langue}>
      {cadre && choixLangue && <div className="mod-haut">{choixLangue}</div>}
      {etape !== null && (
        <div className="mod-progres">
          <p className="mod-progres-l">
            <b>{T.etapeSur(etape + 1, T.etapes.length)}</b> · {T.etapes[etape]}
          </p>
          <ol className="mod-steps">
            {T.etapes.map((s, i) => (
              <li key={s} className={i === etape ? "is-cur" : i < etape ? "is-done" : ""} aria-current={i === etape ? "step" : undefined} aria-label={s}>
                <i className="mod-seg-nom">{s}</i>
              </li>
            ))}
          </ol>
        </div>
      )}
      <div className="mod-body">{children}</div>
      <div className="mod-by">
        <Icone icone={Lock} taille={12} />
        {T.par}
      </div>
    </div>
  );
  return (
    <main className={`hpage${cadre ? " hpage--cadre" : ""}`} lang={langue} style={styleCave(cave)}>
      {!cadre && (
        <header className="hp-top">
          {cave.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="m-logo m-logo--img" src={cave.logoUrl} alt="" width={40} height={40} />
          ) : (
            <span className="m-logo" aria-hidden="true">
              {cave.nom.trim().charAt(0).toUpperCase()}
            </span>
          )}
          <div>
            <b>{cave.nom}</b>
            {cave.adresse && (
              <span className="hp-adresse">
                <Icone icone={MapPin} taille={14} />
                {cave.adresse}
              </span>
            )}
          </div>
          {choixLangue}
        </header>
      )}
      {corps}
      {cadre && <Hauteur />}
    </main>
  );
}

export function Recap({ o, ligne }: { o: OffreModule; ligne: string }) {
  return (
    <div className="mod-recap">
      <Vignette photo={o.photo} />
      <div>
        <b>{o.titre}</b>
        <span>{ligne}</span>
      </div>
    </div>
  );
}

export function Erreur({ texte }: { texte: string | undefined }) {
  if (!texte) return null;
  return (
    <div className="banner banner--attention" role="alert">
      <span className="t">{texte}</span>
    </div>
  );
}

export { formaterChf };
