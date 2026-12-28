/**
 * E4.8 — L'e-mail du bilan du mois, tel que la maquette validée (`docs/maquettes/bilan-du-mois/`, D-158) : des règles pures.
 * Trois temps : garder les chiffres utiles, choisir ce qu'on en dit, le rendre pour une boîte mail.
 */
import { libelleMois, majuscule } from "@/domaine/calendrier/format";
import type { DateLocale } from "@/domaine/calendrier/heure";
import { COULEURS_COURRIEL as C, COULEURS_COURRIEL_SOMBRES as S, echapperHtml, NOM_COURRIEL, type MessageRendu } from "@/domaine/notifications/regles";
import { libelleDuree } from "@/domaine/offres/format";
import { mesureIncomplete, PAS_COMPTE, type Bilan, type Chiffre } from "./regles";

/** Sous 3, un chiffre ne s'affiche pas (D-158). */
const SEUIL = 3;
const montre = (n: number | null): n is number => n !== null && n >= SEUIL;

const MINUTES_PAR_JOUR = 1440;

/** Ce qui est gardé avec le message (`messages_cave.details`) : un nouvel essai envoie les mêmes chiffres. `null` : pas compté. */
export type ChiffresCourriel = {
  mois: string;
  /** Le jour d'ouverture, si la cave a ouvert ce mois-là : c'est son premier bilan. */
  ouverteLe: DateLocale | null;
  enLigne: number;
  prises: number;
  soirOuDimanche: number;
  autreLangue: number;
  visites: number;
  personnes: number;
  absences: number;
  /** `null` : la cave n'a pas l'assistant, ou le mois n'est pas mesuré en entier. */
  assistant: { reponses: number | null; tellesQuelles: number | null; delaiMinutes: number | null; delaiMesurees: number | null } | null;
};

export function chiffresCourriel(b: Bilan, { assistant }: { assistant: boolean }): ChiffresCourriel {
  const compte = (c: Chiffre) => (c === PAS_COMPTE ? null : c);
  // Les trois sont comptées ensemble, ou pas du tout : une seule date de début pour le journal.
  const parties = [b.reponses.tellesQuelles, b.reponses.corrigees, b.reponses.automatiques].map(compte);
  return {
    mois: b.mois,
    ouverteLe: b.ouverteLe.startsWith(b.mois) ? b.ouverteLe : null,
    enLigne: b.prises.parCanal.site,
    prises: b.prises.total,
    soirOuDimanche: b.site.soirOuDimanche,
    autreLangue: b.site.autreLangue,
    visites: b.visites.visites,
    personnes: b.visites.personnes,
    absences: b.visites.absences,
    assistant: assistant && !mesureIncomplete(b)
      ? {
          reponses: parties.reduce<number | null>((s, n) => (s === null || n === null ? null : s + n), 0),
          tellesQuelles: compte(b.reponses.tellesQuelles),
          delaiMinutes: compte(b.delai.medianMinutes),
          delaiMesurees: compte(b.delai.mesurees),
        }
      : null,
  };
}

export type LigneBilan = { nombre: string; texte: string; aide: string };
export type ModeleBilan = {
  sujet: string;
  apercu: string;
  titre: string;
  chiffre: number;
  legende: string;
  phrase: string;
  blocs: { titre: string; lignes: LigneBilan[] }[];
  precision: string;
};

/** « 45 min », « 2 h 10 », puis en jours entamés à partir de 48 h. Espaces insécables : le nombre ne se coupe pas. */
function delaiCourt(minutes: number): string {
  const m = Math.max(1, Math.round(minutes));
  const texte = m < 2 * MINUTES_PAR_JOUR ? libelleDuree(m) : `${Math.ceil(m / MINUTES_PAR_JOUR)} jours`;
  return texte.replaceAll(" ", "\u00a0");
}

/** « Bilan de juin 2027 », « Bilan d'août 2027 », « Ton premier bilan, du 17 au 31 août 2027 ». */
function titreBilan(c: ChiffresCourriel, moisEtAnnee: string): string {
  if (!c.ouverteLe) return `Bilan ${/^[aeiou]/.test(moisEtAnnee) ? "d'" : "de "}${moisEtAnnee}`;
  const [annee, mois] = c.mois.split("-").map(Number);
  const premier = Number(c.ouverteLe.slice(8, 10));
  const dernier = new Date(Date.UTC(annee, mois, 0)).getUTCDate();
  return `Ton premier bilan, du ${premier === 1 ? "1er" : premier} au ${dernier} ${moisEtAnnee}`;
}

/** Ce que dit l'e-mail, ou `null` si aucun chiffre principal n'atteint le seuil : rien ne part. */
export function composerBilan(c: ChiffresCourriel): ModeleBilan | null {
  const enLigne = montre(c.enLigne);
  if (!enLigne && !montre(c.visites)) return null;
  const moisEtAnnee = libelleMois(`${c.mois}-01`).toLowerCase();
  const mois = moisEtAnnee.split(" ")[0];
  const visites = `${c.visites} visites, ${c.personnes} personnes attendues`;
  const a = c.assistant;
  const reponses = a && montre(a.reponses) ? a.reponses : null;
  const ligne = (nombre: number | string, texte: string, aide = ""): LigneBilan => ({ nombre: String(nombre), texte, aide });

  const blocs: { titre: string; lignes: (LigneBilan | false | null)[] }[] = [
    enLigne
      ? {
          titre: "",
          lignes: [
            montre(c.soirOuDimanche) && ligne(c.soirOuDimanche, "prises le soir ou le dimanche", "De 18:00 à 8:00, ou un dimanche"),
            montre(c.autreLangue) && ligne(c.autreLangue, "en allemand ou en anglais"),
          ],
        }
      : {
          titre: "",
          lignes: [
            montre(c.prises) && ligne(c.prises, `réservations prises en ${mois}`, "Pour ce mois-là ou pour plus tard"),
            montre(c.absences) && ligne(c.absences, "visites où personne n'est venu"),
          ],
        },
    {
      titre: "L'assistant",
      lignes: [
        a && reponses !== null && ligne(reponses, "réponses préparées et envoyées", montre(a.tellesQuelles) && a.tellesQuelles < reponses ? `Dont ${a.tellesQuelles} sans rien changer` : ""),
        a && a.delaiMinutes !== null && montre(a.delaiMesurees) && ligne(delaiCourt(a.delaiMinutes), "pour répondre à une demande", "La moitié des réponses sont parties dans ce délai"),
      ],
    },
    {
      titre: `À la cave en ${mois}`,
      lignes: [enLigne && montre(c.visites) && ligne(c.personnes, "personnes attendues", `${c.visites} visites${montre(c.absences) ? `, dont ${c.absences} où personne n'est venu` : ""}`)],
    },
  ];
  const commun = {
    titre: titreBilan(c, moisEtAnnee),
    blocs: blocs.map((x) => ({ titre: x.titre, lignes: x.lignes.filter((l): l is LigneBilan => !!l) })).filter((x) => x.lignes.length),
  };
  if (!enLigne) {
    return {
      ...commun,
      sujet: `${majuscule(mois)} : ${visites}`,
      apercu: montre(c.prises) ? `${c.prises} réservations prises dans le mois.` : commun.titre,
      chiffre: c.visites,
      legende: `visites en ${mois}`,
      phrase: `${c.personnes} personnes attendues à la cave.`,
      precision: "",
    };
  }
  const apercu = [montre(c.visites) && `${visites}.`, reponses !== null && `${reponses} réponses de l'assistant envoyées.`].filter(Boolean).join(" ");
  return {
    ...commun,
    sujet: `${majuscule(mois)} : ${c.enLigne} réservations arrivées sans appel`,
    apercu: apercu || `Sur ${c.prises} réservations prises dans le mois.`,
    chiffre: c.enLigne,
    legende: "réservations arrivées sans\u00a0appel",
    phrase: c.enLigne === c.prises ? `Toutes les réservations prises en ${mois}.` : `Les visiteurs ont réservé seuls, en ligne. Ta cave a pris ${c.prises} réservations en tout.`,
    precision: montre(c.visites) ? `Une réservation prise en ${mois} peut être pour un autre mois.` : "",
  };
}

const PIED = "EnCave t'écrit le premier du mois. Pour ne plus recevoir ce bilan : ";
const REGLAGE = "Réglages, Messages";
const BOUTON = "Voir mes réservations";

const POLICE = "-apple-system,'Segoe UI',Roboto,Arial,sans-serif";
const TABLEAU = 'role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"';
/** Le C du logo sur fond sombre (`--logo-vin`) : le cornalin des boutons s'y perdrait. */
const LOGO_VIN_SOMBRE = "#c94a59";
const CSS_SOMBRE = [
  ...(["side", "muted", "surface", "brand"] as const).map((k) => `.b-${k}{background:${S[k]}!important}`),
  ...(["ink", "ink2"] as const).map((k) => `.b-${k}{color:${S[k]}!important}`),
  `.b-vin{color:${LOGO_VIN_SOMBRE}!important}`,
  `.b-line{border-color:${S.line}!important}`,
].join("");

/** L'e-mail : des tableaux et des styles en ligne, pour Outlook ; aucune image. `b-…` : les classes du mode sombre. */
export function rendreBilan(m: ModeleBilan, { caveNom, lien, lienReglages }: { caveNom: string; lien: string; lienReglages: string }): MessageRendu {
  const h = echapperHtml;
  const ligne = (l: LigneBilan) => `<tr>
<td class="b-ink b-line" width="72" valign="top" style="width:72px;padding:12px 12px 12px 0;border-top:1px solid ${C.line};font-size:20px;line-height:24px;font-weight:700;color:${C.ink};white-space:nowrap">${h(l.nombre)}</td>
<td class="b-ink b-line" valign="top" style="padding:12px 0;border-top:1px solid ${C.line};font-size:16px;line-height:24px;color:${C.ink}">${h(l.texte)}${l.aide ? `<br><span class="b-ink2" style="font-size:14px;line-height:20px;color:${C.ink2}">${h(l.aide)}</span>` : ""}</td></tr>`;
  const bloc = (x: ModeleBilan["blocs"][number]) =>
    `${x.titre ? `<h2 class="b-ink" style="margin:28px 0 8px;font-size:16px;line-height:24px;font-weight:700;color:${C.ink}">${h(x.titre)}</h2>` : ""}<table ${TABLEAU}>${x.lignes.map(ligne).join("")}</table>`;
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>${h(m.sujet)}</title><style>:root{color-scheme:light dark}@media (prefers-color-scheme:dark){${CSS_SOMBRE}}</style></head>
<body class="b-side" style="margin:0;padding:0;background:${C.side}"><div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${h(m.apercu)}</div>
<table ${TABLEAU} class="b-side" bgcolor="${C.side}" style="background:${C.side};font-family:${POLICE}"><tr><td align="center" style="padding:20px 10px">
<!--[if mso]><table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table ${TABLEAU} style="max-width:560px;text-align:left"><tr><td class="b-muted" bgcolor="${C.muted}" style="padding:6px;border-radius:20px;background:${C.muted}">
<table ${TABLEAU}><tr><td class="b-surface" bgcolor="${C.surface}" style="padding:24px 20px;border-radius:14px;background:${C.surface}">
<p class="b-ink2" style="margin:0;font-size:14px;line-height:20px;color:${C.ink2}">${NOM_COURRIEL} · ${h(caveNom)}</p>
<p class="b-ink2" style="margin:0 0 20px;font-size:14px;line-height:20px;color:${C.ink2}">${h(m.titre)}</p>
<h1 class="b-ink" style="margin:0;font-weight:800;color:${C.ink}"><span style="display:block;font-size:76px;line-height:76px;letter-spacing:-3px">${m.chiffre}</span> <span style="display:block;margin-top:4px;font-size:22px;line-height:28px;letter-spacing:-0.3px">${h(m.legende)}</span></h1>
<p class="b-ink2" style="margin:8px 0 24px;font-size:16px;line-height:24px;color:${C.ink2}">${h(m.phrase)}</p>
${m.blocs.map(bloc).join("\n")}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:24px"><tr><td class="b-brand" bgcolor="${C.brand}" style="border-radius:10px;background:${C.brand};mso-padding-alt:12px 22px"><a href="${h(lien)}" style="display:inline-block;padding:12px 22px;font-size:16px;line-height:24px;font-weight:600;color:${C.onBrand};text-decoration:none">${BOUTON}</a></td></tr></table>
</td></tr></table>
</td></tr><tr><td class="b-ink2" style="padding:16px 26px 0;font-size:14px;line-height:20px;color:${C.ink2}">${m.precision ? `${h(m.precision)}<br>` : ""}${PIED}<a class="b-ink2" href="${h(lienReglages)}" style="color:${C.ink2};text-decoration:underline">${REGLAGE}</a>.</td></tr></table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`;

  const enTexte = (l: LigneBilan) => `- ${l.nombre} ${l.texte}${l.aide ? ` (${l.aide[0].toLowerCase()}${l.aide.slice(1)})` : ""}`;
  const texte = [
    `EnCave · ${caveNom}`, m.titre, "", `${m.chiffre} ${m.legende}.`, m.phrase,
    ...m.blocs.flatMap((x) => ["", ...(x.titre ? [`${x.titre} :`] : []), ...x.lignes.map(enTexte)]),
    "", `${BOUTON} : ${lien}`, "", "--", ...(m.precision ? [m.precision] : []), `${PIED}${REGLAGE}.`, lienReglages,
  ].join("\n");
  return { sujet: m.sujet, texte, html };
}
