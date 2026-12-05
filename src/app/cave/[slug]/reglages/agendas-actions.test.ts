// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { avecCave, utiliserBase, type Base } from "@/db/client";
import { creerBaseDeTest } from "@/db/base-de-test";
import { agendasExternes, caves, journal } from "@/db/schema";
import { trouverCave, type Cave } from "@/db/offres";
import { jetonFlux, listerAgendas } from "@/db/agendas";
import { peutAcceder } from "@/domaine/connexion/regles";
import type { Role } from "@/domaine/connexion/choix";

let role: Role = "proprietaire";
let cave: Cave;
const partiesDemandees: string[] = [];

vi.mock("@/app/acces", () => ({
  exigerAccesAction: vi.fn(async (_slug: string, partie: Parameters<typeof peutAcceder>[1]) => {
    partiesDemandees.push(partie);
    if (!peutAcceder(role, partie)) throw new Error("Ton rôle ne permet pas cette action.");
    return cave;
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { regenererFluxAction, relierAgendaAction, retirerAgendaAction } from "./actions";

let b: Base;
let fermer: () => Promise<void>;
let serveur: Server;
let base: string;
const ICS = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR\r\n";

const redirection = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    return (e as Error).message;
  }
  return "aucune";
};
const formulaire = (nom: string, adresse: string) => {
  const fd = new FormData();
  fd.set("nom", nom);
  fd.set("adresse", adresse);
  return fd;
};

beforeAll(async () => {
  process.env.E2E_AGENDAS_LOCAL = "1";
  delete process.env.VERCEL;
  serveur = createServer((q, r) => (q.url?.startsWith("/ok") ? r.writeHead(200).end(ICS) : r.writeHead(404).end()));
  await new Promise<void>((ok) => serveur.listen(0, "127.0.0.1", ok));
  base = `http://127.0.0.1:${(serveur.address() as AddressInfo).port}`;
  ({ b, fermer } = await creerBaseDeTest());
  utiliserBase(b);
  const id = crypto.randomUUID();
  await avecCave(id, (tx) => tx.insert(caves).values({ id, slug: "actions-agendas", nom: "Actions", adresse: "Au caveau", langues: ["fr"], offreTypeDefaut: "degustation", offreModePrixDefaut: "par_personne", offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 1, offrePersonnesMaxDefaut: 12, offreConfirmationDefaut: "immediate", offreDelaiMinHeuresDefaut: 0, offreAnnulationHeuresDefaut: 24, ageMaxEnfant: 12, horizonJours: 60, demandeDelaiHeures: 48 }), b);
  cave = (await trouverCave("actions-agendas", b))!;
});
afterAll(async () => {
  delete process.env.E2E_AGENDAS_LOCAL;
  serveur.close();
  await fermer();
});
beforeEach(() => {
  role = "proprietaire";
  partiesDemandees.length = 0;
});

describe("E2.6 — les actions de Réglages", () => {
  it("relier : le propriétaire relie un agenda, la page revient avec « relie »", async () => {
    expect(await redirection(relierAgendaAction("actions-agendas", formulaire("Claire", `${base}/ok.ics?cle=secret`)))).toBe("REDIRECT:/cave/actions-agendas/reglages/agenda?fait=relie");
    expect(partiesDemandees).toContain("agendas");
    expect((await listerAgendas(cave.id, b)).map((a) => a.nom)).toEqual(["Claire"]);
  });
  it("le bureau relie aussi", async () => {
    role = "bureau";
    expect(await redirection(relierAgendaAction("actions-agendas", formulaire("Bureau", `${base}/ok2.ics`)))).toContain("fait=relie");
  });
  it("une adresse refusée revient avec la clé de l'erreur, sans l'adresse", async () => {
    const r = await redirection(relierAgendaAction("actions-agendas", formulaire("Mauvais", `${base}/introuvable?cle=secret-a-ne-pas-voir`)));
    expect(r).toBe("REDIRECT:/cave/actions-agendas/reglages/agenda?erreur=introuvable");
    expect(await redirection(relierAgendaAction("actions-agendas", formulaire("Mauvais", "ftp://x.ch/a")))).toContain("erreur=adresse");
    expect(await redirection(relierAgendaAction("actions-agendas", formulaire("", `${base}/ok3.ics`)))).toContain("erreur=nom");
  });
  it("l'accueil ne peut rien : l'action ne s'exécute pas", async () => {
    role = "accueil";
    const avant = (await listerAgendas(cave.id, b)).length;
    await expect(relierAgendaAction("actions-agendas", formulaire("Accueil", `${base}/ok4.ics`))).rejects.toThrow("Ton rôle ne permet pas cette action.");
    await expect(retirerAgendaAction("actions-agendas", crypto.randomUUID())).rejects.toThrow("Ton rôle");
    await expect(regenererFluxAction("actions-agendas")).rejects.toThrow("Ton rôle");
    expect((await listerAgendas(cave.id, b)).length).toBe(avant);
  });
  it("retirer : l'agenda part, la page revient avec « retire » ; un inconnu revient en erreur", async () => {
    const [a] = await listerAgendas(cave.id, b);
    expect(await redirection(retirerAgendaAction("actions-agendas", a.id))).toContain("fait=retire");
    expect(await redirection(retirerAgendaAction("actions-agendas", a.id))).toContain("erreur=introuvable");
    expect((await avecCave(cave.id, (tx) => tx.select().from(agendasExternes), b)).find((x) => x.id === a.id)).toBeUndefined();
  });
  it("régénérer : le jeton du flux change, le journal ne le garde pas", async () => {
    const avant = await jetonFlux(cave.id, b);
    expect(await redirection(regenererFluxAction("actions-agendas"))).toContain("fait=flux");
    const apres = await jetonFlux(cave.id, b);
    expect(apres).not.toBe(avant);
    const lignes = await avecCave(cave.id, (tx) => tx.select().from(journal), b);
    expect(JSON.stringify(lignes)).not.toContain(apres);
  });
});
