import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import PageOffres from "./offres/page";
import PageDisponibilites from "./offres/[id]/disponibilites/page";
import PageSite from "./reglages/site/page";
import PageAujourdhui from "./aujourdhui/page";
import { ListePlusLoin } from "./aujourdhui/ouverture";
import { CarteFermetures } from "./calendrier-ui";

// Les écarts de la semaine jouée le 25.12.2026 : S11, V4 et V7.
const e = vi.hoisted(() => ({ validation: "en_attente", etat: "reservable" }));
const cave = { slug: "cave", id: "c", acces: { role: "proprietaire" }, alertes: [], langues: ["fr"], adresse: "Fully", couleur: "#800000", horizonJours: 60 };
const offre = { id: "o", type: "degustation", statut: "publiee", archiveeLe: null, textes: [{ langue: "fr", titre: "Visite", etat: "relu" }], languesPubliees: ["fr"], photos: [], options: [], dureeMinutes: 60, personnesMin: 1, personnesMax: 8, modePrix: "gratuit", modeDisponibilite: "reguliers", confirmation: "immediate" };
const dispo = { fermetures: [], reservations: [], externes: [], horaires: [], dates: [], blocages: [], incompatibles: [] };
vi.mock("./donnees", () => ({ caveOu404: () => ({ ...cave, validation: e.validation }) }));
vi.mock("@/db/calendrier", () => ({ contexteDe: () => ({}), chargerCalendrier: () => ({ offres: [offre], dispo, fermees: [] }) }));
vi.mock("@/db/jour", () => ({ lireJournee: () => ({ offres: [offre], invites: [], dispo, aTraiter: [], nonPartis: [], demandes: 0 }) }));
vi.mock("@/domaine/calendrier/regles", async (importer) => ({
  ...await importer<object>(), creneauxSurPlage: () => [], creneauxAVenir: () => [], etatOffreCalendrier: () => e.etat, resumerCalendrier: () => new Map([["o", { etat: e.etat, nbAVenir: 0 }]]),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));

const params = Promise.resolve({ slug: "cave", id: "o" });
const avec = (q: Record<string, string>) => ({ params, searchParams: Promise.resolve(q) });
beforeEach(() => Object.assign(e, { validation: "en_attente", etat: "reservable" }));

it.each([
  ["publiee", "reservable", "Offre prête : elle sera visible une fois ta cave validée."],
  ["publiee", "sans_creneau", /Offre prête.*créneau à venir.*ta cave.*validée/],
  ["publiee-sans-photo", "reservable", /Offre prête, mais la photo/],
])("S11 — cave en attente, %s (%s) : l'offre est prête, pas réservable", async (fait, etat, texte) => {
  e.etat = etat;
  const { container } = render(await PageOffres(avec({ fait, offre: "o" })));
  expect(screen.getByText(texte)).toBeVisible();
  expect(container).not.toHaveTextContent(/peuvent la réserver|offre réservable$/);
});

it("S11 — cave validée : les phrases ne changent pas", async () => {
  e.validation = "validee";
  render(await PageOffres(avec({ fait: "publiee", offre: "o" })));
  expect(screen.getByText("Offre publiée : les visiteurs peuvent la réserver.")).toBeVisible();
});

it.each([["en_attente", /^Aucune offre prête/, /quand ta cave est validée, qu'elle est publiée/], ["validee", /^Aucune offre réservable/, /quand elle est publiée/]])("S11 — aucune offre avec un créneau, cave %s", async (validation, vide, pied) => {
  Object.assign(e, { validation, etat: "sans_creneau" });
  render(await PageOffres(avec({})));
  expect(screen.getByText(vide)).toBeVisible();
  expect(screen.getByText(pied)).toBeVisible();
});

it.each([["en_attente", /est prête.*validée/], ["validee", /est maintenant réservable/]])("S11 — premier créneau ajouté, cave %s", async (validation, texte) => {
  e.validation = validation;
  render(await PageDisponibilites(avec({ fait: "horaire", avant: "sans_creneau" })));
  expect(screen.getByText(texte)).toBeVisible();
});

it.each([[false, "Ta première offre est prête", "Visible une fois ta cave validée."], [true, "Ta première offre est en ligne", "Fait."]])("S11 — « Pour aller plus loin », cave validée : %s", (publiee, titre, aide) => {
  render(<ListePlusLoin slug="cave" publiee={publiee} liste={[{ cle: "offre", fait: true }]} />);
  expect(screen.getByText(titre)).toBeVisible();
  expect(screen.getByText(aide)).toBeVisible();
});

it.each([["en_attente", 1], ["validee", 0]])("S11 — le lien et le code QR des réglages préviennent, cave %s", async (validation, n) => {
  e.validation = validation;
  render(await PageSite(avec({})));
  expect(screen.queryAllByText(/une fois ta cave validée.*Attends avant de les partager/)).toHaveLength(n);
});

it("V4 — retirer une fermeture demande une confirmation avant d'envoyer", () => {
  render(<CarteFermetures slug="cave" retour="/r" aujourdhui="2027-01-01" touchees={[]} fermetures={[{ id: "f", du: "2027-02-01", au: "2027-02-07", motif: "Vacances" }]} />);
  const oui = screen.getByText("Oui, retirer");
  expect(oui).not.toBeVisible();
  fireEvent.click(screen.getByLabelText("Retirer la fermeture Vacances"));
  expect(oui).toBeVisible();
  expect(screen.getByText(/Retirer « Vacances » \?/)).toBeVisible();
});

it("E2.4 — une fermeture nomme les réservations de ses jours, chacune ouvre sa fiche", () => {
  const touchee = (id: string, date: string, fermetureId = "f") => ({ id, fermetureId, etat: "a_prevenir" as const, telephone: null, paye: 0, note: null, date, heure: "10:00", nom: `Client ${id}`, personnes: 4 });
  const { container, rerender } = render(<CarteFermetures slug="cave" retour="/r" aujourdhui="2027-01-01" touchees={[touchee("a", "2027-02-01"), touchee("b", "2027-02-07"), touchee("c", "2027-02-08", "autre")]} fermetures={[{ id: "f", du: "2027-02-01", au: "2027-02-07", motif: "Vacances" }]} />);
  expect(screen.getByText("2 réservations ces jours-là : à prévenir")).toBeVisible();
  expect(screen.getByRole("link", { name: /Client a.*10:00 · 4 pers\./ })).toHaveAttribute("href", "/cave/cave/reservations/a?de=%2Fr");
  expect(screen.getByRole("link", { name: /Client b/ })).toBeVisible();
  expect(screen.queryByText("Client c")).toBeNull();
  // Beaucoup de visites : la liste attend un toucher.
  rerender(<CarteFermetures key="2" slug="cave" retour="/r" aujourdhui="2027-01-01" touchees={["1", "2", "3", "4", "5", "6"].map((i) => touchee(i, "2027-02-02"))} fermetures={[{ id: "f", du: "2027-02-01", au: "2027-02-07", motif: "Vacances" }]} />);
  expect(container.querySelector(".ferm-touchees")).not.toHaveAttribute("open");
  expect(screen.getByText("Client 6")).not.toBeVisible();
});

it("V7 — depuis Aujourd'hui, « Nouvelle réservation » laisse le formulaire choisir le prochain jour ouvert", async () => {
  render(await PageAujourdhui(avec({})));
  expect(screen.getByRole("link", { name: "Nouvelle réservation" })).toHaveAttribute("href", "/cave/cave/reservations/nouvelle");
});
