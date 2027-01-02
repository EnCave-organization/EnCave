import { describe, expect, it } from "vitest";
import { LONGUEUR_MAX_PHRASE, phraseRendezVous } from "./phrase-rendez-vous";

const AUJ = "2026-12-30"; // un mercredi
/** Les espaces insécables se lisent comme des espaces ; un test à part les vérifie. */
const simple = (s: string | null) => s?.replaceAll("\u00a0", " ") ?? null;
/** « 5 6|10:00 16:00 » : ces jours-là, à ces heures-là. */
const grille = (...lignes: string[]) =>
  lignes.flatMap((l) => {
    const [jours, heures] = l.split("|").map((x) => x.split(" "));
    return jours.flatMap((j) => heures.map((heure) => ({ jour: Number(j), heure })));
  });
const reguliers = (horaires: { jour: number; heure: string }[], capacite: number | null = null) =>
  simple(phraseRendezVous({ mode: "reguliers", horaires, dates: [], capacite }, AUJ));
const dates = (liste: string[], capacite: number | null = null, aujourdhui = AUJ) =>
  simple(phraseRendezVous({ mode: "dates", horaires: [], dates: liste.map((d) => ({ date: d.split("|")[0], heure: d.split("|")[1] })), capacite }, aujourdhui));

describe("créneaux réguliers : les jours et les heures en une phrase", () => {
  it("groupes : les jours aux mêmes heures vont ensemble, la capacité à la fin", () => {
    expect(reguliers(grille("5 6|10:00 16:00", "7|10:00"), 8)).toBe("Le vendredi et le samedi à 10 h et à 16 h. Le dimanche à 10 h. Jusqu'à 8 personnes à chaque fois.");
  });

  it.each([
    ["plage de trois jours", "4 5 6|10:00 16:00", "Du jeudi au samedi à 10 h et à 16 h."],
    ["deux jours de suite, sans plage", "1 2|10:00", "Le lundi et le mardi à 10 h."],
    ["sept jours", "1 2 3 4 5 6 7|10:00", "Tous les jours à 10 h."],
    ["plage et jour isolé", "1 2 3 5|10:00", "Du lundi au mercredi et le vendredi à 10 h."],
    ["lundi, samedi, dimanche : pas de boucle", "1 6 7|10:00", "Le lundi, le samedi et le dimanche à 10 h."],
    ["trois heures, dont 09:05", "6|09:05 14:00 16:30", "Le samedi à 9 h 05, à 14 h et à 16 h 30."],
  ])("%s", (_, g, phrase) => {
    expect(reguliers(grille(g))).toBe(phrase);
  });

  it("un trou dans la grille se voit", () => {
    expect(reguliers(grille("2 3 4 6|10:00 16:00", "5|16:00"))).toBe("Du mardi au jeudi et le samedi à 10 h et à 16 h. Le vendredi à 16 h.");
  });

  it("une seule heure retirée d'une grille chargée se voit encore", () => {
    expect(reguliers(grille("2 4|10:00 15:00", "3|15:00", "5 6|10:00 15:00 17:00"), 12)).toBe(
      "Le mardi et le jeudi à 10 h et à 15 h. Le mercredi à 15 h. Le vendredi et le samedi à 10 h, à 15 h et à 17 h. Jusqu'à 12 personnes à chaque fois.",
    );
  });

  it("l'ordre et les doublons ne changent rien", () => {
    expect(reguliers(grille("7|10:00", "6|16:00 10:00 16:00", "5|10:00 16:00"))).toBe("Le vendredi et le samedi à 10 h et à 16 h. Le dimanche à 10 h.");
  });

  it("les valeurs invalides sont écartées", () => {
    expect(reguliers([...grille("6|10:00 25:00 9:00", "0 8|10:00"), { jour: NaN, heure: "10:00" }, { jour: 5, heure: "" }])).toBe("Le samedi à 10 h.");
  });

  it.each([
    [1, "Le samedi à 10 h. 1 personne à chaque fois."],
    [12, "Le samedi à 10 h. Jusqu'à 12 personnes à chaque fois."],
    [null, "Le samedi à 10 h."],
    [NaN, "Le samedi à 10 h."],
    [0, "Le samedi à 10 h."],
  ])("capacité %s", (capacite, phrase) => {
    expect(reguliers(grille("6|10:00"), capacite)).toBe(phrase);
  });

  const chargee = ["2|10:30 11:30 14:30", "3|10:30 14:30 16:30", "4|10:30 16:30 17:30", "6|10:30 11:30 14:30 16:30", "7|10:30 11:30 16:30"];
  it("trop longue : le compte et les jours", () => {
    expect(reguliers(grille(...chargee, "5|11:00 14:00"), 8)).toBe("18 rendez-vous par semaine, du mardi au dimanche. Jusqu'à 8 personnes à chaque fois.");
  });
  it("trop longue sans le vendredi : la plage ne couvre jamais un jour fermé", () => {
    expect(reguliers(grille(...chargee))).toBe("16 rendez-vous par semaine, du mardi au jeudi, le samedi et le dimanche.");
  });
  it("trop longue, ouverte sept jours", () => {
    expect(reguliers(grille(...chargee, "1|08:00", "5|11:00 14:00"))).toBe("19 rendez-vous par semaine, tous les jours.");
  });
  it("aucune grille ne dépasse la longueur tenue en cinq lignes", () => {
    for (const heures of ["10:05", "10:05 11:35", "10:05 11:35 14:05 15:35 17:05 18:35"])
      for (const jours of ["1 3 5 7", "1 2 3 4 5 6 7"]) expect(reguliers(grille(`${jours}|${heures}`, "2|08:15", "4|09:45"), 500)!.length).toBeLessThanOrEqual(LONGUEUR_MAX_PHRASE);
  });

  it("rien à dire : ni heure cochée, ni « Sur demande »", () => {
    expect(reguliers([], 8)).toBeNull();
    expect(phraseRendezVous({ mode: "sur_demande", horaires: grille("6|10:00"), dates: [{ date: "2027-01-09", heure: "18:00" }], capacite: 8 }, AUJ)).toBeNull();
  });

  it("« 10 h » et « 8 personnes » ne se coupent jamais en fin de ligne", () => {
    expect(phraseRendezVous({ mode: "reguliers", horaires: grille("6|10:00"), dates: [], capacite: 8 }, AUJ)).toBe("Le samedi à\u00a010\u00a0h. Jusqu'à 8\u00a0personnes à chaque fois.");
  });
});

describe("dates précises", () => {
  it("une date : la capacité vaut pour cette fois", () => {
    expect(dates(["2027-01-09|18:00"])).toBe("Samedi 9 janvier à 18 h.");
    expect(dates(["2027-01-09|18:00"], 8)).toBe("Samedi 9 janvier à 18 h. Jusqu'à 8 personnes.");
  });
  it("plusieurs, en désordre et en double : la première dans le temps", () => {
    expect(dates(["2027-02-06|18:00", "2027-01-09|18:00", "2027-01-16|18:00", "2027-01-09|18:00"], 8)).toBe("3 dates, la première samedi 9 janvier à 18 h. Jusqu'à 8 personnes à chaque fois.");
  });
  it("les dates passées ne comptent pas", () => {
    expect(dates(["2026-12-29|18:00", "2027-01-09|18:00"])).toBe("Samedi 9 janvier à 18 h.");
  });
  it("toutes passées : dit sans capacité", () => {
    expect(dates(["2026-12-29|18:00"], 8)).toBe("La date est passée.");
    expect(dates(["2026-12-28|18:00", "2026-12-29|18:00"], 8)).toBe("Toutes les dates sont passées.");
  });
  it("aujourd'hui et demain", () => {
    expect(dates(["2026-12-30|18:00"])).toBe("Aujourd'hui, mercredi 30 décembre à 18 h.");
    expect(dates(["2026-12-31|18:00"])).toBe("Demain, jeudi 31 décembre à 18 h.");
  });
  it("1er janvier, et l'année quand elle est loin", () => {
    expect(dates(["2027-01-01|11:00"])).toBe("Vendredi 1er janvier à 11 h.");
    expect(dates(["2027-12-04|11:00"])).toBe("Samedi 4 décembre 2027 à 11 h.");
  });
  it("une date sans heure, ou qui n'existe pas, ne compte pas", () => {
    expect(dates(["2027-01-09|"])).toBeNull();
    expect(dates(["2027-01-09|", "2027-02-30|18:00", "2027-01-16|18:00"])).toBe("Samedi 16 janvier à 18 h.");
    expect(dates([])).toBeNull();
  });
  it("le même jour à deux heures : une date, deux heures", () => {
    expect(dates(["2027-01-09|18:00", "2027-01-09|15:00"], 8)).toBe("Samedi 9 janvier à 15 h et à 18 h. Jusqu'à 8 personnes à chaque fois.");
    expect(dates(["2027-01-09|18:00", "2027-01-09|15:00", "2027-01-16|15:00"])).toBe("2 dates, la première samedi 9 janvier à 15 h.");
  });
  it("le mode commande : ce que l'autre mode a laissé en base est ignoré", () => {
    const deux = { horaires: grille("6|10:00"), dates: [{ date: "2027-01-09", heure: "18:00" }], capacite: null };
    expect(simple(phraseRendezVous({ mode: "dates", ...deux }, AUJ))).toBe("Samedi 9 janvier à 18 h.");
    expect(simple(phraseRendezVous({ mode: "reguliers", ...deux }, AUJ))).toBe("Le samedi à 10 h.");
    expect(phraseRendezVous({ mode: "dates", ...deux, dates: [] }, AUJ)).toBeNull();
  });
});
