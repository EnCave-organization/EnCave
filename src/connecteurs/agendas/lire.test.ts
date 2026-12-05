// @vitest-environment node
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { lireAdresse, modeLocal } from "./lire";

const ICS = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR\r\n";
const SECRET = "secret-tres-prive";

let serveur: Server;
let base: string;
const salle: Record<string, (req: IncomingMessage, res: ServerResponse) => void> = {
  "/ok.ics": (_q, r) => r.writeHead(200, { "Content-Type": "text/calendar" }).end(ICS),
  "/bom.ics": (_q, r) => r.writeHead(200).end("﻿" + ICS),
  "/html": (_q, r) => r.writeHead(200, { "Content-Type": "text/html" }).end("<html>Connexion</html>"),
  "/404": (_q, r) => r.writeHead(404).end("non"),
  "/410": (_q, r) => r.writeHead(410).end("non"),
  "/401": (_q, r) => r.writeHead(401).end("non"),
  "/403": (_q, r) => r.writeHead(403).end("non"),
  "/429": (_q, r) => r.writeHead(429).end("non"),
  "/500": (_q, r) => r.writeHead(500).end("non"),
  "/saut1": (_q, r) => r.writeHead(302, { Location: "/ok.ics" }).end(),
  "/saut-absolu": (_q, r) => r.writeHead(301, { Location: `${base}/ok.ics` }).end(),
  "/boucle1": (_q, r) => r.writeHead(302, { Location: "/boucle2" }).end(),
  "/boucle2": (_q, r) => r.writeHead(302, { Location: "/boucle3" }).end(),
  "/boucle3": (_q, r) => r.writeHead(302, { Location: "/boucle4" }).end(),
  "/boucle4": (_q, r) => r.writeHead(302, { Location: "/ok.ics" }).end(),
  "/trois": (_q, r) => r.writeHead(302, { Location: "/trois-b" }).end(),
  "/trois-b": (_q, r) => r.writeHead(302, { Location: "/trois-c" }).end(),
  "/trois-c": (_q, r) => r.writeHead(302, { Location: "/ok.ics" }).end(),
  "/vers-prive": (_q, r) => r.writeHead(302, { Location: "http://192.168.1.10/a.ics" }).end(),
  "/vers-metadata": (_q, r) => r.writeHead(302, { Location: "http://169.254.169.254/latest/meta-data" }).end(),
  "/vers-ftp": (_q, r) => r.writeHead(302, { Location: "ftp://exemple.ch/a.ics" }).end(),
  "/sans-lieu": (_q, r) => r.writeHead(302).end(),
  "/gros-annonce": (_q, r) => r.writeHead(200, { "Content-Length": String(3 * 1024 * 1024) }).end(Buffer.alloc(3 * 1024 * 1024, "a")),
  "/gros-flux": (_q, r) => {
    r.writeHead(200); // pas de Content-Length : envoyé par morceaux
    r.write(Buffer.alloc(1024 * 1024, "a"));
    r.write(Buffer.alloc(1024 * 1024, "a"));
    r.end(Buffer.alloc(1024 * 1024, "a"));
  },
  "/silence": () => {},
  "/goutte": (_q, r) => {
    r.writeHead(200);
    const t = setInterval(() => r.write("BEGIN:VCALENDAR\r\n"), 40);
    r.on("close", () => clearInterval(t));
  },
};

beforeAll(async () => {
  serveur = createServer((q, r) => (salle[q.url ?? ""] ?? ((_q, rr) => rr.writeHead(404).end()))(q, r));
  await new Promise<void>((ok) => serveur.listen(0, "127.0.0.1", ok));
  base = `http://127.0.0.1:${(serveur.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>((ok) => (serveur.closeAllConnections(), serveur.close(() => ok()))));

const lire = (chemin: string, delai = 3000) => lireAdresse(`${base}${chemin}`, delai, { local: true });

describe("lireAdresse — lecture", () => {
  it("lit un agenda", async () => {
    expect(await lire("/ok.ics")).toEqual({ ok: true, texte: ICS });
  });
  it("lit un agenda avec BOM", async () => {
    const r = await lire("/bom.ics");
    expect(r.ok).toBe(true);
  });
  it("une page HTML n'est pas un agenda", async () => {
    expect(await lire("/html")).toEqual({ ok: false, erreur: "pas_un_agenda" });
  });
  it.each([
    ["/404", "introuvable"],
    ["/410", "introuvable"],
    ["/401", "refusee"],
    ["/403", "refusee"],
    ["/429", "indisponible"],
    ["/500", "indisponible"],
  ])("%s donne %s", async (chemin, erreur) => {
    expect(await lire(chemin)).toEqual({ ok: false, erreur });
  });
  it("un serveur qui ne répond pas donne indisponible", async () => {
    const r = await lireAdresse("http://127.0.0.1:9/a.ics", 2000, { local: true });
    expect(r).toEqual({ ok: false, erreur: "indisponible" });
  });
});

describe("lireAdresse — redirections", () => {
  it("suit une redirection relative", async () => {
    expect((await lire("/saut1")).ok).toBe(true);
  });
  it("suit une redirection absolue", async () => {
    expect((await lire("/saut-absolu")).ok).toBe(true);
  });
  it("suit trois redirections", async () => {
    expect((await lire("/trois")).ok).toBe(true);
  });
  it("s'arrête à la quatrième", async () => {
    expect(await lire("/boucle1")).toEqual({ ok: false, erreur: "indisponible" });
  });
  it("refuse une redirection vers un réseau privé", async () => {
    expect(await lire("/vers-prive")).toEqual({ ok: false, erreur: "adresse" });
    expect(await lire("/vers-metadata")).toEqual({ ok: false, erreur: "adresse" });
  });
  it("refuse une redirection vers autre chose que https", async () => {
    expect(await lire("/vers-ftp")).toEqual({ ok: false, erreur: "adresse" });
  });
  it("une redirection sans destination est indisponible", async () => {
    expect(await lire("/sans-lieu")).toEqual({ ok: false, erreur: "indisponible" });
  });
});

describe("lireAdresse — taille et délai", () => {
  it("refuse un agenda dont la taille annoncée dépasse 2 Mo", async () => {
    expect(await lire("/gros-annonce")).toEqual({ ok: false, erreur: "trop_gros" });
  });
  it("coupe un flux qui dépasse 2 Mo sans l'avoir annoncé", async () => {
    expect(await lire("/gros-flux")).toEqual({ ok: false, erreur: "trop_gros" });
  });
  it("coupe un serveur silencieux au délai demandé", async () => {
    const t0 = Date.now();
    expect(await lire("/silence", 300)).toEqual({ ok: false, erreur: "trop_lent" });
    expect(Date.now() - t0).toBeLessThan(1500);
  });
  it("coupe un serveur qui goutte-à-goutte, délai total", async () => {
    const t0 = Date.now();
    expect(await lire("/goutte", 400)).toEqual({ ok: false, erreur: "trop_lent" });
    expect(Date.now() - t0).toBeLessThan(1500);
  });
});

describe("lireAdresse — protection contre l'accès au réseau interne", () => {
  const publique = [{ address: "93.184.216.34", family: 4 }];
  const adresses = (liste: { address: string; family: number }[]) => ({ resoudre: async () => liste });

  it("refuse un nom qui se résout vers la boucle locale (rebinding)", async () => {
    expect(await lireAdresse("https://agenda.exemple.ch/a.ics", 2000, adresses([{ address: "127.0.0.1", family: 4 }]))).toEqual({ ok: false, erreur: "adresse" });
  });
  it("refuse un nom qui se résout vers un réseau privé, en IPv4 comme en IPv6", async () => {
    for (const address of ["10.0.0.7", "192.168.0.1", "169.254.169.254", "100.64.0.1", "::1", "fd00::1", "::ffff:10.0.0.1"]) {
      expect(await lireAdresse("https://agenda.exemple.ch/a.ics", 2000, adresses([{ address, family: address.includes(":") ? 6 : 4 }]))).toEqual({ ok: false, erreur: "adresse" });
    }
  });
  it("refuse si une seule des adresses résolues est privée", async () => {
    expect(await lireAdresse("https://agenda.exemple.ch/a.ics", 2000, adresses([...publique, { address: "10.0.0.7", family: 4 }]))).toEqual({ ok: false, erreur: "adresse" });
  });
  it("un nom qui ne se résout pas est introuvable", async () => {
    const r = await lireAdresse("https://agenda.exemple.ch/a.ics", 2000, { resoudre: async () => Promise.reject(Object.assign(new Error("x"), { code: "ENOTFOUND" })) });
    expect(r).toEqual({ ok: false, erreur: "introuvable" });
  });
  it("se connecte à l'adresse qu'il a contrôlée, pas à une seconde résolution", async () => {
    // Ce nom n'existe pas dans le DNS (« introuvable » s'il était résolu une seconde fois) : la connexion va à l'adresse contrôlée,
    // ici la boucle locale du mode d'essai, où rien n'écoute sur le port 443 (« indisponible »).
    const r = await lireAdresse("https://agenda-introuvable.test/ok.ics", 3000, { local: true, resoudre: async () => [{ address: "127.0.0.1", family: 4 }] });
    expect(r).toEqual({ ok: false, erreur: "indisponible" });
  });
  it("refuse http et les ports hors du mode d'essai", async () => {
    expect(await lireAdresse(`${base}/ok.ics`, 2000)).toEqual({ ok: false, erreur: "adresse" });
    expect(await lireAdresse("http://calendar.google.com/a.ics", 2000)).toEqual({ ok: false, erreur: "adresse" });
    expect(await lireAdresse("https://calendar.google.com:8443/a.ics", 2000)).toEqual({ ok: false, erreur: "adresse" });
  });
});

describe("lireAdresse — l'adresse reste secrète", () => {
  it("aucune erreur ne contient l'adresse", async () => {
    const resultats = await Promise.all([
      lireAdresse(`${base}/404?cle=${SECRET}`, 2000, { local: true }),
      lireAdresse(`${base}/500?cle=${SECRET}`, 2000, { local: true }),
      lireAdresse(`${base}/html?cle=${SECRET}`, 2000, { local: true }),
      lireAdresse(`https://agenda.exemple.ch/${SECRET}.ics`, 2000, { resoudre: async () => [{ address: "10.0.0.1", family: 4 }] }),
      lireAdresse(`${base}/silence?cle=${SECRET}`, 200, { local: true }),
    ]);
    for (const r of resultats) {
      expect(r.ok).toBe(false);
      expect(JSON.stringify(r)).not.toContain(SECRET);
      expect(JSON.stringify(r)).not.toContain("127.0.0.1");
    }
  });
});

describe("modeLocal (E2E_AGENDAS_LOCAL)", () => {
  it("actif avec E2E_AGENDAS_LOCAL=1 hors Vercel", () => {
    expect(modeLocal({ E2E_AGENDAS_LOCAL: "1" })).toBe(true);
  });
  it("jamais sur Vercel, même avec la variable", () => {
    expect(modeLocal({ E2E_AGENDAS_LOCAL: "1", VERCEL: "1" })).toBe(false);
  });
  it("inactif sans la variable ou avec une autre valeur", () => {
    expect(modeLocal({})).toBe(false);
    expect(modeLocal({ E2E_AGENDAS_LOCAL: "0" })).toBe(false);
    expect(modeLocal({ E2E_AGENDAS_LOCAL: "true" })).toBe(false);
  });
});
