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
const cave = { alertes: [], slug: "cave", acces: { role: "proprietaire" }, demonstration: true, paiementTwint: true, paiementPret: true, raisonSociale: "", adresse: "Rue du Vin 1, 1926 Fully", email: "a@example.org", formeJuridique: "sa", langues: ["fr"] };
const offre = { id: "o", statut: "publiee", textes: [{ langue: "fr", titre: "Visite" }], dureeMinutes: 60 };
const invite = { id: "r", offreId: "o", heure: "23:59", statut: "confirmee", nom: "Rossi", adultes: 2, enfants: 1, options: [], langue: "fr", montantCentimes: 5000 };
const jour = { offres: [offre], invites: [invite], dispo: { fermetures: [], reservations: [], externes: [] }, demandes: 1, nonPartis: [],
  aTraiter: [1, 2, 3].map(id => ({ id, devis: "a_chiffrer", date: "2027-01-01", heure: "10:00", nom: "Groupe " + id, personnes: 8 })) };
vi.mock("./donnees", () => ({ initiales: () => "CV", caveOu404: vi.fn(() => cave) }));
vi.mock("@/db/jour", () => ({ lireJournee: vi.fn(() => jour) }));
vi.mock("@/db/offres", () => ({ listerOffres: () => [] }));
vi.mock("./offres/fiche", () => ({ FicheOffre: () => null }));
vi.mock("@/db/calendrier", () => ({ contexteDe: () => ({}), chargerCalendrier: vi.fn(() => ({ ...jour, agendas: [], reservations: [] })) }));
vi.mock("@/domaine/calendrier/regles", async (importer) => ({
  ...await importer<typeof import("@/domaine/calendrier/regles")>(),
  creneauxSurPlage: vi.fn((_: unknown, date: string) => [{ date, offreId: "o", heure: "23:59", prises: 0, capacite: 12, etat: "ouvert" }]),
}));
vi.mock("@/connecteurs/paiement/prestataire", () => ({ compteDuMode: () => "compte", peutRelierStripe: () => true, enLigneDisponible: () => true, paiementVisible: () => true, configPaiement: vi.fn(() => ({ mode: "test" })) }));
vi.mock("@/db/demandes", () => ({ compterDemandes: () => 0, lireDemande: vi.fn(), listerDemandes: vi.fn((_: unknown, f: string, maintenant: Date) => ({
  aTraiter: 1, ignoreesSemaine: 0, liste: [19, 2, 1, 0].map(j => ({ id: String(j), date: j === 19 ? "2020-01-01" : null, canal: "email", etat: "brouillon", expediteurNom: "Anna", texte: "Bonjour", langue: "de", recueLe: new Date(+maintenant - j * 86400000) })),
})) }));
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

vi.mock("@/db/notifications", () => ({ adresseApp: () => "https://example.org", compterEnvois: vi.fn(() => ({ etats: { envoye: 4, bloque: 17 }, sansEmail: 0 })), lireModeles: () => ({ modeles: [] }) }));
vi.mock("./nav-lien", () => ({ NavLien: () => null }));
const exemple = { id: "d", canal: "email", expediteurNom: "Anna", expediteurContact: "a@example.org", langue: "de", recueLe: new Date(), date: "2020-01-01", offreId: "o", heure: "10:00", reponse: "Guten Tag", creneauxProposes: [{ date: "2020-01-01", heure: "10:00" }] };
async function ouvrir(champs: object) {
  const { lireDemande } = await import("@/db/demandes");
  vi.mocked(lireDemande).mockResolvedValueOnce({ ...exemple, ...champs } as unknown as Awaited<ReturnType<typeof lireDemande>>);
  return render(await Boite({ cave: cave as unknown as Parameters<typeof Boite>[0]["cave"], id: "d", q: {} }));
}

it.each(["Bonjour", null])("écarte un brouillon périmé et montre le français disponible (%s)", async reponseFr => {
  await ouvrir({ etat: "brouillon", reponseFr });
  expect(screen.getByText(/La date proposée est passée/)).toBeVisible();
  expect(screen.queryByRole("button", { name: "Envoyer la réponse" })).toBeNull();
  expect(screen.getByText(reponseFr ?? "Traduction non disponible", { selector: "p" })).toBeVisible();
});

it("transmet la demande à la saisie sans exposer les coordonnées", async () => {
  await ouvrir({ etat: "a_chiffrer" });
  const url = new URL(screen.getByText("Inscrire la demande").closest("a")!.href);
  expect(Object.fromEntries(url.searchParams)).toEqual({ demande: "d", o: "o", d: exemple.date, h: exemple.heure });
});

it("propose d’ouvrir la visite passée et annonce la prochaine à la cave vide", async () => {
  const { lireJournee } = await import("@/db/jour");
  vi.mocked(lireJournee).mockResolvedValueOnce({ ...jour, invites: [], prochaine: { id: "p1", date: "2099-01-09", heure: "10:00", nom: "Rey", personnes: 2 },
    aTraiter: [{ ...jour.aTraiter[0], date: "2020-01-01", tenueJusquAu: new Date(Date.now() - 17 * 86400000) }] } as unknown as Awaited<ReturnType<typeof lireJournee>>);
  render(await Jour(props));
  expect(screen.getByRole("link", { name: /Prochaine visite.*Rey, 2 personnes/ })).toHaveAttribute("href", expect.stringContaining("/reservations/p1"));
  expect(screen.getByText(/date passée.*en retard de 17 jours/)).toBeVisible();
  expect(screen.getByText(/date passée.*en retard/).closest("li")).toHaveTextContent("Ouvrir");
});

it("accorde les nombres de messages sans supposer la cause du blocage", async () => {
  const { default: Messages } = await import("./reglages/messages/page");
  render(await Messages(props));
  expect(screen.getByText(/4 envoyés, 17 non envoyés/)).not.toHaveTextContent(/aux vrais visiteurs/);
});

it("propose le lien et le QR avant le code", async () => {
  const { default: Site } = await import("./reglages/site/page");
  const { container } = render(await Site(props));
  expect(screen.getByText("Copier le code")).toBeVisible();
  expect(screen.getByText("Copier l’adresse de la page")).toBeVisible();
  expect(screen.getByText(/Modifier le HTML.*Mettre à jour.*Enregistrer/)).toBeVisible();
  expect(screen.getByText(/Rien ne s'affiche \?/)).toBeVisible();
  expect(container.querySelector(".reglages-module h2")).toHaveTextContent("Le plus simple");
  expect(screen.getByLabelText("Comment montrer la réservation")).toHaveClass("choix-site");
});

it("nomme le micro à l’écran", async () => {
  const { Coquille } = await import("./coquille");
  const html = renderToStaticMarkup(await Coquille({ ...props, children: null }));
  expect(html).toContain(">Dicter<");
});

it("permet de classer depuis la liste et compte les jours après 48 h", async () => {
  render(await Boite({ cave: cave as unknown as Parameters<typeof Boite>[0]["cave"], q: {} }));
  expect(screen.getByText(/date passée.*en retard de 17 jours/)).toBeVisible();
  expect(screen.getByRole("button", { name: "Classer" })).toBeVisible();
});

it("masque le nom de la prochaine visite à l’accueil", async () => {
  const { lireJournee } = await import("@/db/jour");
  const { caveOu404 } = await import("./donnees");
  vi.mocked(caveOu404).mockResolvedValueOnce({ ...cave, acces: { role: "accueil" } } as never);
  vi.mocked(lireJournee).mockResolvedValueOnce({ ...jour, invites: [], prochaine: { id: "p1", date: "2099-01-09", heure: "10:00", nom: "Rey", personnes: 2 } } as never);
  render(await Jour(props));
  expect(screen.getByText(/Prochaine visite.*10:00.*2 personnes/)).not.toHaveTextContent("Rey");
});

it("permet de rouvrir une demande classée", async () => {
  await ouvrir({ etat: "classee" });
  expect(screen.getByText("Remettre dans les demandes à traiter")).toBeVisible();
});

it("compte les jours civils suisses même à l’heure d’hiver", async () => {
  const { retardEnJours } = await import("@/domaine/jour/regles");
  expect(retardEnJours(new Date("2026-10-24T09:00Z"), new Date("2026-10-25T10:00Z"))).toBe("en retard de 1 jour");
  expect(retardEnJours(new Date("2026-12-20T23:01Z"), new Date("2026-12-21T22:30Z"))).toBe("en retard depuis aujourd’hui");
});

it.each([
  ["whatsapp", "bloque", "WhatsApp n'est pas relié : copie la réponse dans WhatsApp.", "WhatsApp n'est pas relié"],
  ["email", "a_envoyer", null, "Ta cave est en cours de vérification"],
] as const)("explique le blocage %s", async (canal, envoi, erreurEnvoi, motif) => {
  const { container } = await ouvrir({ etat: "repondue", canal, envoi, erreurEnvoi, reponduLe: new Date() });
  expect(container.querySelector(".bubble--out")).toHaveTextContent(motif);
  expect(container.querySelector(".bubble--out")).not.toHaveTextContent("aux vrais visiteurs");
});

const nonParti = { id: "m", reservationId: "r9", type: "confirmation", nom: "Jean Rey", date: "2099-01-09", heure: "10:00" };

it("signale un message non parti, avec « Ouvrir » et « C’est réglé »", async () => {
  const { lireJournee } = await import("@/db/jour");
  vi.mocked(lireJournee).mockResolvedValueOnce({ ...jour, demandes: 0, aTraiter: [], nonPartis: [nonParti] } as never);
  render(await Jour(props));
  const ligne = screen.getByText("Confirmation non partie · Jean Rey").closest("li")!;
  expect(ligne).toHaveTextContent(/10:00.*Vérifie son e-mail ou appelle/);
  expect(ligne.querySelector("a")).toHaveAttribute("href", expect.stringContaining("/cave/cave/reservations/r9"));
  expect(ligne.querySelector("button")).toHaveTextContent("C'est réglé");
});

it("ne montre pas les messages non partis à l’accueil", async () => {
  const { lireJournee } = await import("@/db/jour");
  const { caveOu404 } = await import("./donnees");
  vi.mocked(caveOu404).mockResolvedValueOnce({ ...cave, acces: { role: "accueil" } } as never);
  vi.mocked(lireJournee).mockResolvedValueOnce({ ...jour, nonPartis: [nonParti] } as never);
  render(await Jour(props));
  expect(screen.queryByText(/Jean Rey/)).toBeNull();
});

it("V3 — les clients sans e-mail sont dits à part, plus dans « non envoyés »", async () => {
  const { default: Messages } = await import("./reglages/messages/page");
  const { compterEnvois } = await import("@/db/notifications");
  vi.mocked(compterEnvois).mockResolvedValueOnce({ etats: { envoye: 12, bloque: 0 }, sansEmail: 4 } as never);
  render(await Messages(props));
  expect(screen.getByText(/12 envoyés, 4 clients sans e-mail\./)).not.toHaveTextContent("non envoyé");
});

it.each([[2, "2 demandes de réservation à suivre"], [1, "1 demande de réservation à suivre"], [0, null]])(
  "S2 — Demandes ne dit pas « Tout est traité » tout seul (%s en attente)", async (reservations, phrase) => {
  const { listerDemandes } = await import("@/db/demandes");
  vi.mocked(listerDemandes).mockResolvedValueOnce({ liste: [], aTraiter: 0, ignoreesSemaine: 0, reservations });
  render(await Boite({ cave: cave as unknown as Parameters<typeof Boite>[0]["cave"], q: {} }));
  expect(screen.getByText("Tout est traité")).toBeVisible();
  const lien = screen.queryByRole("link", { name: "Voir les réservations" });
  if (!phrase) return expect(lien).toBeNull();
  expect(screen.getByText(phrase)).toBeVisible();
  expect(lien).toHaveAttribute("href", "/cave/cave/reservations?f=traiter");
});

it("V9 — le retour d'une action dit ce qui se passe, sans laisser croire qu'il reste à faire", async () => {
  const { MESSAGES_RETOUR } = await import("./toast-retour");
  expect(MESSAGES_RETOUR.confirmee).toBe("Réservation confirmée. Un message part au visiteur.");
  expect(MESSAGES_RETOUR["confirmee-sans-message"]).toBe("Réservation confirmée. Aucun message n'est envoyé au visiteur.");
  expect(Object.values(MESSAGES_RETOUR).join()).not.toContain("est prêt");
});
