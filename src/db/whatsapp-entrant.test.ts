import { expect, it, vi } from "vitest";
import { configWhatsApp } from "@/domaine/whatsapp/regles";
import { recevoirDemande } from "./demandes";
import { traiterMessages } from "./whatsapp-entrant";

vi.mock("./whatsapp", () => ({
  caveDuNumero: async () => ({ id: "c", validation: "validee", assistantActif: false }),
  dejaRecu: async () => false,
  lireJetonWhatsApp: async () => "jeton",
}));
vi.mock("./demandes", () => ({ recevoirDemande: vi.fn(async () => ({ ignoree: false, envoiAuto: false })) }));

it("assistant coupé : le vocal reste à écouter dans WhatsApp sans téléchargement ni transcription", async () => {
  const telecharger = vi.fn(async () => ({ audio: new Blob(["vocal"]), format: "ogg" }));
  const transcrire = vi.fn(async () => "Bonjour");
  const vocal = { numeroId: "n", id: "m", de: "+41790000000", nom: "Anna", texte: "", audio: "media", recuLe: new Date() };
  expect(await traiterMessages([vocal], [], { config: configWhatsApp({}), telecharger, transcrire, analyseur: vi.fn() })).toEqual({ recues: 1 });
  expect(transcrire).not.toHaveBeenCalled();
  expect(telecharger).not.toHaveBeenCalled();
  expect(recevoirDemande).toHaveBeenCalledWith(expect.objectContaining({ assistantActif: false }),
    expect.objectContaining({ idExterne: "m", texte: expect.stringMatching(/écoute.*WhatsApp/i) }), expect.objectContaining({ source: "recue" }));
});
