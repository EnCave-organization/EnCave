import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import PageReservation from "./[id]/page";
import { lireReservation } from "@/db/reservations";
import { caveOu404 } from "../donnees";
import { peutPrevenir } from "./envoi";

// Après l'enregistrement, le message redit la phrase. Elle vient de la réservation lue, jamais de l'adresse.
vi.mock("next/navigation", () => ({ useRouter: () => ({}), notFound: () => { throw new Error("404"); } }));
vi.mock("../donnees", () => ({ caveOu404: vi.fn(async () => ({ acces: { role: "proprietaire" } })) }));
vi.mock("./envoi", () => ({ peutPrevenir: vi.fn(() => false) }));
vi.mock("./actions", () => ({ accepter: vi.fn(), chiffrer: vi.fn(), confirmer: vi.fn(), presence: vi.fn(), rembourser: vi.fn() }));
vi.mock("../aujourdhui/actions", () => ({ noteDuJour: vi.fn() }));
vi.mock("@/db/reservations", () => ({ lireReservation: vi.fn() }));
const reservation = {
  id: "1", numero: 7, date: "2027-01-09", heure: "10:00", statut: "confirmee", titreOffre: "Dégustation dans les vignes", adultes: 2, enfants: 0, visiteur: { nom: "Laura Bonvin" },
  offre: { modePaiement: "sur_place" }, montantCentimes: 0, options: [], paiements: [], historique: [], alertes: [], messages: [],
};
const lue = (m: object = {}) => vi.mocked(lireReservation).mockResolvedValue({ ...reservation, ...m } as never);
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date("2026-12-29T11:00Z")); lue(); });
afterEach(() => vi.useRealTimers());
const ouvrir = async (q: Record<string, string>) => render(await PageReservation({ params: Promise.resolve({ slug: "cave", id: "1" }), searchParams: Promise.resolve(q) }));
const message = () => document.querySelector(".ec-toast")?.textContent?.replace(/\u00a0/g, " ");
const LAURA = "Tu as inscrit Laura Bonvin à la Dégustation dans les vignes, samedi 9 janvier à 10 h, 2 personnes.";

it.each(["creee", "creee-connu"])("« %s » : le message redit la phrase, sept secondes", async (fait) => {
  await ouvrir({ fait });
  expect(message()).toBe(LAURA);
  act(() => void vi.advanceTimersByTime(6900));
  expect(message()).toBe(LAURA);
  act(() => void vi.advanceTimersByTime(200));
  expect(message()).toBeUndefined();
});
it("un paramètre de plus dans l'adresse n'y change rien", async () => {
  await ouvrir({ fait: "creee", nom: "Pirate", date: "2030-01-01", titre: "Autre" });
  expect(message()).toBe(LAURA);
});
it("une demande à chiffrer : « C'est noté »", async () => {
  lue({ statut: "demandee", titreOffre: "Sortie d'entreprise", adultes: 14, visiteur: { nom: "Fiduciaire Morand" } });
  await ouvrir({ fait: "creee" });
  expect(message()).toBe("C'est noté : Fiduciaire Morand demande Sortie d'entreprise, samedi 9 janvier à 10 h, 14 personnes.");
});
it("« déjà enregistrée » garde son bandeau, sans message", async () => {
  await ouvrir({ fait: "deja" });
  expect(screen.getByText(/Déjà enregistrée au premier envoi/)).toBeVisible();
  expect(message()).toBeUndefined();
});
it("les autres messages durent comme avant", async () => {
  await ouvrir({ fait: "inchangee" });
  expect(message()).toBe("Rien n'a changé.");
  act(() => void vi.advanceTimersByTime(4300));
  expect(message()).toBeUndefined();
});
it.each([
  ["a_prevenir", true, "validee", "Un message part au visiteur."],
  ["a_prevenir", false, "validee", "Rien ne lui est envoyé : préviens-le toi-même."],
  ["a_prevenir", false, "en_attente", "Le message au visiteur partira une fois ta cave validée."],
  ["modifiee", true, "validee", "Rien n'est envoyé au visiteur."],
])("« %s », envoi possible %s, cave %s : le nouveau jour, puis « %s »", async (fait, envoi, validation, fin) => {
  vi.mocked(peutPrevenir).mockReturnValue(envoi);
  vi.mocked(caveOu404).mockResolvedValue({ validation, acces: { role: "proprietaire" } } as never);
  lue({ visiteur: { nom: "Laura Bonvin", email: "laura@example.com" } });
  await ouvrir({ fait });
  expect(message()).toBe(`C'est modifié : Laura Bonvin, samedi 9 janvier à 10 h, 2 personnes. ${fin}`);
  // La consigne est à la fin de la phrase : elle a le temps d'être lue.
  act(() => void vi.advanceTimersByTime(6900));
  expect(message()).toContain(fin);
});
it("cave en attente, visiteur sans e-mail : c'est à la cave de prévenir", async () => {
  vi.mocked(peutPrevenir).mockReturnValue(false);
  vi.mocked(caveOu404).mockResolvedValue({ validation: "en_attente", acces: { role: "proprietaire" } } as never);
  await ouvrir({ fait: "a_prevenir" });
  expect(message()).toMatch(/préviens-le toi-même\.$/);
});
it("la réservation d'une autre cave : 404", async () => {
  vi.mocked(lireReservation).mockResolvedValue(null as never);
  await expect(ouvrir({ fait: "creee" })).rejects.toThrow("404");
});
