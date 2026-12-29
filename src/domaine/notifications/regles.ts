/**
 * Les règles pures des notifications (E4) : quand un message part, ce qu'il dit, à qui il peut partir.
 * Aucune n'envoie rien : l'envoi passe par `src/db/notifications.ts` et le connecteur Brevo.
 */
import type { EtatPaiement, MoyenPaiement } from "@/domaine/paiement/choix";
import { soldeVisiteur } from "@/domaine/paiement/regles";
import { instantDepuis } from "@/domaine/calendrier/heure";
import { LIBELLES_LANGUE, type Langue, type ModePrix, type TypeOffre } from "@/domaine/offres/choix";
import { formaterChf } from "@/domaine/offres/format";
import type { EtatDevis, StatutReservation, TypeMessage } from "@/domaine/reservations/choix";
import { LIBELLES_ALERTE, LIBELLES_ETAT_ENVOI, MODE_ENVOI_PAR_DEFAUT, MODES_ENVOI, RAPPEL_DELAI_MIN_HEURES, REMARQUE_MAX, type EtatEnvoi, type ModeEnvoi, type TypeAlerte } from "./choix";
import { LIBELLES, LOCALES, MODELES_DEPART, MODELES_REFUS, MODELES_RETRAIT, MOTIFS_TRADUITS, TEXTES_LIEN, TYPE_OFFRE_PAR_LANGUE, type Modele } from "./textes";
import { majuscule } from "@/domaine/calendrier/format";

export * from "./choix";

const HEURE_MS = 3_600_000;

/* ---------- Garde-fou des envois (D-064) ---------- */

export type ConfigEnvoi = {
  mode: ModeEnvoi;
  adressesTest: string[];
  cle: string | null;
  expediteur: string | null;
};

/** Lit le réglage des envois. Un réglage incomplet retombe toujours en mode essai : rien ne part par erreur. */
export function configEnvoi(env: Record<string, string | undefined>): ConfigEnvoi {
  const voulu = (env.EMAILS_MODE ?? "").trim() as ModeEnvoi;
  const cle = env.BREVO_API_KEY?.trim() || null;
  const expediteur = env.EMAILS_EXPEDITEUR?.trim() || null;
  const adressesTest = (env.EMAILS_ADRESSES_TEST ?? "")
    .split(",")
    .map((a) => a.trim().toLowerCase())
    .filter(Boolean);
  const complet = cle !== null && expediteur !== null && (voulu !== "test" || adressesTest.length > 0);
  const mode = MODES_ENVOI.includes(voulu) && (voulu === MODE_ENVOI_PAR_DEFAUT || complet) ? voulu : MODE_ENVOI_PAR_DEFAUT;
  return { mode, adressesTest, cle, expediteur };
}

/**
 * Une cave de démonstration n'atteint jamais une vraie boîte, même en réel : ses e-mails vont à l'adresse de test,
 * ou sont simulés s'il n'y en a pas. Tout envoi au nom d'une cave passe par ici (gardé par `envois-caves.test.ts`).
 */
export function configPourCave(c: ConfigEnvoi, demonstration: boolean): ConfigEnvoi {
  if (!demonstration || c.mode !== "reel") return c;
  return { ...c, mode: c.adressesTest.length ? "test" : "essai" };
}

/** Ce qu'on fait d'un message vers cette adresse. */
export function decisionEnvoi(c: ConfigEnvoi, destinataire: string | null): "envoyer" | "simuler" | "bloquer" | "sans_adresse" {
  if (!destinataire) return "sans_adresse";
  if (c.mode === "essai") return "simuler";
  return "envoyer";
}

/** Un e-mail tel que le connecteur l'envoie (structure de `src/connecteurs/brevo/client.ts`). */
type EmailSortant = { a: { nom: string; email: string }; repondreA?: { nom: string; email: string } | null; sujet: string };

/**
 * Mode test (D-082) : un e-mail vers une adresse de test part tel quel ; tout autre part vers la première adresse
 * de test, jamais vers un visiteur ou une cave, et son sujet dit à qui il était destiné. Pas de « répondre à » :
 * une réponse de Sam ne peut pas atteindre une vraie cave. Dans les autres modes, l'e-mail est rendu tel quel.
 */
export function redirigerEnTest<E extends EmailSortant>(c: ConfigEnvoi, e: E): E {
  if (c.mode !== "test") return e;
  const test = c.adressesTest[0];
  if (!test) throw new Error("Mode test sans adresse de test : rien ne part.");
  if (c.adressesTest.includes(e.a.email.trim().toLowerCase())) return { ...e, repondreA: null };
  return { ...e, a: { nom: e.a.nom, email: test }, repondreA: null, sujet: `[Test · pour ${e.a.email}] ${e.sujet}` };
}

export type DecisionEnvoi = ReturnType<typeof decisionEnvoi>;

/** L'état où un message retenu par le garde-fou est rangé, et ce qui est noté sur lui. */
export const ETAT_DE: Record<Exclude<DecisionEnvoi, "envoyer">, EtatEnvoi> = { simuler: "simule", bloquer: "bloque", sans_adresse: "bloque" };
export const ERREUR_DE: Partial<Record<DecisionEnvoi, string>> = { sans_adresse: "Pas d'adresse e-mail.", bloquer: "Envoi retenu." };

/**
 * Ce que la fiche dit d'un message. Un message tout juste préparé part juste après l'affichage :
 * on montre déjà ce que le garde-fou en fera, pour ne jamais laisser croire qu'il part (campagne 3 du 3.12.2026).
 */
export function libelleEnvoi(
  m: { etat: EtatEnvoi; erreur: string | null; envoyeLe: Date | null },
  c: ConfigEnvoi,
  destinataire: string | null,
  formaterHeure: (d: Date) => string,
  cible: "visiteur" | "cave" = "visiteur",
): string {
  if (m.envoyeLe) return `Envoyé le ${formaterHeure(m.envoyeLe)}`;
  if (m.etat === "bloque" && m.erreur?.includes("visite passée")) return "Visite déjà passée avant la validation de ta cave";
  if (m.erreur === ERREUR_DE.sans_adresse || (!destinataire && ["bloque", "a_envoyer"].includes(m.etat))) {
    return cible === "cave" ? "Pas d’adresse d’alerte pour la cave" : "Pas d’adresse e-mail pour ce visiteur";
  }
  if (m.etat === "bloque" && m.erreur === ERREUR_DE.bloquer) {
    return c.mode === "reel" ? "Non envoyé" : "Non envoyé : les e-mails ne sont pas encore ouverts aux vrais visiteurs";
  }
  if (m.erreur) return m.erreur;
  if (m.etat === "a_envoyer") {
    const d = decisionEnvoi(c, destinataire);
    if (d !== "envoyer") return ERREUR_DE[d] ?? LIBELLES_ETAT_ENVOI[ETAT_DE[d]];
  }
  return LIBELLES_ETAT_ENVOI[m.etat];
}

/* ---------- Quand ---------- */

/** E4.2 — Rappel la veille : réservation confirmée pour demain, prise au moins 24 heures avant la visite. */
export function rappelDu(r: { statut: StatutReservation; date: string; heure: string; creeeLe: Date }, demain: string): boolean {
  if (r.statut !== "confirmee" || r.date !== demain) return false;
  const debut = instantDepuis(r.date, r.heure);
  return !!debut && debut.getTime() - r.creeeLe.getTime() >= RAPPEL_DELAI_MIN_HEURES * HEURE_MS;
}

export type EtatLien = "modifiable" | "trop_tard" | "passee" | "annulee" | "devis" | "attente";

/** E4.3 — Ce que le visiteur peut faire avec son lien, selon les conditions d'annulation de l'offre. */
export function etatLien(
  r: { statut: StatutReservation; date: string; heure: string; devis: EtatDevis | null },
  annulationGratuiteHeures: number,
  maintenant: Date,
): EtatLien {
  if (r.statut === "annulee_cave" || r.statut === "annulee_visiteur") return "annulee";
  const debut = instantDepuis(r.date, r.heure) ?? maintenant;
  if (debut <= maintenant || r.statut === "venue" || r.statut === "absente") return "passee";
  if (r.statut === "demandee") return r.devis === "envoye" ? "devis" : "attente";
  return debut.getTime() - maintenant.getTime() >= annulationGratuiteHeures * HEURE_MS ? "modifiable" : "trop_tard";
}

/* ---------- Ce que dit un message au visiteur ---------- */

export type OptionPrise = { nom: string; quantite: number };

/** « 2 × Planchette, 1 × Raclette » ; vide sans option. */
export const listeOptions = (options: OptionPrise[] = []) => options.map((o) => `${o.quantite}\u00a0× ${o.nom}`).join(", ");

export type DonneesMessage = {
  etat?: EtatLien;
  remboursement?: EtatPaiement;
  type: TypeMessage;
  langue: Langue;
  /** `email` : la cave a une adresse, donc le visiteur peut répondre au message. */
  cave: { nom: string; telephone: string | null; signature: string; email: boolean };
  /** Titre relu dans la langue du visiteur ; `null` s'il n'existe pas (jamais le titre français à sa place). */
  offreTitre: string | null;
  typeOffre: TypeOffre;
  date: string;
  heure: string;
  personnes: number;
  lieu: string;
  /** Accès, parking (E1.6) : le texte français de la cave, tel quel. */
  infosPratiques?: string;
  modePrix: ModePrix;
  montantCentimes: number | null;
  /** Les options prises (E1.5), déjà dans la langue du visiteur. */
  options?: OptionPrise[];
  numero: number;
  nom: string;
  /** Le lien personnel (E4.3). */
  lien: string | null;
  details: Record<string, unknown>;
  /** Le modèle de la cave (E4.6) ; sinon celui de départ. */
  modele?: Modele | null;
  /** E8.5 — Ce qui est payé en ligne (remboursements déduits) et par quel moyen : le reçu tient dans le message. */
  paye?: PayeVisiteur | null;
};

export type MessageRendu = { sujet: string; texte: string; html: string };

/**
 * Les couleurs des e-mails : les valeurs claires des jetons du design system (`src/styles/tokens.css`).
 * Les logiciels de messagerie ignorent les variables CSS : elles sont recopiées ici, et seulement ici.
 */
export const COULEURS_COURRIEL = { brand: "#8a1c2c", onBrand: "#ffffff", ink: "#1c1917", ink2: "#5f5750", surface: "#ffffff", side: "#f6f2ee", muted: "#f1ede8", line: "#ebe5de" } as const;
/** Les mêmes jetons en mode sombre, pour les e-mails qui le suivent. */
export const COULEURS_COURRIEL_SOMBRES = { brand: "#a8283c", onBrand: "#ffffff", ink: "#f2eee9", ink2: "#b9b1a9", surface: "#1a1716", side: "#131110", muted: "#292523", line: "#2c2825" } as const;

export const echapperHtml = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** « Samstag, 19. Dezember 2026 », « samedi 19 décembre 2026 », « Saturday 19 December 2026 ». */
export function jourEnLangue(date: string, langue: Langue, { annee = true } = {}): string {
  const [a, m, j] = date.split("-").map(Number);
  // « fr-CH » met une virgule après le jour dès que l'année est là ; on écrit « samedi 26 décembre 2026 ».
  return new Intl.DateTimeFormat(langue === "fr" ? "fr" : LOCALES[langue], { weekday: "long", day: "numeric", month: "long", ...(annee ? { year: "numeric" } : {}), timeZone: "UTC" }).format(
    new Date(Date.UTC(a, m - 1, j)),
  );
}

const deuxPoints = (langue: Langue) => (langue === "fr" ? " : " : ": ");

function remplir(gabarit: string, v: { offre: string; date: string; cave: string }): string {
  return gabarit.replace(/\{offre\}/g, v.offre).replace(/\{date\}/g, v.date).replace(/\{cave\}/g, v.cave);
}

/** La ligne du motif d'annulation, dans la langue du visiteur ; un motif libre part tel quel, et le dit. */
function motifPour(motif: unknown, langue: Langue): [string, string] | null {
  if (typeof motif !== "string" || !motif.trim()) return null;
  const traduit = MOTIFS_TRADUITS[motif.trim()];
  return traduit ? [LIBELLES[langue].motif, traduit[langue]] : [LIBELLES[langue].motifEnFrancais, motif.trim()];
}

/** Les anciens messages ne contiennent parfois que les deux dates. */
function changements(details: Record<string, unknown>, langue: Langue): string[] {
  const { de, vers, heureAvant, heure, personnesAvant, personnes } = details;
  const L = LIBELLES[langue];
  const lignes: string[] = [];
  if (typeof de === "string" && typeof vers === "string" && de !== vers)
    lignes.push(`${jourEnLangue(de, langue)} → ${jourEnLangue(vers, langue)}`);
  if (typeof heureAvant === "string" && typeof heure === "string" && heureAvant !== heure)
    lignes.push(`${L.heure(heureAvant)} → ${L.heure(heure)}`);
  if (typeof personnesAvant === "number" && typeof personnes === "number" && personnesAvant !== personnes)
    lignes.push(`${L.personnes(personnesAvant)} → ${L.personnes(personnes)}`);
  return lignes;
}

/** E8 — Payé en ligne, remboursements déduits (`centimes`) et sans les déduire (`verse`) ; le moyen du dernier paiement. */
export type PayeVisiteur = { centimes: number; verse: number; moyen: MoyenPaiement | null };

const payeEnLigne = (paye: PayeVisiteur, L: (typeof LIBELLES)[Langue]) => L.paye(formaterChf(paye.centimes), paye.moyen ? L.moyens[paye.moyen] : "");

/** Le montant dit au visiteur, le même dans ses messages, sur son lien et après sa réservation. Vide : pas encore de prix. */
export function montantVisiteur(total: number | null, paye: PayeVisiteur | null, langue: Langue): string | null {
  const L = LIBELLES[langue];
  if (paye && paye.centimes > 0) {
    const solde = total === null ? 0 : soldeVisiteur(total, paye.verse);
    return `${payeEnLigne(paye, L)}${solde > 0 ? `, ${L.solde(formaterChf(solde))}` : ""}`;
  }
  if (total === null) return null;
  if (total === 0) return L.gratuit;
  // Tout a été rendu et la visite tient toujours : le prix, sans dire de le régler sur place.
  if (paye && paye.verse > 0) return formaterChf(total);
  return L.surPlace(formaterChf(total));
}

/** E4.1 — Le message au visiteur, en texte et en HTML, entièrement dans sa langue. */
export function rendreMessageVisiteur(d: DonneesMessage): MessageRendu {
  const L = LIBELLES[d.langue];
  const sep = deuxPoints(d.langue);
  const offre = d.offreTitre ?? TYPE_OFFRE_PAR_LANGUE[d.langue][d.typeOffre];
  const jour = jourEnLangue(d.date, d.langue);
  // Un refus ou un retrait de demande a ses propres mots (E3.7), sauf si la cave a réécrit son message d'annulation.
  const depart = MODELES_DEPART[d.type][d.langue];
  const reecrit = !!d.modele && (d.modele.sujet !== depart.sujet || d.modele.texte !== depart.texte);
  const demande = d.type !== "annulation" || reecrit ? null : d.details.refus === true ? MODELES_REFUS : d.details.retrait === true ? MODELES_RETRAIT : null;
  const defaut = demande ? demande[d.langue] : depart;
  const modele = reecrit ? d.modele! : defaut;
  const v = { offre, date: jour, cave: d.cave.nom };
  const etat = d.remboursement === "reussi" && d.details.remboursementDiffere ? "en_attente" : d.remboursement;
  const remboursement = etat === "reussi" ? L.rembourse
    : etat === "en_attente" ? L.lance
    : etat ? L.echec : L.inconnu;
  const titre = d.type === "remboursement" && d.remboursement && modele.sujet === defaut.sujet
    ? remboursement : remplir(modele.sujet, v).trim();
  const visite = d.type === "remboursement" ? `${L.visite} ${jour}` : jour;
  const sujet = modele.sujet === defaut.sujet ? `${titre} · ${visite}, ${L.heure(d.heure)}` : titre;
  const tel = d.cave.telephone?.trim();
  // E2.4 — La cave ferme : elle s'occupe de la suite. Ni lieu, ni option, ni solde, ni lien pour annuler.
  const fermeture = d.type === "fermeture";
  const paragraphe = `${remplir(modele.texte, v).trim()} ${fermeture ? L.fermetureSuite(d.cave.email, tel) : ""}`.trim();

  const merci = d.type === "remerciement";
  const lignes: [string, string][] = merci ? [] : [
    [L.offre, offre],
    [L.date, `${majuscule(jour)}, ${L.heure(d.heure)}`],
    [L.qui, L.personnes(d.personnes)],
  ];
  if (!merci && !fermeture && d.lieu.trim()) lignes.push([L.lieu, d.lieu.trim()]);
  const prises = listeOptions(d.options);
  if (prises && !merci && !fermeture && d.type !== "annulation" && d.type !== "remboursement") lignes.push([L.options, prises]);
  if (merci) {
    // E7.4 et E7.5 : un merci, sans détail de réservation ; le lien d'avis seulement s'il est joint.
  } else if (d.type === "devis") {
    const prix = Number(d.details.prixCentimes);
    const total = Number(d.details.montantCentimes);
    if (prix > 0 && total > 0) lignes.push([L.montant, L.prixPropose(formaterChf(prix), formaterChf(total))]);
  } else if (d.type === "remboursement") {
    const c = Number(d.details.montantCentimes);
    if (c > 0) lignes.push([remboursement, formaterChf(c)]);
  } else if (fermeture) {
    if (d.paye && d.paye.centimes > 0) lignes.push([L.montant, payeEnLigne(d.paye, L)]);
  } else if (d.type !== "annulation") {
    const montant = montantVisiteur(d.modePrix === "gratuit" ? 0 : d.montantCentimes, d.paye ?? null, d.langue);
    if (montant) lignes.push([L.montant, montant]);
  }
  if (!merci) lignes.push([L.numero, String(d.numero)]);

  // Un message repris plus tard ne montre plus un changement que la réservation a dépassé.
  const actuel = (cle: string, valeur: unknown) => (d.details[cle] === valeur ? valeur : undefined);
  const extra = d.type === "modification"
    ? changements({ ...d.details, vers: actuel("vers", d.date), heure: actuel("heure", d.heure), personnes: actuel("personnes", d.personnes) }, d.langue)
    : [];
  const ferme = d.type === "rappel" && d.etat !== "modifiable";
  if (etat === "echoue" || etat === "annule") extra.push(L.aideRemboursement);
  if (d.type === "rappel" && d.etat !== "passee") extra.push(ferme || !d.lien ? L.contact : L.ouvert);
  if (d.type === "annulation") {
    const motif = motifPour(d.details.motif, d.langue);
    if (motif) lignes.push(motif);
    // E8.3 — Le remboursement parti avec l'annulation.
    const rembourse = Number(d.details.rembourseCentimes);
    if (rembourse > 0) lignes.push([remboursement, formaterChf(rembourse)]);
  }
  // Le mot de la cave part tel quel dans toutes les langues ; une ligne l'annonce dans celle du visiteur.
  if ((d.type === "annulation" || fermeture) && typeof d.details.mot === "string" && d.details.mot.trim())
    extra.push(...(L.motDeLaCave ? [L.motDeLaCave] : []), d.details.mot.trim());

  // S4 — Comme le mot de la cave (D-156) : tel quel, annoncé dans la langue du visiteur.
  const infos = ["confirmation", "modification", "rappel"].includes(d.type) ? (d.infosPratiques ?? "").trim().replace(/\r\n?/g, "\n") : "";
  const infosTitre = d.langue === "fr" ? L.infos : L.infosEnFrancais;

  const boutons: [string, string][] = [];
  if (merci) {
    if (typeof d.details.avis === "string" && /^https:\/\//.test(d.details.avis)) boutons.push([L.avis, d.details.avis]);
  } else if (fermeture) {
    // Rien à toucher : le visiteur répond ou appelle.
  } else if (d.lien && d.type === "devis") boutons.push([TEXTES_LIEN[d.langue].accepter, d.lien]);
  else if (d.lien && d.type === "demande_recue") boutons.push([L.demande, d.lien]);
  else if (d.lien && d.type !== "annulation" && d.type !== "remboursement") {
    if (!ferme) boutons.push([L.gerer, d.lien]);
    boutons.push([L.agenda, `${d.lien}/agenda.ics`]);
  }

  const salut = d.nom.trim() ? `${L.bonjour} ${d.nom.trim()},` : `${L.bonjour},`;
  // Le nom de la cave une seule fois dans la signature (campagne métier du 3.12.2026 : il apparaissait deux fois).
  const qui = d.cave.signature.trim();
  const fin = ["confirmation", "modification", "rappel"].includes(d.type) ? L.aBientot : L.salutations;
  const signature = [fin, qui || (tel ? `${d.cave.nom} · ${tel}` : d.cave.nom), ...(qui ? [tel ? `${d.cave.nom} · ${tel}` : d.cave.nom] : [])];

  const texte = [
    salut,
    "",
    paragraphe,
    ...extra.flatMap((e) => ["", e]),
    "",
    ...lignes.map(([k, val]) => `${k}${sep}${val}`),
    ...(infos ? ["", `${infosTitre}${sep.trimEnd()}`, infos] : []),
    ...(boutons.length ? ["", ...boutons.map(([k, u]) => `${k}${sep}${u}`)] : []),
    "",
    ...signature,
    "",
    "--",
    L.pied(d.cave.nom),
  ].join("\n");

  const h = echapperHtml;
  const html = `<!doctype html><html lang="${d.langue}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${h(sujet)}</title></head>
<body style="margin:0;padding:24px 12px;background:${COULEURS_COURRIEL.side};font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:${COULEURS_COURRIEL.ink}">
<div style="max-width:560px;margin:0 auto;background:${COULEURS_COURRIEL.surface};border-radius:12px;overflow:hidden">
<div style="padding:16px 24px;background:${COULEURS_COURRIEL.brand};color:${COULEURS_COURRIEL.onBrand};font-weight:600">${h(d.cave.nom)}</div>
<div style="padding:24px;line-height:1.5;font-size:16px">
<h1 style="font-size:20px;margin:0 0 16px">${h(sujet)}</h1>
<p style="margin:0 0 12px">${h(salut)}</p>
<p style="margin:0 0 16px">${h(paragraphe)}</p>
${extra.map((e) => `<p style="margin:0 0 16px">${h(e).replace(/\r?\n/g, "<br>")}</p>`).join("")}
<table role="presentation" style="width:100%;border-collapse:collapse;margin:0 0 20px">${lignes
    .map(([k, val]) => `<tr><td style="padding:6px 12px 6px 0;color:${COULEURS_COURRIEL.ink2};vertical-align:top;white-space:nowrap">${h(k)}</td><td style="padding:6px 0">${h(val)}</td></tr>`)
    .join("")}</table>
${infos ? `<p style="margin:0 0 20px"><span style="color:${COULEURS_COURRIEL.ink2}">${h(infosTitre)}</span><br><span lang="fr">${h(infos).replace(/\n/g, "<br>")}</span></p>` : ""}${boutons
  .map(
    ([k, u], i) =>
      `<a href="${h(u)}" style="display:inline-block;margin:0 8px 8px 0;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:600;${i === 0 ? `background:${COULEURS_COURRIEL.brand};color:${COULEURS_COURRIEL.onBrand}` : `background:${COULEURS_COURRIEL.muted};color:${COULEURS_COURRIEL.ink}`}">${h(k)}</a>`,
  )
  .join("")}
<p style="margin:20px 0 0">${signature.map(h).join("<br>")}</p>
</div>
<div style="padding:16px 24px;font-size:13px;color:${COULEURS_COURRIEL.ink2};border-top:1px solid ${COULEURS_COURRIEL.line}">${h(L.pied(d.cave.nom))}</div>
</div></body></html>`;

  return { sujet, texte, html };
}

/* ---------- Ce que reçoit la cave (en français, sa langue) ---------- */

export type DonneesAlerte = {
  type: Exclude<TypeAlerte, "resume">;
  caveNom: string;
  titreOffre: string;
  date: string;
  heure: string;
  personnes: number;
  nom: string;
  langue: Langue;
  lien: string;
  /** E5 — Une demande arrivée en ligne (à valider ou à chiffrer), pas une réservation confirmée. */
  demande?: boolean;
  details?: Record<string, unknown>;
  /** Ce que la cave doit préparer, et comment joindre le visiteur : dit pour une nouvelle réservation. */
  options?: OptionPrise[];
  remarques?: string;
  telephone?: string | null;
  email?: string | null;
};

/** Les options et la remarque du visiteur, pour la cave. Une longue remarque est coupée. */
function aPreparer(r: { options?: OptionPrise[]; remarques?: string }): string[] {
  const t = (r.remarques ?? "").trim().replace(/\s+/g, " ");
  const remarque = t.length > REMARQUE_MAX ? `${t.slice(0, REMARQUE_MAX).trimEnd()}…` : t;
  return [listeOptions(r.options), remarque && `« ${remarque} »`].filter(Boolean);
}

const SUJETS_ALERTE: Record<Exclude<TypeAlerte, "resume">, string> = {
  nouvelle: "Nouvelle réservation",
  modification: "Réservation modifiée",
  annulation: "Annulation",
  demande: "Demande en attente",
};

/**
 * Le nom d'EnCave dans un e-mail à une cave (D-168) : écrit, le C en cornalin. Pas d'image : beaucoup de boîtes les bloquent.
 * `b-ink` et `b-vin` : les classes du mode sombre du bilan.
 */
export const NOM_COURRIEL = `<span class="b-ink" style="font-family:Georgia,'Times New Roman',serif;font-size:18px;font-weight:700;color:${COULEURS_COURRIEL.ink}">En<span class="b-vin" style="color:${COULEURS_COURRIEL.brand}">C</span>ave</span>`;

/** E4.4 — L'alerte à la cave. */
export function rendreAlerte(a: DonneesAlerte): MessageRendu {
  const jour = jourEnLangue(a.date, "fr", { annee: false });
  const titre = a.type === "nouvelle" && a.demande ? "Nouvelle demande en ligne, à traiter" : SUJETS_ALERTE[a.type];
  const sujet = `${titre} · ${jour}, ${a.heure} · ${a.personnes} pers.`;
  const lignes = [
    `${a.titreOffre}`,
    `${majuscule(jour)}, ${a.heure} · ${a.personnes} pers. · ${LIBELLES_LANGUE[a.langue].toLowerCase()}`,
    a.nom,
    ...(a.type === "nouvelle" ? [[a.telephone, a.email].filter(Boolean).join(" · "), ...aPreparer(a)].filter(Boolean) : []),
    ...(a.type === "modification" ? changements(a.details ?? {}, "fr") : []),
    "",
    `Ouvrir dans EnCave : ${a.lien}`,
  ];
  const texte = lignes.join("\n");
  return { sujet, texte, html: htmlCave(a.caveNom, titre, lignes.slice(0, -2), a.lien) };
}

export type LigneResume = { heure: string; titreOffre: string; nom: string; personnes: number; langue: Langue; statut: StatutReservation; options?: OptionPrise[]; remarques?: string };

/** E4.5 — Le résumé du soir : qui vient demain. */
export function rendreResume(r: { caveNom: string; date: string; lignes: LigneResume[]; lien: string }): MessageRendu {
  const jour = jourEnLangue(r.date, "fr", { annee: false });
  const triees = [...r.lignes].sort((a, b) => a.heure.localeCompare(b.heure));
  const confirmees = triees.filter((l) => l.statut === "confirmee");
  const demandes = triees.filter((l) => l.statut === "demandee");
  const total = confirmees.reduce((s, l) => s + l.personnes, 0);
  const bilan = total === 0 ? "aucune réservation confirmée" : total === 1 ? "1 personne confirmée" : `${total} personnes confirmées`;
  const sujet = `Demain, ${jour} : ${bilan}`;
  const ligne = (l: LigneResume) => [`${l.heure} ${l.titreOffre} : ${l.nom}, ${l.personnes} pers., ${LIBELLES_LANGUE[l.langue].toLowerCase()}`, ...aPreparer(l)].join(" · ");
  const corps = [majuscule(bilan), ...confirmees.map(ligne)];
  if (demandes.length) corps.push("", `${demandes.length} ${demandes.length > 1 ? "demandes" : "demande"} à valider`, ...demandes.map(ligne));
  const texte = [...corps, "", `Ouvrir l'agenda : ${r.lien}`].join("\n");
  return { sujet, texte, html: htmlCave(r.caveNom, majuscule(`demain, ${jour}`), corps, r.lien) };
}

function htmlCave(cave: string, titre: string, lignes: string[], lien: string): string {
  const h = echapperHtml;
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${h(titre)}</title></head>
<body style="margin:0;padding:24px 12px;background:${COULEURS_COURRIEL.side};font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:${COULEURS_COURRIEL.ink}">
<div style="max-width:560px;margin:0 auto;background:${COULEURS_COURRIEL.surface};border-radius:12px;padding:24px;line-height:1.5">
<p style="margin:0 0 4px;color:${COULEURS_COURRIEL.ink2};font-size:14px">${NOM_COURRIEL} · ${h(cave)}</p>
<h1 style="font-size:20px;margin:0 0 16px">${h(titre)}</h1>
${lignes.map((l) => (l ? `<p style="margin:0 0 6px">${h(l)}</p>` : `<div style="height:10px"></div>`)).join("")}
<p style="margin:20px 0 0"><a href="${h(lien)}" style="display:inline-block;padding:12px 18px;border-radius:8px;background:${COULEURS_COURRIEL.brand};color:${COULEURS_COURRIEL.onBrand};text-decoration:none;font-weight:600">Ouvrir dans EnCave</a></p>
</div></body></html>`;
}

/** Les libellés des réglages d'alerte, dans l'ordre de la maquette. */
export const ALERTES_REGLABLES = (Object.keys(LIBELLES_ALERTE) as TypeAlerte[]).map((t) => ({ type: t, libelle: LIBELLES_ALERTE[t] }));
