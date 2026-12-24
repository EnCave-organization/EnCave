import { renderToStaticMarkup } from "react-dom/server";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import Jour from "./aujourdhui/page";
import Agenda from "./agenda/page";
import Paiement from "./reglages/paiement/page";
import { OngletsReglages } from "./reglages/onglets";
import Nouvelle from "./offres/nouvelle/page";
import { Boite } from "./demandes/boite";

const props = { params: Promise.resolve({ slug: "cave" }), searchParams: Promise.resolve({}) };
const cave = { slug: "cave", acces: { role: "proprietaire" }, demonstration: true, paiementTwint: true, paiementPret: true, raisonSociale: "", adresse: "Rue du Vin 1, 1926 Fully", email: "a@example.org", formeJuridique: "sa", langues: ["fr"] };
const offre = { id: "o", statut: "publiee", textes: [{ langue: "fr", titre: "Visite" }], dureeMinutes: 60 };
const invite = { id: "r", offreId: "o", heure: "23:59", statut: "confirmee", nom: "Rossi", adultes: 2, enfants: 1, options: [], langue: "fr", montantCentimes: 5000 };
const jour = { offres: [offre], invites: [invite], dispo: { fermetures: [], reservations: [], externes: [] }, demandes: 1,
  aTraiter: [1, 2, 3].map(id => ({ id, devis: "a_chiffrer", date: "2027-01-01", heure: "10:00", nom: "Groupe " + id, personnes: 8 })) };
vi.mock("./donnees", () => ({ caveOu404: vi.fn(() => cave) }));
vi.mock("@/db/jour", () => ({ lireJournee: vi.fn(() => jour) }));
vi.mock("@/db/offres", () => ({ listerOffres: () => [] }));
vi.mock("./offres/fiche", () => ({ FicheOffre: () => null }));
vi.mock("@/db/calendrier", () => ({ contexteDe: () => ({}), chargerCalendrier: vi.fn(() => ({ ...jour, agendas: [], reservations: [] })) }));
vi.mock("@/domaine/calendrier/regles", async (importer) => ({
  ...await importer<typeof import("@/domaine/calendrier/regles")>(),
  creneauxSurPlage: vi.fn((_: unknown, date: string) => [{ date, offreId: "o", heure: "23:59", prises: 0, capacite: 12, etat: "ouvert" }]),
}));
vi.mock("@/connecteurs/paiement/prestataire", () => ({ compteDuMode: () => "compte", peutRelierStripe: () => true, enLigneDisponible: () => true, configPaiement: vi.fn(() => ({ mode: "test" })) }));
vi.mock("@/db/demandes", () => ({ listerDemandes: (_: unknown, f: string, maintenant: Date) => ({
  aTraiter: 1, ignoreesSemaine: 0, liste: [19, 2, 1, 0].map(j => ({ id: String(j), canal: "email", etat: "brouillon", expediteurNom: "Anna", texte: "Bonjour", langue: "de", recueLe: new Date(+maintenant - j * 86400000) })),
}) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("./agenda/glisser", () => ({ GlisserCreneaux: () => null, GlisserReservations: ({ children }: React.PropsWithChildren) => children, GlisserPlage: () => null }));

it("annonce le prochain accueil avant la liste et replie la quatrième tâche", async () => {
  const { container } = render(await Jour(props));
  expect(container.querySelector(".sum")).toHaveTextContent(/Prochain accueil.*23:59.*Rossi.*3 pers.*Visite/);
  expect([...container.querySelectorAll("h2")].map(h => h.id)).toEqual(["liste-du-jour", "a-faire"]);
  expect(container.querySelector("details .todo-row")).not.toBeVisible();
  expect(container.querySelectorAll(".todo-row")).toHaveLength(4);
});

it("n’affiche qu’une phrase quand la cave est fermée sans visite", async () => {
  const { lireJournee } = await import("@/db/jour");
  const { creneauxSurPlage } = await import("@/domaine/calendrier/regles");
  vi.mocked(lireJournee).mockResolvedValueOnce({ ...jour, invites: [], dispo: { fermetures: [{ du: "2000-01-01", au: "2099-01-01" }] } } as unknown as Awaited<ReturnType<typeof lireJournee>>);
  vi.mocked(creneauxSurPlage).mockReturnValueOnce([]);
  render(await Jour(props));
  expect(screen.getByText(/Cave fermée jusqu/)).toBeVisible();
  expect(screen.queryByText(/Rien de prévu|Personne d'attendu/)).toBeNull();
});

it("ouvre les sept réglages dans une feuille nommée", () => {
  render(<OngletsReglages slug="cave" role="proprietaire" courant="site" />);
  fireEvent.click(screen.getByRole("button", { name: "Réglages : Module du site" }));
  const feuille = screen.getByRole("dialog", { name: "Réglages" });
  expect(feuille.querySelectorAll("a")).toHaveLength(7);
  expect(feuille.querySelector('a[aria-current="page"]')).toHaveTextContent("Module du site");
});

it("réserve la ligne compacte au créneau simple du jour", async () => {
  const { container } = render(await Agenda(props));
  expect(container.querySelector(".ag-ligne .slot-time")).toHaveTextContent("23:59");
});

it("garde la carte détaillée de l’agenda pour deux groupes", async () => {
  const { chargerCalendrier } = await import("@/db/calendrier");
  const date = "2027-01-05";
  const reservations = ["Rossi", "Martin"].map(nom => ({ ...invite, nom, id: nom, date, personnes: 3 }));
  vi.mocked(chargerCalendrier).mockResolvedValueOnce({ ...jour, agendas: [], reservations } as unknown as Awaited<ReturnType<typeof chargerCalendrier>>);
  const { container } = render(await Agenda({ ...props, searchParams: Promise.resolve({ d: date }) }));
  expect(container.querySelectorAll(".ag-card .ag-resa li")).toHaveLength(2);
  expect(container.querySelector(".ag-ligne")).toBeNull();
});

it("distingue le test TWINT des mentions manquantes", async () => {
  const { container } = render(await Paiement(props));
  expect(container.querySelector('a[href="#mentions"]')).toHaveTextContent("Compléter");
  expect(screen.getByText("Informations à compléter")).toBeVisible();
  expect(container.querySelector(".etat-twint")).toHaveTextContent("Actif en test");
});

it("réserve le feu vert TWINT au compte réel avec les mentions complètes", async () => {
  const { configPaiement } = await import("@/connecteurs/paiement/prestataire");
  const { caveOu404 } = await import("./donnees");
  vi.mocked(configPaiement).mockReturnValueOnce({ mode: "reel", cle: null });
  vi.mocked(caveOu404).mockResolvedValueOnce({ ...cave, demonstration: false, raisonSociale: "Cave SA" } as unknown as Awaited<ReturnType<typeof caveOu404>>);
  render(await Paiement(props));
  expect(screen.getByText("Prêt pour les paiements réels")).toBeVisible();
  expect(screen.queryByText("Actif en test")).toBeNull();
});

it("date une demande en attente de plus de 48 heures", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2027-01-05T12:00:00+01:00"));
  try {
    render(await Boite({ cave: cave as unknown as Parameters<typeof Boite>[0]["cave"], q: {} }));
  } finally {
    vi.useRealTimers();
  }
  expect(screen.getByText("Il y a 19 jours")).toHaveClass("ib-retard");
  expect(screen.getByText("Hier")).toBeVisible();
  expect(screen.getByText("Aujourd’hui")).toBeVisible();
  expect(screen.getByText("Il y a 2 jours")).not.toHaveClass("ib-retard");
});

it("ne promet pas un brouillon enregistré à l’entrée", async () => {
  render(await Nouvelle(props));
  expect(screen.getByText("Non enregistrée")).toBeVisible();
  expect(screen.getByText("Dicter plutôt")).toBeVisible();
});

it.each([["09:30", false], ["10:30", true]])("annonce les groupes de 10:00 à %s", async (heure, enCours) => {
  const { lireJournee } = await import("@/db/jour");
  vi.useFakeTimers({ toFake: ["Date"] });
  try {
    vi.setSystemTime(new Date("2027-01-05T" + heure + ":00+01:00"));
    const invites = [
      { ...invite, heure: "10:00" },
      { ...invite, heure: "11:00", nom: "Durand", id: "d" },
      { ...invite, heure: "10:00", nom: "Martin", id: "m", adultes: 5 },
      { ...invite, heure: "08:30", nom: "Terminé", id: "t" },
      { ...invite, heure: "10:00", nom: "Déjà là", statut: "venue", id: "v" },
    ];
    vi.mocked(lireJournee).mockResolvedValueOnce({ ...jour, invites } as unknown as Awaited<ReturnType<typeof lireJournee>>);
    const { container } = render(await Jour(props));
    const resume = container.querySelector(".sum");
    expect(resume).toHaveTextContent(/10:00.*2 groupes.*9 personnes.*Rossi.*Martin/);
    expect(resume).not.toHaveTextContent(/Terminé|Déjà là/);
    expect(resume?.textContent?.includes("en cours")).toBe(enCours);
    expect(resume?.textContent?.includes("11:00 · Durand")).toBe(enCours);
  } finally {
    vi.useRealTimers();
  }
});

it("sert les liens de réglage avant que le bouton soit prêt", () => {
  const html = renderToStaticMarkup(<OngletsReglages slug="cave" role="proprietaire" courant="site" />);
  const doc = new DOMParser().parseFromString(html, "text/html");
  expect(doc.querySelector("nav a[aria-current=page]")?.textContent).toBe("Module du site");
  expect(doc.querySelector("button")?.hasAttribute("data-pret")).toBe(false);
});
