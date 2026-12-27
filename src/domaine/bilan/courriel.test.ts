import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COULEURS_COURRIEL, COULEURS_COURRIEL_SOMBRES, NOM_COURRIEL } from "@/domaine/notifications/regles";
import { chiffresCourriel, composerBilan, rendreBilan } from "./courriel";
import { calculerBilan, PAS_COMPTE, type Bilan } from "./regles";

const LIENS = { lien: "https://encave.test/cave/trois-murets/reservations", lienReglages: "https://encave.test/cave/trois-murets/reglages/messages" };

type Chiffres = { mois?: string; ouverteLe?: string; canaux: number[]; soir?: number; langues?: number; visites?: number; personnes?: number; absents?: number; reponses?: number[]; delai?: number; delaiSur?: number };

/** Un bilan calculé, avec les chiffres d'un cas de la maquette. Canaux : site, téléphone, e-mail, sur place. */
function bilan(c: Chiffres): Bilan {
  const mois = c.mois ?? "2027-06";
  const vide = calculerBilan({ ouverteLe: new Date(`${c.ouverteLe ?? "2027-01-04"}T09:00:00Z`), reservations: [], demandes: [], questions: [], gestes: [] }, mois, new Date("2028-01-01T17:00:00Z"));
  const [site, telephone = 0, email = 0, surPlace = 0] = c.canaux;
  const [tellesQuelles, corrigees, automatiques] = c.reponses ?? [0, 0, 0];
  return {
    ...vide,
    visites: { visites: c.visites ?? 0, personnes: c.personnes ?? 0, absences: c.absents ?? 0 },
    prises: { ...vide.prises, total: site + telephone + email + surPlace, parCanal: { ...vide.prises.parCanal, site, telephone, email, sur_place: surPlace } },
    site: { soirOuDimanche: c.soir ?? 0, autreLangue: c.langues ?? 0 },
    reponses: { ...vide.reponses, tellesQuelles, corrigees, automatiques },
    delai: { medianMinutes: c.delai ?? PAS_COMPTE, mesurees: c.delaiSur ?? 0 },
  };
}

const composer = (b: Bilan, assistant = true) => composerBilan(chiffresCourriel(b, { assistant }));
const rendre = (b: Bilan, { assistant = true, caveNom = "Cave des Trois Murets" } = {}) => rendreBilan(composer(b, assistant)!, { caveNom, ...LIENS });

const JUIN: Chiffres = { canaux: [14, 6, 2, 1], soir: 8, langues: 5, visites: 21, personnes: 84, absents: 3, reponses: [6, 3, 0], delai: 130, delaiSur: 11 };
const lignes = (b: Bilan, assistant = true) => composer(b, assistant)!.blocs.flatMap((x) => x.lignes);

describe("E4.8 — l'e-mail du bilan, comme la maquette", () => {
  it("bon mois : le grand chiffre, cinq lignes et l'aperçu", () => {
    const m = composer(bilan(JUIN))!;
    expect(m).toMatchObject({ titre: "Bilan de juin 2027", chiffre: 14, sujet: "Juin : 14 réservations arrivées sans appel", apercu: "21 visites, 84 personnes attendues. 9 réponses de l'assistant envoyées." });
    expect(lignes(bilan(JUIN)).map((l) => l.nombre)).toEqual(["8", "5", "9", "2\u00a0h\u00a010", "84"]);
    expect(lignes(bilan(JUIN))[2].aide).toBe("Dont 6 sans rien changer");
    const { sujet, html } = rendre(bilan(JUIN));
    expect(sujet).toBe(m.sujet);
    for (const mot of [">14<", ">2\u00a0h\u00a010<", ">84<", m.apercu, `href="${LIENS.lien}"`, `href="${LIENS.lienReglages}"`]) expect(html).toContain(mot);
  });

  it("décembre 2026, mesuré depuis le 25 : pas de bloc assistant ; une cave ouverte le 26, si", () => {
    const decembre = { ...JUIN, mois: "2026-12" };
    expect(rendre(bilan({ ...decembre, ouverteLe: "2026-12-02" })).texte).not.toContain("assistant");
    expect(rendre(bilan({ ...decembre, ouverteLe: "2026-12-26" })).texte).toContain("L'assistant");
  });

  it("assistant coupé : le mot n'apparaît nulle part", () => {
    const { html, texte, sujet } = rendre(bilan(JUIN), { assistant: false });
    expect(sujet + html + texte).not.toMatch(/assistant/i);
    expect(texte).toContain("- 84 personnes attendues");
  });

  it("premier mois : les dates sont écrites, aucun chiffre sous 3", () => {
    const aout = bilan({ mois: "2027-08", ouverteLe: "2027-08-17", canaux: [4, 2, 0, 1], soir: 2, langues: 1, visites: 5, personnes: 17, absents: 1, reponses: [1, 1, 0], delai: 45, delaiSur: 2 });
    expect(composer(aout)).toMatchObject({ titre: "Ton premier bilan, du 17 au 31 août 2027", chiffre: 4 });
    expect(lignes(aout)).toEqual([{ nombre: "17", texte: "personnes attendues", aide: "5 visites" }]);
    expect(composer(bilan({ mois: "2027-02", ouverteLe: "2027-02-01", canaux: [4] }))!.titre).toBe("Ton premier bilan, du 1er au 28 février 2027");
  });

  it("petit mois : les visites prennent la place", () => {
    const novembre = bilan({ mois: "2027-11", canaux: [2, 3], soir: 1, visites: 4, personnes: 13 });
    expect(composer(novembre)).toMatchObject({ chiffre: 4, legende: "visites en novembre", sujet: "Novembre : 4 visites, 13 personnes attendues", apercu: "5 réservations prises dans le mois.", precision: "" });
    expect(lignes(novembre)).toEqual([{ nombre: "5", texte: "réservations prises en novembre", aide: "Pour ce mois-là ou pour plus tard" }]);
  });

  it("2 en ligne et 2 visites : aucun e-mail", () => {
    expect(composer(bilan({ canaux: [2, 9], visites: 2, personnes: 30 }))).toBeNull();
  });

  it("délai sur 2 réponses, ou pas compté : la ligne est absente, jamais 0", () => {
    const textes = (b: Bilan) => lignes(b).map((l) => l.texte);
    expect(textes(bilan({ ...JUIN, delaiSur: 2 }))).not.toContain("pour répondre à une demande");
    const juin = bilan(JUIN);
    const pasCompte: Bilan = { ...juin, reponses: { ...juin.reponses, tellesQuelles: PAS_COMPTE, corrigees: PAS_COMPTE, automatiques: PAS_COMPTE }, delai: { medianMinutes: 130, mesurees: PAS_COMPTE } };
    expect(composer(pasCompte)!.blocs.map((x) => x.titre)).toEqual(["", "À la cave en juin"]);
    expect(rendre(pasCompte).texte).not.toMatch(/assistant|pas compté|\b0\b/);
  });

  it("le délai se lit : moins d'une minute, demi-minute, plus de deux jours", () => {
    const delai = (minutes: number) => lignes(bilan({ ...JUIN, delai: minutes })).find((l) => l.texte === "pour répondre à une demande")!.nombre;
    expect([0.2, 45.5, 120, 2879, 2880, 4000].map(delai)).toEqual(["1\u00a0min", "46\u00a0min", "2\u00a0h", "47\u00a0h\u00a059", "2\u00a0jours", "3\u00a0jours"]);
  });

  it("avril, août, octobre : « d'avril »", () => {
    const titre = (mois: string) => composer(bilan({ mois, canaux: [3] }))!.titre;
    expect(["2027-04", "2027-08", "2027-10", "2027-05"].map(titre)).toEqual(["Bilan d'avril 2027", "Bilan d'août 2027", "Bilan d'octobre 2027", "Bilan de mai 2027"]);
  });

  it("le HTML tient dans une boîte mail : nom échappé, aucune image, aucune variable, un mode sombre", () => {
    const { html } = rendre(bilan(JUIN), { caveNom: "<b>&" });
    expect(html).toContain(`${NOM_COURRIEL} · &lt;b&gt;&amp;<`);
    expect(html).not.toMatch(/<b>|<img|var\(/);
    expect(html).toContain("prefers-color-scheme:dark");
  });

  it("les couleurs des e-mails sont celles du design system, en clair et en sombre", () => {
    const jetons = readFileSync("src/styles/tokens.css", "utf8");
    const noms = { brand: "brand", onBrand: "on-brand", ink: "ink", ink2: "ink-2", surface: "surface", side: "surface-side", muted: "surface-muted", line: "line" } as const;
    for (const [cle, jeton] of Object.entries(noms) as [keyof typeof noms, string][]) {
      expect(jetons).toContain(`--${jeton}:light-dark(${COULEURS_COURRIEL[cle]},${COULEURS_COURRIEL_SOMBRES[cle]});`);
    }
  });

  it("version texte du bon mois : celle de la maquette, avec les deux adresses", () => {
    expect(rendre(bilan(JUIN)).texte.replaceAll("\u00a0", " ")).toBe(`EnCave · Cave des Trois Murets
Bilan de juin 2027

14 réservations arrivées sans appel.
Les visiteurs ont réservé seuls, en ligne. Ta cave a pris 23 réservations en tout.

- 8 prises le soir ou le dimanche (de 18:00 à 8:00, ou un dimanche)
- 5 en allemand ou en anglais

L'assistant :
- 9 réponses préparées et envoyées (dont 6 sans rien changer)
- 2 h 10 pour répondre à une demande (la moitié des réponses sont parties dans ce délai)

À la cave en juin :
- 84 personnes attendues (21 visites, dont 3 où personne n'est venu)

Voir mes réservations : ${LIENS.lien}

--
Une réservation prise en juin peut être pour un autre mois.
EnCave t'écrit le premier du mois. Pour ne plus recevoir ce bilan : Réglages, Messages.
${LIENS.lienReglages}`);
  });
});
