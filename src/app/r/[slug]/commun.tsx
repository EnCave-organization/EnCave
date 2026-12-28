/**
 * E5 — L'habillage du module de réservation : en-tête de la cave (page hébergée), étapes, couleur de la cave.
 * Repris de la maquette (`docs/maquettes/app/e-visiteur.js`, `.mod`, `.hpage`).
 */
import { initiales } from "@/domaine/caves/initiales";
import { ArrowRight } from "lucide-react";
import { PageVisiteur } from "@/app/memoire-visiteur";
import { Icone } from "@/composants/icones";
import { Lien } from "@/composants/attente";
import type { Cave } from "@/db/offres";
import { ENCRES, texteSurCouleur } from "@/domaine/module/regles";
import { TEXTES_MODULE, type TextesModule } from "@/domaine/module/textes";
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

/** L'adresse d'une étape déjà faite du parcours (0 : l'offre, 1 : la date et l'heure, 2 : les personnes), avec tous les choix gardés. */
export function lienEtape(slug: string, etat: Etat, i: number): string {
  return adresse(slug, etat, { etape: i === 0 ? "offre" : i === 1 ? "date" : undefined, erreur: undefined });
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

/** La photo de l'offre, à taille fixe (règle de performance : images légères, taille fixe à l'affichage). Sans photo, rien : pas de vignette à la place. */
export function Vignette({ photo }: { photo: string | null }) {
  if (!photo) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="ec-thumb mod-photo" src={photo} alt="" width={80} height={80} loading="lazy" />;
}

export function Lieu({ visite, mention }: { visite: Pick<OffreModule, "lieu" | "lieuEnFrancais">; mention: string }) {
  return (
    <>
      <span lang={visite.lieuEnFrancais ? "fr" : undefined}>{visite.lieu}</span>
      {visite.lieuEnFrancais && <small> · {mention}</small>}
    </>
  );
}

/** Les informations pratiques de l'offre : le texte français de la cave, tel quel, annoncé dans la langue du visiteur (D-156). */
export function InfosPratiques({ texte, langue }: { texte: string; langue: Langue }) {
  return (
    <>
      {langue !== "fr" && <small className="infos-mention">{TEXTES_MODULE[langue].enFrancais}</small>}
      <span className="infos-texte" lang="fr">{texte}</span>
    </>
  );
}

const ETAPE_COORDONNEES = 3;

export function Coquille({
  cave,
  langue,
  T,
  etat,
  slug,
  etape,
  chemin,
  apres,
  visite,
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
  /** D-116 — Sous le parcours, sur la page hébergée seulement : la présentation de la cave. */
  apres?: React.ReactNode;
  visite?: Pick<OffreModule, "lieu" | "lieuEnFrancais"> | null;
  children: React.ReactNode;
}) {
  const lieu = visite ?? { lieu: cave.adresse, lieuEnFrancais: false };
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
  // Aux coordonnées, un nouvel onglet : le visiteur ne perd pas ce qu'il vient de taper.
  const onglet = etape === ETAPE_COORDONNEES ? { target: "_blank", rel: "noopener" } : {};
  const lienTexte = (page: "conditions" | "confidentialite") => (
    <Lien href={`/r/${slug}/${page}?${new URLSearchParams({ lang: langue, ...(cadre && !onglet.target && { cadre: "1" }) })}`} {...onglet}>{T[page]}</Lien>
  );
  const corps = (
    <div className={`mod${cadre ? "" : " mod--in"}`} lang={langue}>
      <div className="mod-noyau">
      {cadre && choixLangue && <div className="mod-haut">{choixLangue}</div>}
      {etape !== null && (
        <div className="mod-progres">
          <p className="mod-progres-l">
            <span className="mod-etape">{T.etapeSur(etape + 1, T.etapes.length)}</span>
            <b>{T.etapes[etape]}</b>
          </p>
          <ol className="mod-steps">
            {T.etapes.map((s, i) => {
              // Les étapes déjà faites se rouvrent, avec les choix gardés dans l'adresse ; les étapes à venir ne se touchent pas.
              const lien = !chemin && i < etape ? lienEtape(slug, etat, i) : null;
              return (
                <li key={s} className={i === etape ? "is-cur" : i < etape ? "is-done" : ""} aria-current={i === etape ? "step" : undefined}>
                  {lien ? (
                    <Lien href={lien} className="mod-seg" aria-label={`${T.etapeRetour} : ${s}`}>
                      <i className="mod-seg-nom">{s}</i>
                    </Lien>
                  ) : (
                    <span className="mod-seg" aria-label={s}>
                      <i className="mod-seg-nom">{s}</i>
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      )}
      <div className="mod-body">{children}</div>
      <p className="mod-by">
        <span>{T.par}</span>
        {lienTexte("conditions")}
        {lienTexte("confidentialite")}
      </p>
      </div>
    </div>
  );
  return (
    <PageVisiteur className={`hpage${etape ? " hpage--compact" : ""}${cadre ? " hpage--cadre" : ""}`} lang={langue} style={styleCave(cave)}>
      {!cadre && (
        <header className="hp-top">
          {cave.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="m-logo m-logo--img" src={cave.logoUrl} alt="" width={40} height={40} />
          ) : (
            <span className="m-logo" aria-hidden="true">
              {initiales(cave.nom)}
            </span>
          )}
          <div>
            <b>{cave.nom}</b>
            {lieu.lieu && <span className="hp-adresse"><Lieu visite={lieu} mention={T.enFrancais} /></span>}
          </div>
          {choixLangue}
        </header>
      )}
      {corps}
      {!cadre && apres}
      {cadre && <Hauteur />}
    </PageVisiteur>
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

/** La flèche d'un bouton principal : dans sa propre pastille, au bout du bouton (la pastille glisse au toucher). */
export function Fleche() {
  return (
    <span className="mod-btn-ic" aria-hidden="true">
      <Icone icone={ArrowRight} taille={16} />
    </span>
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
