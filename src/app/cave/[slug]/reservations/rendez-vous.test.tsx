import { fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DISPONIBILITES_VIDES, type Disponibilites } from "@/domaine/calendrier/regles";
import { Saisie, type Edition } from "./saisie";
import { chercherVisiteur } from "./actions";
import { cleBrouillon } from "./brouillons";
import type { DonneesSaisie, OffreSaisie } from "./saisie-donnees";

// Maquette « Nouvelle réservation » (docs/maquettes/nouvelle-reservation) : un événement, puis sa date. On est mardi 29 décembre 2026.
vi.mock("./actions", () => ({ enregistrer: vi.fn(async () => ({})), modifier: vi.fn(async () => ({})), chercherVisiteur: vi.fn(async () => null) }));
beforeEach(() => vi.clearAllMocks());

const evenement = (id: string, titre: string, m: Partial<OffreSaisie> = {}): OffreSaisie => ({ id, titre, modePrix: "par_personne", prixCentimes: 2500, prixEnfantCentimes: 0, personnesMin: 2, personnesMax: 12, surDemande: false, mode: "reguliers", options: [], manques: {}, ...m });
const CEPAGES = evenement("cepages", "Dégustation des cépages");
const VIGNES = evenement("vignes", "Dégustation dans les vignes");
const VISITE = evenement("visite", "Visite de la cave", { personnesMax: 10 });
const BRISOLEE = evenement("brisolee", "Brisolée", { personnesMin: 10, personnesMax: 40 });
const SORTIE = evenement("sortie", "Sortie d'entreprise", { surDemande: true, mode: "sur_demande", modePrix: "sur_devis", prixCentimes: null });
const TOUS = [CEPAGES, VIGNES, VISITE, BRISOLEE, SORTIE];
const horaires = [["cepages", 6, "10:00"], ["cepages", 6, "15:00"], ["cepages", 3, "10:00"], ["vignes", 6, "10:00"], ["visite", 6, "14:00"], ["brisolee", 6, "12:00"]] as const;

function donnees(m: { offres?: OffreSaisie[]; offreId?: string; date?: string; dispo?: Partial<Disponibilites> } & Partial<Pick<DonneesSaisie, "creneaux">> = {}): DonneesSaisie {
  const offres = m.offres ?? TOUS;
  return {
    offres, offreId: m.offreId ?? "vignes", date: m.date ?? "2027-01-02", aujourdhui: "2026-12-29", horizon: "2027-06-27",
    creneaux: m.creneaux ?? [{ heure: "10:00", restantes: 12, capacite: 12, etat: "ouvert" }],
    calendrier: {
      ctx: { maintenant: new Date("2026-12-29T11:00Z"), dureeParDefautMinutes: 60 },
      offres: offres.map((o) => ({ id: o.id, statut: "publiee", archiveeLe: null, personnesMax: o.personnesMax, dureeMinutes: 60, delaiMinHeures: 0, modeDisponibilite: o.mode })),
      dispo: { ...DISPONIBILITES_VIDES, horaires: horaires.map(([offreId, jour, heure]) => ({ offreId, jour, heure })), ...m.dispo },
    },
  };
}
const saisie = (d: DonneesSaisie = donnees(), m: Partial<Parameters<typeof Saisie>[0]> = {}) => <Saisie slug="cave" langueCave="fr" donnees={d} {...m} />;
const poste = () => Object.fromEntries(new FormData(screen.getByRole("form") as HTMLFormElement));
const phrase = () => document.querySelector(".nr-phrase p")!.textContent!.replace(/\u00a0/g, " ");
const evenementNomme = (titre: string) => screen.getByRole("radio", { name: titre });
const annonce = (titre: string) => evenementNomme(titre).closest("label")!.querySelector("small")!.textContent!.replace(/\u00a0/g, " ");
const date = (nom: RegExp) => screen.getByRole("radio", { name: nom });
const lignesDates = () => [...document.querySelectorAll('.nr-quand input[type="radio"]')].map((x) => x.getAttribute("aria-label")!.replace(/\u00a0/g, " "));
const bouton = () => document.querySelector('button[type="submit"]')!;
const taper = (heure: string) => {
  fireEvent.click(screen.getAllByRole("button", { name: /^(Autre heure|Choisir l'heure|Heure :)/ })[0]);
  fireEvent.change(screen.getByRole("textbox", { name: /Taper l'heure/ }), { target: { value: heure } });
  fireEvent.click(screen.getByRole("button", { name: `Choisir ${heure}` }));
};
const calendrier = (jour: string) => {
  fireEvent.click(screen.getAllByRole("button", { name: /^(Autre date|Date :)/ })[0]);
  for (let i = 0; i < 24 && !document.querySelector(`[data-date="${jour}"]`); i++) fireEvent.click(screen.getByLabelText(document.querySelector("[data-date]")!.getAttribute("data-date")! < jour ? "Mois suivant" : "Mois précédent"));
  fireEvent.click(document.querySelector(`[data-date="${jour}"]`)!);
};
const adultes = (n: string) => fireEvent.change(screen.getByLabelText("Combien (adultes)"), { target: { value: n } });
const pris = (offreId: string, date: string, heure: string, personnes: number) => ({ offreId, date, heure, personnes });

describe("à l'ouverture", () => {
  it("le premier rendez-vous libre est coché, dit par la phrase et posté", () => {
    render(saisie());
    expect(evenementNomme("Dégustation dans les vignes")).toBeChecked();
    expect(date(/^Samedi 2\sjanvier à\s10\sh, 12\splaces libres$/)).toBeChecked();
    expect(phrase()).toBe("Inscrire qui ? à la Dégustation dans les vignes, samedi 2 janvier à 10 h, 2 personnes.");
    expect(poste()).toMatchObject({ offre: "vignes", date: "2027-01-02", heure: "10:00" });
    expect(poste()).not.toHaveProperty("libre");
  });
  it("aussi dans le HTML du serveur", () => {
    const html = renderToString(saisie());
    expect(html).toContain('name="date" value="2027-01-02"');
    expect(html).toContain('name="heure" value="10:00"');
    expect(html).toMatch(/checked=""[^>]*value="vignes"|value="vignes"[^>]*checked=""/);
    expect(html).toMatch(/samedi 2\u00a0janvier à\u00a010\u00a0h/);
  });
  it("la phrase suit le nom tapé", () => {
    render(saisie());
    fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Laura Bonvin" } });
    expect(phrase()).toMatch(/^Inscrire Laura Bonvin à la/);
  });
});

describe("les dates d'un événement", () => {
  it("toucher une date poste ce jour et cette heure, sans « libre »", () => {
    render(saisie());
    fireEvent.click(date(/^Samedi 9\sjanvier/));
    expect(poste()).toMatchObject({ date: "2027-01-09", heure: "10:00" });
    expect(poste()).not.toHaveProperty("libre");
    expect(phrase()).toContain("samedi 9 janvier à 10 h");
  });
  it("une seule heure par jour : une ligne par date", () => {
    render(saisie());
    expect(document.querySelectorAll(".nr-quand .nr-ligne")).toHaveLength(7);
    expect(document.querySelectorAll(".nr-jour")).toHaveLength(0);
  });
  it("un jour affiché a deux heures : une ligne par jour, un toucher prend les deux", () => {
    render(saisie(donnees({ offreId: "cepages", date: "2026-12-30" })));
    expect(document.querySelectorAll(".nr-jour")).toHaveLength(7);
    expect(document.querySelector(".nr-jour")).toHaveTextContent(/^Demain30\sdécembre/);
    fireEvent.click(date(/^Samedi 2\sjanvier à\s15\sh/));
    expect(poste()).toMatchObject({ date: "2027-01-02", heure: "15:00" });
  });
  it("les jours fermés ne sont pas proposés", () => {
    render(saisie(donnees({ date: "2027-01-09", dispo: { fermetures: [{ id: "f", du: "2027-01-02", au: "2027-01-02", motif: "" }] } })));
    expect(lignesDates()[0]).toBe("Samedi 9 janvier à 10 h, 12 places libres");
  });
  it("« Autre date » s'ouvre après la dernière date affichée ; un jour hors liste se place en haut", () => {
    render(saisie());
    fireEvent.click(screen.getByRole("button", { name: "Autre date" }));
    expect(document.querySelector('[data-date][tabindex="0"]')).toHaveAttribute("data-date", "2027-02-20");
    fireEvent.click(document.querySelector('[data-date="2027-02-27"]')!);
    expect(lignesDates()[0]).toBe("Samedi 27 février à 10 h, 12 places libres");
    expect(lignesDates()).toHaveLength(8);
    expect(date(/^Samedi 27\sfévrier/)).toBeChecked();
    // Le jour choisi n'est plus dans les sept : le calendrier se rouvre sur lui.
    fireEvent.click(screen.getByRole("button", { name: "Autre date" }));
    expect(document.querySelector('[data-date][tabindex="0"]')).toHaveAttribute("data-date", "2027-02-27");
  });
  it("un jour sans horaire : « Choisir l'heure », et rien ne s'enregistre sans elle", () => {
    render(saisie());
    calendrier("2027-02-21");
    expect(phrase()).toContain("dimanche 21 février à quelle heure ?");
    expect(bouton()).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Choisir l'heure" }));
    expect(screen.getByRole("dialog", { name: /^Heure du dimanche 21\sfévrier$/ })).toBeVisible();
    fireEvent.change(screen.getByRole("textbox", { name: /Taper l'heure/ }), { target: { value: "25:00" } });
    expect(screen.getByRole("button", { name: "Choisis l'heure" })).toBeDisabled();
    fireEvent.change(screen.getByRole("textbox", { name: /Taper l'heure/ }), { target: { value: "11:00" } });
    fireEvent.click(screen.getByRole("button", { name: "Choisir 11:00" }));
    expect(poste()).toMatchObject({ date: "2027-02-21", heure: "11:00", libre: "oui" });
    expect(bouton()).toBeEnabled();
  });
  it("une heure tapée qui est dans l'horaire est un rendez-vous ordinaire", () => {
    render(saisie(donnees({ offreId: "cepages", creneaux: ["10:00", "15:00"].map((heure) => ({ heure, restantes: 12, capacite: 12, etat: "ouvert" as const })) })));
    taper("15:00");
    expect(date(/^Samedi 2\sjanvier à\s15\sh, 12/)).toBeChecked();
    expect(poste()).not.toHaveProperty("libre");
  });
  it("« Autre heure » : 14:30 se dit « hors horaire » dans la liste, et poste libre", () => {
    render(saisie());
    taper("14:30");
    expect(date(/^Samedi 2\sjanvier à\s14\sh\s30, hors horaire$/)).toBeChecked();
    expect(poste()).toMatchObject({ date: "2027-01-02", heure: "14:30", libre: "oui" });
    // Toucher une ligne prend exactement ce jour et cette heure.
    fireEvent.click(date(/^Samedi 9\sjanvier/));
    expect(poste()).toMatchObject({ date: "2027-01-09", heure: "10:00" });
    expect(poste()).not.toHaveProperty("libre");
  });
  it("un événement sans aucune date : la phrase demande le jour", () => {
    render(saisie(donnees({ dispo: { horaires: [{ offreId: "vignes", jour: 6, heure: "10:00" }] } })));
    expect(annonce("Visite de la cave")).toBe("Aucune date");
    fireEvent.click(evenementNomme("Visite de la cave"));
    expect(phrase()).toContain("quel jour ? à quelle heure ?");
    expect(screen.getByRole("group", { name: "Prochaines dates" })).toHaveTextContent(/Aucune date$/);
    expect(bouton()).toBeDisabled();
    calendrier("2027-01-10");
    expect(poste()).toMatchObject({ offre: "visite", date: "2027-01-10", heure: "" });
  });
});

describe("changer d'événement", () => {
  it("la ligne annonce la date que son toucher prend, même pendant la frappe du nombre", () => {
    render(saisie(donnees({ dispo: { reservations: [pris("visite", "2027-01-02", "14:00", 5)] } })));
    expect(annonce("Visite de la cave")).toBe("Samedi 2 janvier à 14 h");
    expect(annonce("Sortie d'entreprise")).toBe("Sur demande");
    fireEvent.click(date(/^Samedi 9\sjanvier/));
    expect(annonce("Dégustation dans les vignes")).toBe("Samedi 9 janvier à 10 h");
    expect(annonce("Visite de la cave")).toBe("Samedi 9 janvier à 14 h");
  });
  it("sans le jour gardé, elle suit le nombre tapé et saute une date trop pleine", () => {
    render(saisie(donnees({ offreId: "cepages", date: "2026-12-30", dispo: { reservations: [pris("visite", "2027-01-02", "14:00", 5)] } })));
    expect(annonce("Visite de la cave")).toBe("Samedi 2 janvier à 14 h");
    adultes("6");
    expect(annonce("Visite de la cave")).toBe("Samedi 9 janvier à 14 h");
    fireEvent.click(evenementNomme("Visite de la cave"));
    expect(poste()).toMatchObject({ offre: "visite", date: "2027-01-09", heure: "14:00" });
  });
  it("tant que rien n'est saisi, le nombre suit le minimum de l'événement ; la ligne aussi", () => {
    render(saisie(donnees({ offreId: "cepages", date: "2026-12-30", dispo: { reservations: [pris("brisolee", "2027-01-02", "12:00", 35)] } })));
    expect(annonce("Brisolée")).toBe("Samedi 9 janvier à 12 h");
    fireEvent.click(evenementNomme("Brisolée"));
    expect(poste()).toMatchObject({ date: "2027-01-09", adultes: "10" });
    expect(phrase()).toContain("à « Brisolée »");
    fireEvent.click(evenementNomme("Dégustation des cépages"));
    expect(poste()).toMatchObject({ adultes: "2" });
  });
  it.each([["retapé à l'identique", () => fireEvent.input(screen.getByLabelText("Combien (adultes)"), { target: { value: "2" } })], ["un enfant ajouté", () => fireEvent.click(screen.getByLabelText("Un de plus (enfants)"))]])("nombre saisi (%s) : il ne bouge plus", (_, saisir) => {
    render(saisie());
    saisir();
    fireEvent.click(evenementNomme("Brisolée"));
    expect(poste()).toMatchObject({ adultes: "2" });
  });
  it("changer le nombre ne déplace jamais la date ni l'heure", () => {
    render(saisie());
    adultes("30");
    expect(poste()).toMatchObject({ date: "2027-01-02", heure: "10:00", adultes: "30" });
  });
  it("le jour reste, aussi après un événement sur demande qui l'a vidé", () => {
    render(saisie());
    fireEvent.click(date(/^Samedi 16\sjanvier/));
    fireEvent.click(evenementNomme("Sortie d'entreprise"));
    expect(poste()).toMatchObject({ offre: "sortie", date: "", heure: "" });
    fireEvent.click(evenementNomme("Visite de la cave"));
    expect(poste()).toMatchObject({ offre: "visite", date: "2027-01-16", heure: "14:00" });
  });
  it("même heure si l'événement l'a ce jour-là, sinon la première ; rien ne dit « l'heure a changé »", () => {
    render(saisie());
    fireEvent.click(evenementNomme("Dégustation des cépages"));
    fireEvent.click(date(/^Samedi 9\sjanvier à\s15\sh/));
    fireEvent.click(evenementNomme("Dégustation dans les vignes"));
    expect(poste()).toMatchObject({ date: "2027-01-09", heure: "10:00" });
    expect(screen.queryByText(/a changé/)).toBeNull();
  });
  it("sept dates trop pleines : la première, et l'alerte propose la suivante qui a de la place", () => {
    const pleins = ["2027-01-02", "2027-01-09", "2027-01-16", "2027-01-23", "2027-01-30", "2027-02-06", "2027-02-13"].map((d) => pris("visite", d, "14:00", 10));
    render(saisie(donnees({ offreId: "cepages", date: "2026-12-30", dispo: { reservations: pleins } })));
    expect(annonce("Visite de la cave")).toBe("Samedi 2 janvier à 14 h");
    fireEvent.click(evenementNomme("Visite de la cave"));
    expect(screen.getByRole("button", { name: /^Prendre plutôt le samedi 20\sfévrier à\s14\sh$/ })).toBeVisible();
  });
});

describe("sur demande", () => {
  it("phrase à trous, bouton désactivé tant qu'il manque le jour ou l'heure", () => {
    render(saisie());
    fireEvent.click(evenementNomme("Sortie d'entreprise"));
    expect(phrase()).toContain("à la Sortie d'entreprise, quel jour ? à quelle heure ?");
    expect(bouton()).toBeDisabled();
    calendrier("2027-03-14");
    expect(bouton()).toBeDisabled();
    taper("18:00");
    expect(poste()).toMatchObject({ date: "2027-03-14", heure: "18:00" });
    expect(poste()).not.toHaveProperty("libre");
    expect(bouton()).toBeEnabled();
  });
  it("venir de l'agenda ou d'une demande avec le jour et l'heure les garde", () => {
    render(saisie(donnees({ offreId: "sortie", date: "2027-03-14", creneaux: [] }), { heureVoulue: "18:00" }));
    expect(poste()).toMatchObject({ offre: "sortie", date: "2027-03-14", heure: "18:00" });
  });
});

describe("le jour que la cave a choisi elle-même", () => {
  const parDefaut = () => donnees({ offreId: "cepages", date: "2026-12-30" });
  const visite = () => fireEvent.click(evenementNomme("Visite de la cave"));
  const cepages = () => fireEvent.click(evenementNomme("Dégustation des cépages"));
  it("proposé d'office, il ne se garde pas : revenir à l'événement rend son prochain rendez-vous", () => {
    render(saisie(parDefaut()));
    visite();
    expect(poste()).toMatchObject({ date: "2027-01-02", heure: "14:00" });
    expect(annonce("Dégustation des cépages")).toBe("Demain à 10 h");
    cepages();
    expect(poste()).toMatchObject({ date: "2026-12-30", heure: "10:00" });
  });
  it("un événement sur demande ne garde pas non plus un jour proposé d'office", () => {
    render(saisie(parDefaut()));
    visite();
    fireEvent.click(evenementNomme("Sortie d'entreprise"));
    cepages();
    expect(poste()).toMatchObject({ date: "2026-12-30", heure: "10:00" });
  });
  it.each([
    ["une date touchée", () => fireEvent.click(date(/^Samedi 2\sjanvier à\s10\sh/)), {}],
    ["le calendrier", () => calendrier("2027-01-02"), {}],
    ["une heure tapée ce jour-là", () => { fireEvent.click(date(/^Samedi 2\sjanvier à\s10\sh/)); taper("15:00"); }, {}],
    ["l'adresse", () => {}, { jourVoulu: "2027-01-02" }],
  ])("choisi par la cave (%s), il se garde", (_, choisir, props) => {
    render(saisie("jourVoulu" in props ? donnees({ offreId: "cepages" }) : parDefaut(), props));
    choisir();
    fireEvent.click(evenementNomme("Dégustation dans les vignes"));
    expect(poste()).toMatchObject({ offre: "vignes", date: "2027-01-02" });
    cepages();
    expect(poste()).toMatchObject({ offre: "cepages", date: "2027-01-02" });
  });
  it("la date proposée, touchée alors qu'elle est déjà cochée, se garde aussi", () => {
    render(saisie(donnees({ offreId: "cepages" }))); // le samedi 2 est proposé, sans choix de la cave
    fireEvent.click(date(/^Samedi 2\sjanvier à\s10\sh/).closest("label")!);
    fireEvent.click(evenementNomme("Dégustation dans les vignes"));
    expect(poste()).toMatchObject({ offre: "vignes", date: "2027-01-02" });
    cepages();
    expect(poste()).toMatchObject({ offre: "cepages", date: "2027-01-02", heure: "10:00" });
  });
  it("retoucher une heure tapée, déjà cochée, ne l'efface pas", () => {
    render(saisie(parDefaut()));
    taper("11:00");
    fireEvent.click(date(/11\sh, hors horaire/).closest("label")!);
    visite();
    expect(poste()).toMatchObject({ date: "2026-12-30", heure: "11:00", libre: "oui" });
  });
  it("une heure tapée sur le jour proposé choisit ce jour", () => {
    render(saisie(parDefaut()));
    taper("11:00");
    visite();
    expect(poste()).toMatchObject({ date: "2026-12-30", heure: "11:00", libre: "oui" });
  });
  it("le jour d'un brouillon retrouvé se garde", async () => {
    sessionStorage.setItem(cleBrouillon("m", "cle"), JSON.stringify({ le: Date.now(), valeurs: { nom: "Alice", date: "2027-01-02", heure: "10:00" } }));
    render(saisie(parDefaut(), { membre: "m", reprise: "cle" }));
    await screen.findByDisplayValue("Alice");
    visite();
    cepages();
    expect(poste()).toMatchObject({ date: "2027-01-02" });
  });
  const visiteFermee: [string, Partial<Disponibilites>, RegExp][] = [
    ["bloqué", { blocages: [{ offreId: "visite", date: "2027-01-09", heure: "14:00", motif: "" }] }, /Cette heure est bloquée/],
    ["pris ailleurs", { externes: [{ uid: "", titre: null, debut: new Date("2027-01-09T13:00Z"), fin: new Date("2027-01-09T14:00Z"), journeeEntiere: false }] }, /agenda relié/],
    ["fermé", { fermetures: [{ id: "f", du: "2027-01-09", au: "2027-01-09", motif: "" }] }, /La cave est fermée/],
  ];
  it.each(visiteFermee)("%s pour l'autre événement : le jour reste, la ligne l'annonce, l'alerte laisse inscrire", (_, dispo, message) => {
    render(saisie(donnees({ dispo })));
    calendrier("2027-01-09");
    expect(annonce("Visite de la cave")).toBe("Samedi 9 janvier à 14 h");
    visite();
    expect(poste()).toMatchObject({ offre: "visite", date: "2027-01-09", heure: "14:00" });
    expect(screen.getByRole("alert")).toHaveTextContent(message);
    expect(bouton()).toBeDisabled();
    fireEvent.click(screen.getByLabelText("Inscrire quand même"));
    expect(bouton()).toBeEnabled();
  });
  it("une heure tapée reste au changement de jour et d'événement, même si elle est dans l'horaire du jour courant", () => {
    render(saisie(donnees({ offreId: "cepages", creneaux: ["10:00", "15:00"].map((heure) => ({ heure, restantes: 12, capacite: 12, etat: "ouvert" as const })) })));
    taper("15:00");
    expect(poste()).not.toHaveProperty("libre");
    calendrier("2027-01-06");
    expect(poste()).toMatchObject({ date: "2027-01-06", heure: "15:00", libre: "oui" });
    calendrier("2027-01-09");
    expect(poste()).toMatchObject({ date: "2027-01-09", heure: "15:00" });
    expect(poste()).not.toHaveProperty("libre");
    expect(annonce("Visite de la cave")).toBe("Samedi 9 janvier à 15 h");
    visite();
    expect(poste()).toMatchObject({ offre: "visite", date: "2027-01-09", heure: "15:00", libre: "oui" });
  });
});

describe("le premier du mois se dit « 1er »", () => {
  it("dans le titre de la feuille de l'heure et dans le calendrier", () => {
    render(saisie(donnees({ date: "2027-01-01", creneaux: [] })));
    fireEvent.click(screen.getByRole("button", { name: "Choisir l'heure" }));
    expect(screen.getByRole("dialog", { name: /^Heure du vendredi 1er\sjanvier$/ })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Fermer le choix de l'heure" }));
    fireEvent.click(screen.getByRole("button", { name: "Autre date" }));
    expect(document.querySelector('[data-date="2027-01-01"]')).toHaveAccessibleName(/^vendredi 1er janvier 2027/);
  });
  it("dans le champ d'une offre sur demande", () => {
    render(saisie(donnees({ offreId: "sortie", date: "2027-01-01", creneaux: [] })));
    expect(screen.getByRole("button", { name: "Date : Vendredi 1er janvier" })).toHaveTextContent(/^Ven\. 1er janv\. 2027$/);
  });
  it("dans l'alerte de doublon", async () => {
    vi.mocked(chercherVisiteur).mockResolvedValueOnce({ envoi: false, nom: "Jean Rey", langue: "fr", doublons: [{ id: "r", offreId: "sortie", titreOffre: "Sortie", heure: "10:00", personnes: 2 }] });
    render(saisie(donnees({ date: "2027-01-01", creneaux: [] })));
    fireEvent.change(screen.getByLabelText("Téléphone, e-mail ou les deux"), { target: { value: "079 000 00 14" } });
    expect(await screen.findByText(/a déjà réservé ven\. 1er janv\./)).toBeVisible();
  });
});

describe("ce qui manque pour enregistrer", () => {
  const manque = () => document.getElementById(bouton().getAttribute("aria-describedby") ?? "")?.textContent;
  it("dit le jour et l'heure, le jour seul, l'heure seule, puis rien", () => {
    render(saisie(donnees({ offreId: "sortie", date: "", creneaux: [] })));
    expect(manque()).toBe("Il manque le jour et l'heure.");
    taper("18:00");
    expect(manque()).toBe("Il manque le jour.");
    calendrier("2027-01-14");
    expect(bouton()).not.toHaveAttribute("aria-describedby");
    expect(screen.queryByText(/^Il manque/)).toBeNull();
  });
  it("un jour sans horaire : il manque l'heure", () => {
    render(saisie(donnees({ date: "2027-01-10", creneaux: [] })));
    expect(bouton()).toBeDisabled();
    expect(manque()).toBe("Il manque l'heure.");
  });
});

describe("la liste des événements", () => {
  const huit = [CEPAGES, VIGNES, VISITE, BRISOLEE, evenement("e5", "Atelier"), evenement("e6", "Repas"), evenement("e7", "Caves ouvertes"), evenement("e8", "x".repeat(120))];
  it("huit événements : cinq lignes, puis « Voir les 3 autres événements »", () => {
    render(saisie(donnees({ offres: huit })));
    expect(document.querySelectorAll(".nr-ev .nr-ligne")).toHaveLength(5);
    fireEvent.click(screen.getByRole("button", { name: "Voir les 3 autres événements" }));
    expect(document.querySelectorAll(".nr-ev .nr-ligne")).toHaveLength(8);
  });
  it("le choisi est toujours visible", () => {
    render(saisie(donnees({ offres: huit, offreId: "e7", creneaux: [] })));
    expect(evenementNomme("Caves ouvertes")).toBeChecked();
    expect(screen.getByRole("button", { name: "Voir les 2 autres événements" })).toBeVisible();
  });
  it("six événements : tous", () => {
    render(saisie(donnees({ offres: huit.slice(0, 6) })));
    expect(document.querySelectorAll(".nr-ev .nr-ligne")).toHaveLength(6);
    expect(screen.queryByRole("button", { name: /^Voir/ })).toBeNull();
  });
});

describe("complet et états fermés", () => {
  const complet = { dispo: { reservations: [pris("vignes", "2027-01-02", "10:00", 12)] }, creneaux: [{ heure: "10:00", restantes: 0, capacite: 12, etat: "complet" as const }] };
  it("« forcer » exigé ; « Prendre plutôt » prend la date et le retire", () => {
    render(saisie(donnees(complet)));
    expect(screen.getByText("Il reste 0 place à cette heure, pas 2.")).toBeVisible();
    expect(date(/complet$/)).toBeChecked();
    expect(bouton()).toBeDisabled();
    fireEvent.click(screen.getByLabelText("Inscrire quand même"));
    expect(poste()).toMatchObject({ forcer: "oui" });
    expect(bouton()).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: /^Prendre plutôt le samedi 9\sjanvier à\s10\sh$/ }));
    expect(poste()).toMatchObject({ date: "2027-01-09", heure: "10:00" });
    expect(poste()).not.toHaveProperty("forcer");
    expect(screen.queryByRole("alert")).toBeNull();
  });
  it.each([
    ["bloque", "bloqué", /Cette heure est bloquée/],
    ["ferme", "fermé", /La cave est fermée/],
    ["occupe", "occupé", /offre incompatible/],
    ["externe", "occupé ailleurs", /agenda relié/],
  ] as const)("%s : libellé, message et forcer", (etat, libelle, message) => {
    render(saisie(donnees({ creneaux: [{ heure: "10:00", restantes: 12, capacite: 12, etat }] })));
    expect(date(new RegExp(`, ${libelle}$`))).toBeChecked();
    expect(screen.getByRole("alert")).toHaveTextContent(message);
    expect(bouton()).toBeDisabled();
    fireEvent.click(screen.getByLabelText("Inscrire quand même"));
    expect(bouton()).toBeEnabled();
  });
  it("passé : le libellé le dit, la case « dans le passé » décide, pas « forcer »", () => {
    render(saisie(donnees({ date: "2026-12-26", creneaux: [{ heure: "10:00", restantes: 12, capacite: 12, etat: "passe" }] })));
    expect(date(/^Samedi 26\sdécembre à\s10\sh, passé$/)).toBeChecked();
    expect(screen.queryByLabelText("Inscrire quand même")).toBeNull();
    expect(bouton()).toBeDisabled();
    fireEvent.click(screen.getByLabelText(/Cette visite est dans le passé/));
    expect(bouton()).toBeEnabled();
  });
});

it("le contact d'une autre fiche : la phrase prend le nom de la fiche, celui qui sera enregistré", async () => {
  vi.mocked(chercherVisiteur).mockResolvedValue({ envoi: false, nom: "Jean Rey", langue: "fr", doublons: [] });
  render(saisie());
  fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Marie Rey" } });
  fireEvent.change(screen.getByLabelText("Téléphone, e-mail ou les deux"), { target: { value: "079 000 00 14" } });
  expect(await screen.findByText("Ce contact est déjà celui de Jean Rey")).toBeVisible();
  expect(phrase()).toMatch(/^Inscrire Jean Rey à la/);
  fireEvent.change(screen.getByLabelText("Téléphone, e-mail ou les deux"), { target: { value: "" } });
  expect(phrase()).toMatch(/^Inscrire Marie Rey à la/);
});

it("contact connu avant que le jour soit choisi : la recherche part, sans parler de doublon", async () => {
  vi.mocked(chercherVisiteur).mockResolvedValue({ envoi: false, nom: "Jean Rey", langue: "fr", doublons: [{ id: "r", offreId: "sortie", titreOffre: "Sortie", heure: "10:00", personnes: 2 }] });
  render(saisie(donnees({ offreId: "sortie", date: "", creneaux: [] })));
  fireEvent.change(screen.getByLabelText("Téléphone, e-mail ou les deux"), { target: { value: "079 000 00 14" } });
  await vi.waitFor(() => expect(chercherVisiteur).toHaveBeenCalledWith("cave", "079 000 00 14", "2026-12-29"));
  await vi.waitFor(() => expect(phrase()).toMatch(/^Inscrire Jean Rey/));
  expect(screen.queryByText(/a déjà réservé/)).toBeNull();
});

describe("modifier", () => {
  const edition: Edition = { id: "1", version: "v7", date: "2027-01-16", heure: "10:00", adultes: 2, enfants: 0, remarques: "", nom: "Jean Rey", options: [], prixDevisCentimes: null, montantCentimes: 5000, paye: 2000 };
  it("ni événements ni phrase ; la date de la réservation en haut, cochée ; version, total et acompte comme avant", () => {
    render(saisie(donnees({ date: "2027-01-16" }), { edition }));
    expect(document.querySelector(".nr-ev, .nr-phrase")).toBeNull();
    expect(lignesDates()[0]).toBe("Samedi 16 janvier à 10 h, 12 places libres");
    expect(lignesDates()).toHaveLength(7);
    expect(date(/^Samedi 16\sjanvier/)).toBeChecked();
    fireEvent.click(date(/^Samedi 23\sjanvier/));
    expect(lignesDates()[0]).toBe("Samedi 16 janvier à 10 h, 12 places libres");
    adultes("3");
    expect(poste()).toMatchObject({ offre: "vignes", version: "v7", date: "2027-01-23", heure: "10:00", montantAffiche: "7500" });
    expect(screen.getByText(/total passe de 50\s*CHF à 75\s*CHF/)).toBeVisible();
    expect(screen.getByText(/20\s*CHF déjà payés en ligne/)).toBeVisible();
  });
  it("« Choisir l'heure » vaut pour le jour de sa ligne ; refermée sans choisir, le rendez-vous d'avant reste", () => {
    render(saisie(donnees({ date: "2027-01-17", creneaux: [] }), { edition: { ...edition, date: "2027-01-17", heure: "15:00" } }));
    fireEvent.click(date(/^Samedi 9\sjanvier/));
    fireEvent.click(screen.getByRole("button", { name: "Choisir l'heure" }));
    expect(screen.getByRole("dialog", { name: /^Heure du dimanche 17\sjanvier$/ })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Fermer le choix de l'heure" }));
    expect(poste()).toMatchObject({ date: "2027-01-09", heure: "10:00" });
    fireEvent.click(screen.getByRole("button", { name: "Choisir l'heure" }));
    fireEvent.change(screen.getByRole("textbox", { name: /Taper l'heure/ }), { target: { value: "16:00" } });
    fireEvent.click(screen.getByRole("button", { name: "Choisir 16:00" }));
    expect(poste()).toMatchObject({ date: "2027-01-17", heure: "16:00", libre: "oui" });
    // « Autre heure » reste celle du jour choisi.
    fireEvent.click(date(/^Samedi 9\sjanvier/));
    fireEvent.click(screen.getByRole("button", { name: /^Autre heure/ }));
    expect(screen.getByRole("dialog", { name: /^Heure du samedi 9\sjanvier$/ })).toBeVisible();
  });
});
