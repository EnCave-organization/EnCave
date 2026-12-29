import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import type { EtatPrevenu } from "@/domaine/calendrier/prevenir";
import { CarteFermetures } from "./calendrier-ui";
import { SuiviEnvoi } from "./agenda/fermetures/suivi-envoi";
import { ReservationsTouchees, ToastPrevenir, type ToucheeAffichee } from "./fermetures-touchees";

// E2.4 — L'état de chaque visiteur sous une fermeture, d'après la maquette « prevenir-fermeture ».
const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
beforeEach(() => refresh.mockReset());

const le = new Date("2026-12-29T09:00:00Z");
const touchee = (id: string, etat: EtatPrevenu, plus: Partial<ToucheeAffichee> = {}): ToucheeAffichee => ({
  id, fermetureId: "f", etat, date: "2027-01-12", heure: "16:00", nom: `Client ${id}`, personnes: 4, telephone: "+41790000012", paye: 0,
  note: etat === "prevenu" ? { date: "2027-01-12", moyen: "email", le, etat: "envoye", erreur: null } : null, ...plus,
});
const afficher = (touchees: ToucheeAffichee[], ouverte = false) => render(<ReservationsTouchees slug="cave" touchees={touchees} retour="/cave/cave/agenda/fermetures" aujourdhui="2026-12-29" ouverte={ouverte} />);
const FICHE = "/cave/cave/reservations/a?de=%2Fcave%2Fcave%2Fagenda%2Ffermetures";

it.each<[EtatPrevenu, pastille: string, geste: string | null, telephone: boolean]>([
  ["a_prevenir", "À prévenir", null, false],
  ["sans_email", "À appeler", "J'ai appelé", true],
  ["email_impossible", "À appeler", "J'ai appelé", true],
  ["demande", "Demande", "Répondre", false],
  ["paiement", "Paiement en cours", null, false],
  ["envoi", "Envoi en cours", null, false],
  ["prevenu", "Prévenu le 29 déc.", "Déplacer ou annuler", false],
  ["pas_parti", "Pas parti", "Réessayer", false],
])("état %s : pastille « %s », geste %s", (etat, pastille, geste, telephone) => {
  afficher([touchee("a", etat)]);
  const ligne = within(screen.getByRole("listitem"));
  expect(ligne.getByText(pastille)).toBeVisible();
  const liens = ligne.queryAllByRole("link").filter((l) => l.getAttribute("href") === FICHE);
  expect(liens[0]).toHaveAccessibleName(/^Client a/);
  if (geste === "Répondre" || geste === "Déplacer ou annuler") expect(ligne.getByRole("link", { name: `${geste} : Client a` })).toHaveAttribute("href", FICHE);
  else if (geste) expect(ligne.getByRole("button", { name: `${geste} : Client a` })).toBeVisible();
  if (!geste || liens.length === 2) expect(ligne.queryByRole("button")).toBeNull();
  expect(!!ligne.queryByRole("link", { name: "+41790000012" })).toBe(telephone);
});

it("« Prévenir » ouvre l'envoi, seulement s'il reste un e-mail à envoyer", () => {
  const { unmount } = afficher([touchee("a", "a_prevenir"), touchee("b", "a_prevenir")]);
  expect(screen.getByRole("link", { name: "Prévenir les visiteurs" })).toHaveAttribute("href", "/cave/cave/agenda/fermetures/f/prevenir");
  unmount();
  const seule = afficher([touchee("a", "a_prevenir"), touchee("b", "prevenu")]);
  expect(screen.getByRole("link", { name: "Prévenir le visiteur" })).toBeVisible();
  seule.unmount();
  afficher([touchee("a", "sans_email"), touchee("b", "demande"), touchee("c", "pas_parti")]);
  expect(screen.queryByRole("link", { name: /^Prévenir/ })).toBeNull();
});

it("un message pas parti dit quoi faire, et une adresse refusée se dit à appeler", () => {
  afficher([touchee("a", "pas_parti"), touchee("b", "email_impossible")]);
  expect(screen.getByText("L'e-mail n'est pas parti. Réessaie. Si ça recommence, vérifie l'adresse sur sa fiche.")).toBeVisible();
  expect(screen.getByText("E-mail pas possible, à appeler")).toBeVisible();
});

it("une visite payée le dit, sans téléphone rien à toucher", () => {
  afficher([touchee("a", "sans_email", { paye: 52000, telephone: null })]);
  expect(screen.getByText(/16:00 · 4 pers\. · 520.CHF payés/)).toBeVisible();
  expect(screen.getAllByRole("link")).toHaveLength(1);
});

it("pas parti d'abord, puis ce qui attend, puis ce qui est fait", () => {
  afficher([touchee("1", "prevenu"), touchee("2", "sans_email"), touchee("3", "pas_parti"), touchee("4", "demande")]);
  expect(screen.getAllByRole("listitem").map((l) => l.querySelector("b")!.textContent)).toEqual(["Client 3", "Client 2", "Client 4", "Client 1"]);
});

it("au-delà de cinq, la liste reste repliée, sauf après un geste sur cette fermeture", () => {
  const six = ["1", "2", "3", "4", "5", "6"].map((i) => touchee(i, "a_prevenir"));
  const { container, unmount } = afficher(six);
  expect(screen.getByText("Voir les 6 réservations")).toBeVisible();
  expect(container.querySelector("details")).not.toHaveAttribute("open");
  unmount();
  expect(afficher(six, true).container.querySelector("details")).toHaveAttribute("open");
});

it("retirer une fermeture rappelle qui croit qu'elle tient ; « Ajouter » redevient rouge quand plus personne n'attend", () => {
  const carte = (touchees: ToucheeAffichee[]) => <CarteFermetures slug="cave" retour="/r" aujourdhui="2026-12-29" touchees={touchees} fermetures={[{ id: "f", du: "2027-01-11", au: "2027-01-17", motif: "Congés" }]} />;
  const { rerender } = render(carte([touchee("1", "prevenu"), touchee("2", "envoi"), touchee("3", "a_prevenir")]));
  fireEvent.click(screen.getByLabelText("Retirer la fermeture Congés"));
  expect(screen.getByText(/2 visiteurs croient déjà que tu fermes : à toi de les recontacter\./)).toBeVisible();
  expect(screen.getByRole("button", { name: "Ajouter la fermeture" })).not.toHaveClass("ec-btn--primary");
  rerender(carte([]));
  expect(screen.queryByText(/croi/)).toBeNull();
  expect(screen.getByRole("button", { name: "Ajouter la fermeture" })).toHaveClass("ec-btn--primary");
});

it.each([
  [{ fait: "prevenus", rf: "2", f: "f" }, "Un message part à 2 visiteurs. Client b reste à appeler."],
  [{ fait: "appele", f: "f", r: "a" }, "Appel noté pour Client a."],
  [{ fait: "repart", f: "f", r: "a" }, "Le message repart."],
  [{ fait: "rien", f: "f" }, "Rien n'est parti : la réservation a changé entre-temps."],
  [{ fait: "inchange", f: "f" }, "Rien n'a changé : la ligne montre où il en est."],
])("le message du bas après %o", (q, texte) => {
  render(<ToastPrevenir slug="cave" q={q} retour="/r" touchees={[touchee("a", "prevenu"), touchee("b", "sans_email"), touchee("c", "sans_email", { fermetureId: "autre" })]} />);
  expect(screen.getByRole("status")).toHaveTextContent(texte);
  expect(!!screen.queryByRole("button", { name: "Annuler" })).toBe(q.fait === "appele");
});

it("une adresse bricolée n'affiche rien", () => {
  const { container } = render(<ToastPrevenir slug="cave" q={{ fait: "prevenus", rf: "<b>", f: "f" }} retour="/r" touchees={[]} />);
  expect(container).toBeEmptyDOMElement();
});

it("« Envoi en cours » se relit seul, jamais sous un message du bas, puis s'arrête", () => {
  vi.useFakeTimers();
  try {
    const { rerender } = render(<><div className="toast" /><SuiviEnvoi /></>);
    vi.advanceTimersByTime(6000);
    expect(refresh).not.toHaveBeenCalled();
    rerender(<><i /><SuiviEnvoi /></>);
    vi.advanceTimersByTime(4000);
    expect(refresh).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(600_000);
    expect(refresh).toHaveBeenCalledTimes(10);
  } finally {
    vi.useRealTimers();
  }
});
