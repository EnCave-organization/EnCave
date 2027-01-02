import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type { CaveConnectee } from "@/app/acces";
import { enregistrerPremiereOffre } from "../actions";
import { SESSION_FINIE } from "@/domaine/connexion/choix";
import { PasOffre } from "./pas-offre";

// Pilote : la dictée réussie revient sur la même page (`?offre=…&dicte=1`), et Next garde l'écran monté.
const offre = (id: string, titre: string, prixCentimes: number) => ({ id, prixCentimes, dureeMinutes: 90, personnesMax: 10, archiveeLe: null, modePrix: "par_personne", prixEnfantCentimes: null, personnesMin: 2, lieu: "Fully", infosPratiques: "", languesParlees: ["fr"], options: [], modifieeLe: new Date("2026-12-25T10:00:00Z"), textes: [{ langue: "fr", titre, description: "", etat: "relu" }] });
const modeles = vi.hoisted(() => ({ liste: [] as unknown[] }));
const offres = vi.hoisted(() => ({ liste: [] as unknown[], horaires: [] as unknown[] }));
vi.mock("@/db/calendrier", () => ({ chargerCalendrier: async () => ({ offres: offres.liste, dispo: { horaires: offres.horaires, dates: [] } }) }));
vi.mock("@/db/modeles", () => ({ listerModeles: async () => modeles.liste }));
vi.mock("../actions", () => ({ dicterPremiereOffre: vi.fn(), enregistrerPremiereOffre: vi.fn() }));
vi.mock("@/app/cave/[slug]/offres/dicter/dictaphone", async () => {
  const { useState } = await import("react");
  return { Dictaphone: function Dictaphone() {
    const [etat, setEtat] = useState("pret");
    return <button type="button" onClick={() => setEtat("L'IA écoute")}>{etat}</button>;
  } };
});

const cave = { id: "c", slug: "cave", adresse: "Fully", langues: ["fr"], offreModePrixDefaut: "par_personne", offrePersonnesMinDefaut: 2 } as CaveConnectee;

it("l'offre dictée remplace les champs déjà affichés, et le dictaphone redevient prêt", async () => {
  offres.liste = [];
  const { container, rerender } = render(await PasOffre({ cave, dictee: false }));
  fireEvent.click(screen.getByRole("button", { name: "pret" }));
  offres.liste = [offre("o1", "Balade dans les vignes", 3000)];
  rerender(await PasOffre({ cave, offreDemandee: "o1", dictee: true }));
  const poste = () => Object.fromEntries(new FormData(container.querySelector("form")!));
  expect(poste()).toMatchObject({ offreId: "o1", titre: "Balade dans les vignes", prix: "30", duree: "90", places: "10" });
  expect(screen.getByRole("button", { name: "pret" })).toBeVisible();
});

it("les heures dictées se lisent avant de publier", async () => {
  offres.liste = [{ ...offre("o1", "Balade dans les vignes", 3000), statut: "brouillon", modeDisponibilite: "reguliers" }];
  offres.horaires = [{ offreId: "o1", jour: 7, heure: "15:00" }, { offreId: "o1", jour: 6, heure: "10:00" }, { offreId: "autre", jour: 1, heure: "08:00" }];
  modeles.liste = [
    { position: 1, titre: "Cinq vins", prixCentimes: 2500, dureeMinutes: 60, places: 8, modeDisponibilite: "reguliers" },
    { position: 2, titre: "Carnotzet", prixCentimes: 4500, dureeMinutes: 120, places: 12, modeDisponibilite: "sur_demande" },
  ];
  render(await PasOffre({ cave, offreDemandee: "o1", dictee: true }));
  const heures = () => screen.queryByText("Heures proposées aux visiteurs : samedi 10:00, dimanche 15:00.");
  expect(heures()).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /Carnotzet/ }));
  expect(heures()).toBeNull(); // sur demande : ces heures ne serviront pas
  fireEvent.click(screen.getByRole("button", { name: /Cinq vins/ }));
  expect(heures()).toBeVisible();
});

it("une offre passée « sur demande » n'annonce pas ses anciennes heures", async () => {
  offres.liste = [{ ...offre("o1", "Balade dans les vignes", 3000), statut: "brouillon", modeDisponibilite: "sur_demande" }];
  offres.horaires = [{ offreId: "o1", jour: 6, heure: "10:00" }];
  render(await PasOffre({ cave, offreDemandee: "o1", dictee: false }));
  expect(screen.queryByText(/Heures proposées/)).toBeNull();
});

it("offre dictée gratuite : pas de prix demandé, et « Mettre un prix » le demande", async () => {
  offres.liste = [{ ...offre("o1", "Portes ouvertes", 0), prixCentimes: null, modePrix: "gratuit", statut: "brouillon", modeDisponibilite: "reguliers", infosPratiques: "Parking à l'église." }];
  offres.horaires = [];
  const { container } = render(await PasOffre({ cave, offreDemandee: "o1", dictee: true }));
  const mode = () => new FormData(container.querySelector("form")!).get("modePrix");
  expect(screen.getByText("Gratuit")).toBeVisible();
  expect(mode()).toBe("gratuit");
  expect(screen.getByText("À savoir avant de venir : Parking à l'église.")).toBeVisible();
  expect(screen.getByRole("link", { name: "Corriger sur la fiche" })).toHaveAttribute("href", "/cave/cave/offres/o1");
  fireEvent.click(screen.getByRole("button", { name: "Mettre un prix" }));
  expect(screen.getByLabelText("Prix par personne")).toBeVisible();
  expect(mode()).toBe("par_personne");
});

it("offre dictée au forfait : le champ dit « pour le groupe », et un modèle repasse « par personne »", async () => {
  offres.liste = [{ ...offre("o1", "Apéro", 20000), modePrix: "forfait_groupe", statut: "brouillon", modeDisponibilite: "reguliers" }];
  render(await PasOffre({ cave, offreDemandee: "o1", dictee: true }));
  expect(screen.getByLabelText("Prix pour le groupe")).toHaveValue("200");
  fireEvent.click(screen.getByRole("button", { name: /Cinq vins/ }));
  expect(screen.getByLabelText("Prix par personne")).toHaveValue("25");
});

it("réseau coupé puis connexion expirée : la saisie reste, et chaque essai porte la même clé", async () => {
  offres.liste = [];
  const envoyer = vi.mocked(enregistrerPremiereOffre);
  envoyer.mockReset();
  envoyer.mockRejectedValueOnce(new TypeError("Failed to fetch"));
  envoyer.mockRejectedValueOnce(Object.assign(new Error("fin"), { digest: SESSION_FINIE }));
  envoyer.mockResolvedValueOnce({ dejaLa: "/premiers-pas/cave/offre?offre=o9" });
  render(await PasOffre({ cave, dictee: false }));
  fireEvent.change(screen.getByLabelText("Titre"), { target: { value: "Ma balade" } });
  fireEvent.change(screen.getByLabelText("Prix par personne"), { target: { value: "35" } });
  const continuer = () => fireEvent.click(screen.getByRole("button", { name: "Continuer" }));
  continuer();
  expect(await screen.findByText(/Le réseau a coupé/)).toBeVisible();
  continuer();
  expect(await screen.findByRole("link", { name: "Se reconnecter" })).toBeVisible();
  continuer();
  expect(await screen.findByRole("link", { name: "Ouvrir l'offre" })).toHaveAttribute("href", "/premiers-pas/cave/offre?offre=o9");
  expect(screen.getByLabelText("Titre")).toHaveValue("Ma balade");
  expect(screen.getByLabelText("Prix par personne")).toHaveValue("35");
  const envois = envoyer.mock.calls.map(([, , fd]) => fd);
  expect(new Set(envois.map((fd) => fd.get("cle"))).size).toBe(1);
  expect(envois.map((fd) => fd.has("reessai"))).toEqual([false, true, true]);
});

it("le minimum du groupe suit les places choisies, et la cave sait que la fiche ne reprend pas ses changements", async () => {
  offres.liste = [{ ...offre("o1", "Apéro", 3000), personnesMin: 10, statut: "brouillon", modeDisponibilite: "reguliers" }];
  render(await PasOffre({ cave, offreDemandee: "o1", dictee: true }));
  expect(screen.getByText("Groupe : 10 personnes au minimum")).toBeVisible();
  expect(screen.queryByText(/ne suit pas sur la fiche/)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Moins de places" }));
  expect(screen.getByText("Groupe : 9 personnes au minimum")).toBeVisible();
  expect(screen.getByText(/ne suit pas sur la fiche/)).toBeVisible();
});
