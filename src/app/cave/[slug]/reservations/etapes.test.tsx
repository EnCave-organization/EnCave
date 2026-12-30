import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { DISPONIBILITES_VIDES } from "@/domaine/calendrier/regles";
import { cleBrouillon } from "./brouillons";
import { Saisie } from "./saisie";
import PageNouvelleReservation from "./nouvelle/page";
import type { DonneesSaisie, OffreSaisie } from "./saisie-donnees";

// Au téléphone, une étape faite se replie dans la phrase. Le style cache les listes : ici on lit l'étape, le parcours Playwright regarde l'écran.
vi.mock("./actions", () => ({ enregistrer: vi.fn(async () => ({})), modifier: vi.fn(), chercherVisiteur: vi.fn(async () => null) }));
vi.mock("../donnees", () => ({ caveOu404: () => ({ id: "A", acces: { membreId: "m" } }) }));
vi.mock("@/db/reservations", () => ({ lireVisiteur: vi.fn() }));
vi.mock("@/db/demandes", () => ({ lireDemande: (_: string, id: string) => ({ id, expediteurNom: "Anna", expediteurContact: "", langue: "fr", adultes: 2, enfants: 0, offreId: "vignes", date: "2027-01-09", heure: id === "complete" ? "10:00" : null }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));

const evenement = (id: string, titre: string, m: Partial<OffreSaisie> = {}): OffreSaisie => ({ id, titre, modePrix: "gratuit", prixCentimes: null, prixEnfantCentimes: null, personnesMin: 2, personnesMax: 12, surDemande: false, mode: "reguliers", options: [], manques: {}, ...m });
const offres = [evenement("cepages", "Dégustation des cépages"), evenement("vignes", "Visite des vignes"), evenement("sortie", "Sortie d'entreprise", { surDemande: true, mode: "sur_demande" })];
const donnees: DonneesSaisie = {
  offres, offreId: "vignes", date: "2027-01-02", aujourdhui: "2026-12-29", horizon: "2027-06-27",
  creneaux: [{ heure: "10:00", restantes: 12, capacite: 12, etat: "ouvert" }],
  calendrier: {
    ctx: { maintenant: new Date("2026-12-29T11:00Z"), dureeParDefautMinutes: 60 },
    offres: offres.map((o) => ({ id: o.id, statut: "publiee", archiveeLe: null, personnesMax: 12, dureeMinutes: 60, delaiMinHeures: 0, modeDisponibilite: o.mode })),
    dispo: { ...DISPONIBILITES_VIDES, horaires: [["vignes", "10:00"], ["cepages", "10:00"], ["cepages", "15:00"]].map(([offreId, heure]) => ({ offreId, heure, jour: 6 })) },
  },
};
vi.mock("./saisie-donnees", () => ({ donneesSaisie: () => donnees }));

const ouvrir = (m: Partial<Parameters<typeof Saisie>[0]> = {}) => render(<Saisie slug="cave" langueCave="fr" donnees={donnees} {...m} />);
const etape = () => screen.getByRole("form").getAttribute("data-etape");
const evt = (nom: string) => screen.getByRole("radio", { name: nom });
const date = (nom: RegExp) => screen.getByRole("radio", { name: nom });
/** Le doigt touche la ligne, jamais le bouton radio, invisible ; les flèches du clavier, elles, cliquent le bouton radio. */
const toucher = (radio: HTMLElement) => fireEvent.click(radio.closest("label")!.querySelector("b, span")!);
const phrase = () => document.querySelector(".nr-phrase p")!;
const annonce = () => document.querySelector('.nr-phrase [role="status"]')!.textContent!.replace(/\u00a0/g, " ");
const heure = () => document.querySelector("[name=heure]");

it("toucher un événement montre ses dates ; toucher une date replie, le focus va sur la phrase ; « Changer » rouvre", () => {
  ouvrir();
  expect(etape()).toBe("tout");
  toucher(evt("Dégustation des cépages"));
  expect(evt("Dégustation des cépages")).toBeChecked();
  expect(etape()).toBe("quand");
  expect(phrase()).toHaveFocus();
  toucher(date(/^Samedi 9\sjanvier à\s15\sh/));
  expect(heure()).toHaveValue("15:00");
  expect(etape()).toBe("fait");
  expect(phrase()).toHaveFocus();
  fireEvent.click(screen.getByRole("button", { name: "Changer" }));
  expect(etape()).toBe("tout");
  expect(phrase()).toHaveFocus();
});
it("toucher ce qui est déjà coché replie aussi, et garde l'heure", () => {
  ouvrir();
  fireEvent.click(evt("Dégustation des cépages"));
  fireEvent.click(date(/^Samedi 2\sjanvier à\s15\sh/));
  toucher(evt("Dégustation des cépages"));
  expect(etape()).toBe("quand");
  expect(heure()).toHaveValue("15:00");
  toucher(date(/^Samedi 2\sjanvier à\s15\sh/));
  expect(etape()).toBe("fait");
  expect(heure()).toHaveValue("15:00");
});
it("les flèches du clavier parcourent la liste sans replier", () => {
  ouvrir();
  fireEvent.click(evt("Dégustation des cépages"));
  fireEvent.click(date(/^Samedi 9\sjanvier à\s15\sh/));
  expect(heure()).toHaveValue("15:00");
  expect(etape()).toBe("tout");
});
it("« Autre date » : une seule heure ce jour-là replie, plusieurs montrent les heures, un jour sans horaire demande l'heure", () => {
  ouvrir();
  const calendrier = (jour: string) => {
    fireEvent.click(screen.getByRole("button", { name: "Autre date" }));
    fireEvent.click(document.querySelector(`[data-date="${jour}"]`)!);
  };
  calendrier("2027-02-27");
  expect(etape()).toBe("fait");
  fireEvent.click(evt("Dégustation des cépages"));
  calendrier("2027-02-20");
  expect(etape()).toBe("quand");
  fireEvent.click(screen.getByRole("button", { name: "Autre heure" }));
  fireEvent.change(screen.getByRole("textbox", { name: /Taper l'heure/ }), { target: { value: "14:30" } });
  fireEvent.click(screen.getByRole("button", { name: "Choisir 14:30" }));
  expect(etape()).toBe("fait");
});
it("sur demande : replié quand le jour et l'heure sont choisis", () => {
  ouvrir();
  toucher(evt("Sortie d'entreprise"));
  expect(etape()).toBe("quand");
  fireEvent.click(screen.getByRole("button", { name: /^Date :/ }));
  fireEvent.click(document.querySelector('[data-date="2026-12-31"]')!);
  expect(etape()).toBe("quand");
  fireEvent.click(screen.getByRole("button", { name: /^Heure :/ }));
  fireEvent.change(screen.getByRole("textbox", { name: /Taper l'heure/ }), { target: { value: "18:00" } });
  fireEvent.click(screen.getByRole("button", { name: "Choisir 18:00" }));
  expect(etape()).toBe("fait");
});

it.each([
  ["tout est donné", { o: "vignes", d: "2027-01-09", h: "10:00" }, "fait"],
  ["l'événement et le jour", { o: "vignes", d: "2027-01-09" }, "quand"],
  ["l'événement seul", { o: "vignes" }, "quand"],
  ["rien", {}, "tout"],
  ["le jour seul", { d: "2027-01-09" }, "tout"],
  ["une offre archivée ou inconnue", { o: "archivee", d: "2027-01-09", h: "10:00" }, "tout"],
  ["une date fausse", { o: "vignes", d: "2027-02-31", h: "10:00" }, "quand"],
  ["une heure fausse", { o: "vignes", d: "2027-01-09", h: "99:00" }, "quand"],
  ["une demande complète", { demande: "complete" }, "fait"],
  ["une demande sans heure", { demande: "sans-heure" }, "quand"],
])("l'adresse décide du repli : %s", async (_, q, attendu) => {
  render(await PageNouvelleReservation({ params: Promise.resolve({ slug: "a" }), searchParams: Promise.resolve(q) }));
  expect(etape()).toBe(attendu);
});
it("l'écran gardé suit l'adresse : un autre créneau ouvre une saisie neuve, le même la retrouve", async () => {
  const page = (q: Record<string, string>) => PageNouvelleReservation({ params: Promise.resolve({ slug: "a" }), searchParams: Promise.resolve(q) });
  const dix = { o: "vignes", d: "2027-01-02", h: "10:00" };
  const { rerender } = render(await page(dix));
  const nom = () => screen.getByLabelText("Nom");
  const saisir = () => fireEvent.change(nom(), { target: { value: "Laura" } });
  saisir();
  rerender(await page(dix));
  expect(nom()).toHaveValue("Laura");
  rerender(await page({ ...dix, h: "15:00" }));
  expect(nom()).toHaveValue("");
  expect(heure()).toHaveValue("15:00");
  for (const autre of [{ ...dix, o: "cepages" }, { ...dix, d: "2027-01-09" }, {}]) {
    saisir();
    rerender(await page(autre));
    expect(nom()).toHaveValue("");
  }
});
it("un lien ouvre l'assistant, prêt à écouter", async () => {
  render(await PageNouvelleReservation({ params: Promise.resolve({ slug: "a" }), searchParams: Promise.resolve({}) }));
  expect(screen.getByRole("link", { name: "Le dire à l'assistant" })).toHaveAttribute("href", "/cave/a/assistant?micro=1");
});
it("un brouillon retrouvé s'ouvre replié", async () => {
  sessionStorage.setItem(cleBrouillon("m", "cle"), JSON.stringify({ le: Date.now(), valeurs: { nom: "Alice", date: "2027-01-09", heure: "10:00" } }));
  ouvrir({ membre: "m", reprise: "cle", etape: "quand" });
  await screen.findByDisplayValue("Alice");
  expect(etape()).toBe("fait");
});
it("taper le nom n'annonce rien ; changer de date annonce une fois le rendez-vous", () => {
  ouvrir();
  const avant = annonce();
  fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Laura" } });
  expect(annonce()).toBe(avant);
  toucher(date(/^Samedi 9\sjanvier/));
  expect(annonce()).toBe("Visite des vignes, samedi 9 janvier à 10 h");
  expect(document.querySelectorAll('.nr-phrase [role="status"]')).toHaveLength(1);
});
it("« Modifier » ne se replie jamais", () => {
  ouvrir({ edition: { id: "1", version: "v", date: "2027-01-02", heure: "10:00", adultes: 2, enfants: 0, remarques: "", nom: "Jean", options: [], prixDevisCentimes: null } });
  toucher(date(/^Samedi 9\sjanvier/));
  expect(etape()).toBeNull();
});
