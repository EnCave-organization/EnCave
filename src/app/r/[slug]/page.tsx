import { quantiteOption } from "@/domaine/offres/quantite-option";
import { montantEnLigne, REGLES_PAIEMENT } from "@/domaine/paiement/regles";
import { enLigneDisponible } from "@/connecteurs/paiement/prestataire";
import type { Metadata } from "next";
import { cache } from "react";
import Form from "next/form";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Icone } from "@/composants/icones";
import { Lien, AttenteEnvoi } from "@/composants/attente";
import { trouverCavePublique } from "@/db/offres";
import { cleFormulaire, lireModule, type OffreModule } from "@/db/en-ligne";
import { ajouterMois, debutDuMois, jourDeSemaine, lundiDe, ajouterJours } from "@/domaine/calendrier/heure";
import { delaiReponse, issueEnLigne, langueDuModule, signerFormulaire } from "@/domaine/module/regles";
import { TEXTES_MODULE, type TextesModule } from "@/domaine/module/textes";
import { jourEnLangue } from "@/domaine/notifications/regles";
import { LIBELLES, LOCALES } from "@/domaine/notifications/textes";
import type { Langue } from "@/domaine/offres/choix";
import { montantReservation } from "@/domaine/reservations/regles";
import { adresse, COOKIE_SAISIE, Coquille, Erreur, Fleche, lireSaisie, prixOffre, Recap, Vignette, type Etat } from "./commun";
import { reserver } from "./actions";
import { AvecBilan } from "./bilan";
import { DetailVisite } from "./detail";
import { ChampDate } from "@/composants/selecteur-date";
import { ChampHeure } from "@/composants/selecteur-heure";
import { Heures } from "./heures";
import { Compteur } from "./compteur";
import { majuscule } from "@/domaine/calendrier/format";
import { formaterChf, libelleDuree } from "@/domaine/offres/format";
import { messageDe } from "@/lib/message";
import { urlDuSite } from "@/lib/url-site";
import { adressesParLangue, donneesStructurees, jsonLdSur, resumeCave } from "@/domaine/visibilite-ia/regles";
import { PresentationCave } from "./presentation";

/** Une seule lecture de la cave par affichage : les métadonnées et la page la partagent (D-057). */
const caveDe = cache(trouverCavePublique);

/** Le nom de la cave dans le titre, et le lien vers sa version texte pour les assistants IA (pari 1, H-33). */
export async function generateMetadata({ params, searchParams }: PageProps<"/r/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { lang } = lireEtat(await searchParams);
  const cave = await caveDe(slug);
  if (!cave) return { title: "Réserver", robots: { index: false, follow: false }, referrer: "strict-origin-when-cross-origin" };
  // D-116, D-162 — Une adresse par langue pour les moteurs, sans les paramètres du parcours ; l'histoire et la première photo pour les aperçus.
  const page = `/r/${encodeURIComponent(slug)}`;
  const adresses = adressesParLangue(urlDuSite(), slug, cave.langues, lang);
  const langue = langueDuModule(lang, (await headers()).get("accept-language"), cave.langues);
  const resume = resumeCave(cave, langue);
  return {
    title: `${cave.nom} · ${TEXTES_MODULE[langue].reserver}`,
    // La cave fictive de démonstration ne doit jamais sortir dans Google.
    ...(cave.demonstration ? { robots: { index: false, follow: false } } : {}),
    description: resume,
    referrer: "strict-origin-when-cross-origin",
    alternates: { canonical: adresses.canonique, languages: adresses.langues, types: { "text/markdown": `${page}/llms.txt` } },
    openGraph: { title: cave.nom, url: adresses.canonique, description: resume, ...(cave.photos[0] ? { images: [cave.photos[0]] } : {}) },
  };
}

const entier = (v: string | undefined, defaut: number) => (v && /^\d{1,3}$/.test(v) ? Number(v) : defaut);

/** Les paramètres de l'adresse, tels quels : tout est revérifié au moment de valider. */
function lireEtat(q: Record<string, string | string[] | undefined>): Etat {
  const s = (k: string) => (typeof q[k] === "string" ? (q[k] as string) : undefined);
  const options = Object.fromEntries(Object.entries(q).flatMap(([k, v]) => (k.startsWith("o_") && typeof v === "string" ? [[k.slice(2), v]] : [])));
  return { lang: s("lang"), cadre: s("cadre"), offre: s("offre"), mois: s("mois"), date: s("date"), heure: s("heure"), a: s("a"), e: s("e"), etape: s("etape"), erreur: s("erreur"), options };
}

/** E5.1 à E5.8 — La page de réservation : hébergée (`/r/<slug>`) ou dans le site de la cave (`?cadre=1`). Quatre étapes, portées par l'adresse. */
export default async function PageModule({ params, searchParams }: PageProps<"/r/[slug]">) {
  const { slug } = await params;
  const etat = lireEtat(await searchParams);
  const cave = await caveDe(slug);
  if (!cave) notFound();
  const enTetes = await headers();
  const langue = langueDuModule(etat.lang, enTetes.get("accept-language"), cave.langues);
  const T = TEXTES_MODULE[langue];
  const maintenant = new Date();
  const m = await lireModule(cave, langue, maintenant, { offreId: etat.offre, mois: etat.mois });
  // La cave a enregistré son offre entre-temps : ses options ont d'autres identifiants. Le visiteur l'apprend et choisit à nouveau.
  const optionsPerdues = !!m.offre && Object.entries(etat.options ?? {}).some(([id, q]) => entier(q, 0) > 0 && !m.offre!.options.some((op) => op.id === id));
  const erreur = messageDe<string>(T.refus, etat.erreur) ?? (optionsPerdues && etat.date && etat.heure ? T.refus.conditions : undefined);
  const base = { cave, langue, T, etat, slug, visite: etat.etape === "offre" ? null : m.offre };
  const o = m.offre;

  // Une étape déjà faite se rouvre par la barre de progression : `etape=offre` ou `etape=date` montre la liste ou le calendrier, les choix restent dans l'adresse.
  if (!o || etat.etape === "offre") {
    return (
      <Coquille {...base} etape={0} apres={<PresentationCave cave={cave} langue={langue} enFrancais={T.enFrancais} />}>
        {/* Pari 1 (H-33) : la cave et ses offres en données schema.org, pour les moteurs et les assistants IA. */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdSur(donneesStructurees(cave, m.offres, langue, urlDuSite())) }} />
        <Erreur texte={erreur} />
        <h1 className="mod-titre">{T.choisirOffre}</h1>
        {m.offres.length ? (
          <ul className="mod-offers">
            {m.offres.map((x) => (
              <li key={x.id}>
                <Lien
                  className={`mod-offer${x.id === o?.id ? " is-on" : ""}`}
                  aria-current={x.id === o?.id ? "true" : undefined}
                  // La même offre reprend le parcours où il en était ; une autre repart de zéro (sa date et ses personnes ne vaudraient plus rien).
                  href={x.id === o?.id ? adresse(slug, etat, { etape: undefined, erreur: undefined }) : adresse(slug, { lang: etat.lang, cadre: etat.cadre }, { offre: x.id })}
                >
                  <Vignette photo={x.photo} />
                  <span className="mo-t">
                    <b lang={x.enFrancais ? "fr" : undefined}>{x.titre}</b>
                    {x.enFrancais && <span className="mod-tag">{T.enFrancais}</span>}
                    {x.description && <span>{x.description}</span>}
                    <span className="mo-f">{[x.dureeMinutes ? libelleDuree(x.dureeMinutes) : null, T.minMax(Math.max(1, x.personnesMin), x.personnesMax)].filter(Boolean).join(" · ")}</span>
                    <span className="mo-p num">{prixOffre(x, T)}</span>
                  </span>
                  <span className="mo-fleche" aria-hidden="true">
                    <Icone icone={ChevronRight} taille={20} />
                  </span>
                </Lien>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mod-hint">{T.aucuneOffre}</p>
        )}
      </Coquille>
    );
  }

  const L = LIBELLES[langue];
  const jourHeure = etat.date && etat.heure ? `${majuscule(jourEnLangue(etat.date, langue, { annee: false }))}, ${L.heure(etat.heure)}` : null;
  const retourOffres = adresse(slug, etat, { etape: "offre", erreur: undefined });

  // Étape 2 : la date et l'heure (calendrier), ou la date souhaitée pour une offre sur demande.
  if (!etat.date || !etat.heure || etat.etape === "date") {
    return (
      <Coquille {...base} etape={1}>
        <Recap o={o} ligne={[o.dureeMinutes ? libelleDuree(o.dureeMinutes) : null, prixOffre(o, T)].filter(Boolean).join(" · ")} />
        <DetailVisite offre={o} langue={langue} age={cave.ageMinimum} demonstration={cave.demonstration} />
        <Erreur texte={erreur} />
        {o.surDemande ? <Souhait o={o} etat={etat} slug={slug} T={T} min={m.aujourdhui} max={m.dernierJour} /> : <Calendrier m={m} etat={etat} slug={slug} T={T} langue={langue} />}
        {!o.surDemande && (
          <div className="mod-foot">
            <Lien className="mod-btn mod-btn--quiet" href={retourOffres}>
              {T.retour}
            </Lien>
          </div>
        )}
      </Coquille>
    );
  }

  const jourChoisi = m.jours.find((j) => j.date === etat.date);
  const creneau = jourChoisi?.creneaux.find((c) => c.heure === etat.heure);
  const restantes = o.surDemande ? o.personnesMax : (creneau?.restantes ?? 0);
  const plafond = Math.min(o.personnesMax, restantes);
  if (!plafond) {
    return (
      <Coquille {...base} etape={1}>
        <p className="mod-hint" role="alert">{creneau ? T.complet : jourChoisi ? T.refus.indisponible : T.ferme}</p>
        <Calendrier m={m} etat={{ ...etat, date: undefined, heure: undefined }} slug={slug} T={T} langue={langue} />
      </Coquille>
    );
  }
  const avecEnfants = o.prixEnfantCentimes !== null;
  const adultes = entier(etat.a, Math.min(Math.max(2, o.personnesMin), Math.max(1, plafond)));
  const enfants = avecEnfants ? entier(etat.e, 0) : 0;
  const n = adultes + enfants;
  const choisies = o.options.map((op) => ({ ...op, quantite: quantiteOption(entier(etat.options?.[op.id], 0), n) }));

  const issue = issueEnLigne({ confirmation: o.confirmation, modePrix: o.modePrix, modeDisponibilite: o.surDemande ? "sur_demande" : "reguliers" });
  const disponible = enLigneDisponible(cave);
  const { modePrix, prixCentimes, prixEnfantCentimes, modePaiement, acomptePourcent } = o;
  const bilan = {
    offre: { modePrix, prixCentimes, prixEnfantCentimes, modePaiement, acomptePourcent },
    langue, disponible, minimum: Math.max(1, o.personnesMin), plafond, issue: issue.type, initial: { adultes, enfants, options: choisies },
    recap: <Recap o={o} ligne={jourHeure!} />,
  };

  // Un groupe hors des limites de l'offre reste à l'étape 3, avant les coordonnées et le prix (campagne vigneron E6 à E8).
  const horsLimites = etat.etape === "coord" && (adultes < 1 || n < bilan.minimum || n > plafond);
  // Étape 3 : le nombre de personnes et les options (formulaire simple, sans script).
  if (etat.etape !== "coord" || horsLimites || optionsPerdues) {
    return (
      <Coquille {...base} etape={2}>
        <AvecBilan key={[o.id, adultes, enfants, ...choisies.map(op => op.quantite)].join("-")} {...bilan}>
        <Erreur texte={erreur} />
        <h1 className="mod-titre">{T.titrePersonnes}</h1>
        <p className="mod-hint">{T.minMax(Math.max(1, o.personnesMin), o.personnesMax)}</p>
        <Form action={`/r/${slug}`} className="mod-form">
          <Cache etat={etat} sans={["a", "e", "etape", "erreur"]} />
          <input type="hidden" name="etape" value="coord" />
          <div className="mod-lignes">
          <div className="mod-line mod-field">
            <label className="mod-line-t" htmlFor="champ-a">
              <b>{T.adultes}</b>
            </label>
            <Compteur id="champ-a" name="a" min={avecEnfants ? 1 : Math.max(1, o.personnesMin)} max={plafond} defaultValue={adultes} required moins={T.moins} plus={T.plusUn} />
          </div>
          {avecEnfants && (
            <div className="mod-line mod-field">
              <label className="mod-line-t" htmlFor="champ-e">
                <b>{T.enfants(cave.ageMaxEnfant)}</b>
                <small>{o.prixEnfantCentimes === 0 ? T.gratuit : formaterChf(o.prixEnfantCentimes!)}</small>
              </label>
              <Compteur id="champ-e" name="e" min={0} max={plafond} defaultValue={enfants} required moins={T.moins} plus={T.plusUn} />
            </div>
          )}
          </div>
          {o.options.length > 0 && (
            <>
              <h2 className="mod-sous-titre">{T.options}</h2>
              <div className="mod-lignes">
                {choisies.map((op) => (
                  <div key={op.id} className="mod-line mod-field">
                    <label className="mod-line-t" htmlFor={`champ-o-${op.id}`}>
                      <b lang={op.enFrancais ? "fr" : undefined}>{op.nom}</b>
                      {op.enFrancais && <small>{T.enFrancais}</small>}
                      <small>{formaterChf(op.prixCentimes)}</small>
                    </label>
                    <Compteur id={`champ-o-${op.id}`} name={`o_${op.id}`} min={0} max={o.personnesMax} defaultValue={op.quantite} required moins={T.moins} plus={T.plusUn} />
                  </div>
                ))}
              </div>
            </>
          )}
          {!o.surDemande && restantes <= 4 && <p className="mod-hint">{T.plusQue} {T.places(restantes)}.</p>}
          <div className="mod-foot">
            <Lien className="mod-btn mod-btn--quiet" href={adresse(slug, etat, { heure: o.surDemande ? etat.heure : undefined, date: o.surDemande ? undefined : etat.date, a: undefined, e: undefined, options: {}, erreur: undefined })}>
              {T.retour}
            </Lien>
            <button type="submit" className="mod-btn">
              {T.suivant}
              <Fleche />
            </button>
          </div>
        </Form>
        </AvecBilan>
      </Coquille>
    );
  }

  // Étape 4 : les coordonnées. Le formulaire porte un jeton signé (E5.8) ; tout est revérifié à l'envoi.
  const total = montantReservation(o, adultes, enfants, choisies);
  const jeton = signerFormulaire(maintenant, cleFormulaire());
  // E8.1 — Ce qui se paie en ligne maintenant (rien pour une demande : la cave décide d'abord).
  const enLigne = montantEnLigne(issue.type, disponible, o, total);
  const saisie = lireSaisie((await cookies()).get(COOKIE_SAISIE)?.value);
  return (
    <Coquille {...base} etape={3}>
      <AvecBilan {...bilan}>
      <Erreur texte={erreur} />
      <h1 className="mod-titre">{T.titreCoord}</h1>
      <form action={reserver.bind(null, slug)} className="mod-form">
        <Cache etat={etat} sans={["etape", "erreur"]} />
        {choisies.map(op => <input key={op.id} type="hidden" name={`o_${op.id}`} value={op.quantite} />)}
        <input type="hidden" name="formulaire" value="" />
        <input type="hidden" name="soumission" value={crypto.randomUUID()} />
        <input type="hidden" name="jeton" value={jeton} />
        <input type="hidden" name="total" value={total ?? ""} />
        <div className="mod-bloc">
          <label className="ec-field">
          <span className="ec-label">{T.nom}</span>
          <input className="ec-input" name="nom" autoComplete="name" required maxLength={120} defaultValue={saisie?.nom} />
        </label>
        <label className="ec-field">
          <span className="ec-label">{T.email}</span>
          <input className="ec-input" name="email" type="email" autoComplete="email" required maxLength={254} defaultValue={saisie?.email} />
        </label>
        <label className="ec-field">
          <span className="ec-label">{T.telephone}</span>
          <input className="ec-input" name="telephone" type="tel" autoComplete="tel" maxLength={40} defaultValue={saisie?.telephone} />
        </label>
        <label className="ec-field">
          <span className="ec-label">{o.surDemande || issue.type === "devis" ? T.envies : T.remarque}</span>
          {o.surDemande || issue.type === "devis" ? <textarea className="ec-input" name="remarques" rows={3} maxLength={1000} defaultValue={saisie?.remarques} /> : <input className="ec-input" name="remarques" maxLength={1000} defaultValue={saisie?.remarques} />}
        </label>
        </div>
        {/* E5.8 — Champ piège : invisible pour un humain, rempli par un robot. */}
        <div className="mod-piege" aria-hidden="true">
          <input name="site_web" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        </div>
        <label className="mod-check">
          <input type="checkbox" name="accord" />
          <span>{T.accord}</span>
        </label>
        <ul className="mod-terms">
          <Condition>{issue.type === "devis" ? (cave.demonstration ? T.demoSansEmail : T.devisTexte) : issue.type === "demande" ? T.parLaCave(delaiReponse(etat.date, etat.heure, cave.demandeDelaiHeures, maintenant)) : T.immediate}</Condition>
          {issue.type !== "devis" && <Condition>{T.annulation(o.annulationGratuiteHeures)}</Condition>}
          {enLigne > 0 && <Condition>{T.paiementTenue(REGLES_PAIEMENT.tenueMinutes)}</Condition>}
          <Condition>{T.age(cave.ageMinimum)}</Condition>
        </ul>
        <div className="mod-foot">
          <Lien className="mod-btn mod-btn--quiet" href={adresse(slug, etat, { etape: undefined, erreur: undefined })}>
            {T.retour}
          </Lien>
          <button type="submit" className="mod-btn">
            {enLigne > 0 ? T.payer(formaterChf(enLigne)) : issue.type === "confirmee" ? T.confirmer(total ? formaterChf(total) : null) : T.envoyerDemande}
            <Fleche />
          </button>
          <AttenteEnvoi />
        </div>
      </form>
      </AvecBilan>
    </Coquille>
  );
}

/** Une ligne de conditions : ce que le visiteur accepte avant de valider. */
function Condition({ children }: { children: React.ReactNode }) {
  return <li>{children}</li>;
}

/** Les valeurs du parcours, recopiées dans un formulaire. */
function Cache({ etat, sans }: { etat: Etat; sans: (keyof Etat)[] }) {
  const cles = (["lang", "cadre", "offre", "mois", "date", "heure", "a", "e", "etape", "erreur"] as const).filter((k) => !sans.includes(k) && etat[k]);
  return (
    <>
      {cles.map((k) => (
        <input key={k} type="hidden" name={k} value={etat[k]} />
      ))}
    </>
  );
}

function Calendrier({ m, etat, slug, T, langue }: { m: Awaited<ReturnType<typeof lireModule>>; etat: Etat; slug: string; T: TextesModule; langue: Langue }) {
  const mois = m.mois!;
  const L = LIBELLES[langue];
  const libres = new Map(m.jours.map((j) => [j.date, j.creneaux]));
  const avecPlace = (d: string) => libres.get(d)?.some((c) => c.restantes > 0) ?? false;
  const choisi = etat.date && libres.has(etat.date) ? etat.date : m.jours.find((j) => j.creneaux.some((c) => c.restantes > 0))?.date;
  const debut = lundiDe(mois);
  const fin = ajouterMois(mois, 1);
  const cases: string[] = [];
  for (let d = debut; d < fin || jourDeSemaine(d) !== 1; d = ajouterJours(d, 1)) cases.push(d);
  const duMois = cases.filter((d) => d >= mois && d < fin);
  const nomMois = new Intl.DateTimeFormat(LOCALES[langue], { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${mois}T12:00:00Z`));
  const jourCourt = (d: string) => new Intl.DateTimeFormat(LOCALES[langue], { weekday: "short", timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`)).replace(".", "").slice(0, 2);
  const precedent = ajouterMois(mois, -1) >= m.premierMois ? ajouterMois(mois, -1).slice(0, 7) : null;
  const suivant = ajouterMois(mois, 1) <= debutDuMois(m.dernierJour) ? ajouterMois(mois, 1).slice(0, 7) : null;
  const creneaux = choisi ? libres.get(choisi)! : [];
  return (
    <>
      <h1 className="mod-titre">{T.quand}</h1>
      {m.fermeeJusquAu && mois <= m.fermeeJusquAu && (
        <p className="mod-hint">{T.fermeture(new Intl.DateTimeFormat(LOCALES[langue], {
          day: "numeric", month: "long", timeZone: "UTC",
        }).format(new Date(m.fermeeJusquAu)))}</p>
      )}
      <div className="mod-when">
        <div className="mod-cal">
          <div className="mod-cal-h">
            {precedent ? (
              <Lien className="mod-ic" href={adresse(slug, etat, { mois: precedent, date: undefined, erreur: undefined })} aria-label={T.moisPrecedent}>
                <Icone icone={ChevronLeft} />
              </Lien>
            ) : (
              <span className="mod-ic" aria-hidden="true" />
            )}
            <b>{majuscule(nomMois)}</b>
            {suivant ? (
              <Lien className="mod-ic" href={adresse(slug, etat, { mois: suivant, date: undefined, erreur: undefined })} aria-label={T.moisSuivant}>
                <Icone icone={ChevronRight} />
              </Lien>
            ) : (
              <span className="mod-ic" aria-hidden="true" />
            )}
          </div>
          <div className="mod-cal-g">
            {cases.slice(0, 7).map((d) => (
              <span key={d} className="mod-dow" aria-hidden="true">
                {jourCourt(d)}
              </span>
            ))}
            {cases.map((d) => {
              const dansMois = d >= mois && d < fin;
              if (!dansMois) return <span key={d} />;
              const jour = Number(d.slice(8));
              const etiquette = majuscule(jourEnLangue(d, langue, { annee: false }));
              if (!libres.has(d))
                return (
                  <span key={d} className="mod-day is-off" aria-hidden="true">
                    {jour}
                  </span>
                );
              const plein = !avecPlace(d);
              return (
                <Lien
                  key={d}
                  className={`mod-day${d === choisi ? " is-on" : ""}${plein ? " is-full" : ""}`}
                  href={adresse(slug, etat, { date: d, mois: d.slice(0, 7), erreur: undefined })}
                  aria-label={plein ? `${etiquette}, ${T.complet}` : etiquette}
                  aria-current={d === choisi ? "date" : undefined}
                >
                  {jour}
                </Lien>
              );
            })}
          </div>
          {/* Un jour grisé est-il complet ou non réservable ? Chaque marque n'est expliquée que si le mois la montre (essai des agents, 3.12.2026). */}
          <p className="mod-legende" aria-hidden="true">
            {duMois.some((d) => libres.has(d) && !avecPlace(d)) && <span><i className="mod-day is-full">12</i>{T.complet}</span>}
            {duMois.some((d) => !libres.has(d)) && <span><i className="mod-day is-off">12</i>{T.sansVisite}</span>}
          </p>
        </div>
        <Heures date={etat.date}>
          {choisi ? (
            <>
              <b>{majuscule(jourEnLangue(choisi, langue, { annee: false }))}</b>
              <div className="mod-chips">
                {creneaux.map((c) =>
                  c.restantes > 0 ? (
                    <Lien key={c.heure} className={`mod-time${choisi === etat.date && c.heure === etat.heure ? " is-on" : ""}`} aria-current={choisi === etat.date && c.heure === etat.heure ? "true" : undefined} href={adresse(slug, etat, { date: choisi, heure: c.heure, etape: undefined, erreur: undefined })}>
                      <span className="num">{L.heure(c.heure)}</span>
                      <small>
                        {c.restantes <= 4 ? `${T.plusQue} ` : ""}
                        {T.places(c.restantes)}
                      </small>
                    </Lien>
                  ) : (
                    <span key={c.heure} className="mod-time is-full" aria-disabled="true">
                      <span className="num">{L.heure(c.heure)}</span>
                      <small>{T.complet}</small>
                    </span>
                  ),
                )}
              </div>
            </>
          ) : (
            <p className="mod-hint">{m.jours.length ? T.choisirJour : T.aucunJour}</p>
          )}
        </Heures>
      </div>
    </>
  );
}

/** Offre sur demande : le visiteur propose une date et une heure ; la cave confirme ou propose un prix. */
function Souhait({ o, etat, slug, T, min, max }: { o: OffreModule; etat: Etat; slug: string; T: TextesModule; min: string; max: string }) {
  return (
    <Form action={`/r/${slug}`} className="mod-form">
      <Cache etat={etat} sans={["date", "heure", "etape", "erreur"]} />
      <label className="ec-field">
        <span className="ec-label">{T.dateSouhaitee}</span>
        <ChampDate nom="date" libelle={T.dateSouhaitee} aujourdhui={min} min={min} max={max} valeurInitiale={etat.date} textes={T.choix} requis />
      </label>
      <label className="ec-field">
        <span className="ec-label">{T.heureSouhaitee}</span>
        <ChampHeure nom="heure" libelle={T.heureSouhaitee} pas={15} valeurInitiale={etat.heure} textes={T.choix} requis />
      </label>
      <p className="mod-hint">{T.minMax(Math.max(1, o.personnesMin), o.personnesMax)}</p>
      <div className="mod-foot">
        <Lien className="mod-btn mod-btn--quiet" href={adresse(slug, etat, { etape: "offre", erreur: undefined })}>
          {T.retour}
        </Lien>
        <button type="submit" className="mod-btn">
          {T.suivant}
          <Fleche />
        </button>
      </div>
    </Form>
  );
}
