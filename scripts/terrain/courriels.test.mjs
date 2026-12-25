// @vitest-environment node
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { envoyerEmail } from "@/connecteurs/brevo/client";
import { fetchDuTerrain } from "./courriels.mjs";

const terrain = () => {
  const dossier = mkdtempSync(join(tmpdir(), "courriels-"));
  const original = vi.fn(async () => new Response("vrai"));
  return { dossier, original, appel: fetchDuTerrain(dossier, original) };
};
const lire = (dossier) => readdirSync(dossier).sort().map((f) => JSON.parse(readFileSync(join(dossier, f), "utf8")));
const email = (sujet) => ({
  de: { nom: "Cave des Essais", email: "terrain@example.com" },
  a: { nom: "Katrin Müller", email: "katrin/../x@example.com" },
  repondreA: { nom: "Cave", email: "cave@example.org" },
  sujet,
  html: "<p>Grüezi</p>",
  texte: "Grüezi\nBis morgen",
  pieces: [{ nom: "visite.ics", contenu: "BEGIN" }],
});

it("un e-mail envoyé par le vrai connecteur devient un fichier, sans appel réseau", async () => {
  const { dossier, original, appel } = terrain();
  expect((await envoyerEmail(email("Bestätigung"), { cle: "factice", appel })).id).toMatch(/^<terrain-/);
  expect(lire(dossier)).toEqual([
    { date: expect.any(String), de: "Cave des Essais <terrain@example.com>", destinataire: "katrin/../x@example.com", repondreA: "cave@example.org", sujet: "Bestätigung", texte: "Grüezi\nBis morgen", pieces: ["visite.ics"] },
  ]);
  expect(original).not.toHaveBeenCalled();
});

it("deux e-mails au même moment font deux fichiers, dans l'ordre", async () => {
  const { dossier, appel } = terrain();
  await envoyerEmail(email("un"), { cle: "k", appel });
  await envoyerEmail(email("deux"), { cle: "k", appel });
  expect(lire(dossier).map((c) => c.sujet)).toEqual(["un", "deux"]);
});

it("Brevo répond 201, comme en vrai", async () => {
  const { appel } = terrain();
  const r = await appel("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    body: JSON.stringify({ sender: { name: "E", email: "e@example.com" }, to: [{ email: "a@example.com" }], subject: "s", textContent: "t" }),
  });
  expect(r.status).toBe(201);
});

it.each([
  "https://openrouter.ai/api/v1/chat/completions",
  "https://api.brevo.com/v3/contacts",
  "https://graph.facebook.com/v23.0/1/messages",
  "http://localhost.exemple.ch/",
])("%s est refusé", async (url) => {
  const { dossier, original, appel } = terrain();
  await expect(appel(url)).rejects.toThrow(/refusé/);
  await expect(appel(new Request(url))).rejects.toThrow(/refusé/);
  expect(original).not.toHaveBeenCalled();
  expect(readdirSync(dossier)).toEqual([]);
});

it.each(["http://localhost:3100/connexion", "http://127.0.0.1:3100/", "http://[::1]:3100/"])("%s passe", async (url) => {
  const { original, appel } = terrain();
  expect(await (await appel(new URL(url), { method: "POST" })).text()).toBe("vrai");
  expect(original).toHaveBeenCalledWith(new URL(url), { method: "POST" });
});
