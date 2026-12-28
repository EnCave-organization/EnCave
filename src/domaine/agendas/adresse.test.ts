import { describe, expect, it } from "vitest";
import { adressePrivee, adressePubliqueGoogle, hoteAffiche, normaliserAdresse, sourceDe } from "./adresse";

describe("normaliserAdresse", () => {
  it("webcal devient https", () => {
    expect(normaliserAdresse("webcal://calendar.google.com/ical/x/basic.ics")).toEqual({ ok: true, url: "https://calendar.google.com/ical/x/basic.ics" });
  });
  it("garde une adresse https telle quelle, sans les espaces autour", () => {
    expect(normaliserAdresse("  https://outlook.office365.com/owa/calendar/a/b/calendar.ics \n")).toEqual({ ok: true, url: "https://outlook.office365.com/owa/calendar/a/b/calendar.ics" });
  });
  it.each([
    ["http non chiffré", "http://calendar.google.com/a.ics"],
    ["ftp", "ftp://exemple.ch/a.ics"],
    ["file", "file:///etc/passwd"],
    ["javascript", "javascript:alert(1)"],
    ["identifiants dans l'adresse", "https://moi:secret@exemple.ch/a.ics"],
    ["identifiant seul", "https://moi@exemple.ch/a.ics"],
    ["port inhabituel", "https://exemple.ch:8443/a.ics"],
    ["port 80", "https://exemple.ch:80/a.ics"],
    ["vide", ""],
    ["pas une adresse", "mon agenda"],
    ["trop longue", `https://exemple.ch/${"a".repeat(2100)}`],
    ["boucle locale", "https://127.0.0.1/a.ics"],
    ["localhost", "https://localhost/a.ics"],
    ["sous-domaine local", "https://imprimante.local/a.ics"],
    ["sous-domaine interne", "https://wiki.internal/a.ics"],
    ["réseau privé 10", "https://10.0.0.5/a.ics"],
    ["réseau privé 192.168", "https://192.168.1.10/a.ics"],
    ["réseau privé 172.16", "https://172.16.0.1/a.ics"],
    ["lien local 169.254", "https://169.254.169.254/latest/meta-data"],
    ["IPv6 boucle", "https://[::1]/a.ics"],
    ["IPv6 encapsulant une IPv4 privée", "https://[::ffff:10.0.0.1]/a.ics"],
    ["IP décimale", "https://2130706433/a.ics"],
    ["IP hexadécimale", "https://0x7f000001/a.ics"],
    ["IP en octets hexadécimaux", "https://0x7f.0.0.1/a.ics"],
    ["IP raccourcie", "https://127.1/a.ics"],
    ["nom sans point", "https://intranet/a.ics"],
    ["port vide mais identifiant caché", "https://exemple.ch@127.0.0.1/a.ics"],
  ])("refuse : %s", (_nom, saisie) => {
    expect(normaliserAdresse(saisie)).toEqual({ ok: false, erreur: "adresse" });
  });
  it("accepte le port 443 écrit", () => {
    expect(normaliserAdresse("https://exemple.ch:443/a.ics")).toEqual({ ok: true, url: "https://exemple.ch/a.ics" });
  });
});

describe("adressePrivee", () => {
  it.each(["0.0.0.0", "127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.0.1", "169.254.1.1", "100.64.0.1", "100.127.255.255", "::", "::1", "fc00::1", "fd12::1", "fe80::1", "::ffff:127.0.0.1", "::ffff:7f00:1", "224.0.0.1"])("%s est privée", (ip) => {
    expect(adressePrivee(ip)).toBe(true);
  });
  it.each(["8.8.8.8", "172.32.0.1", "100.128.0.1", "142.250.74.14", "2a00:1450:4001:81b::200e", "::ffff:8.8.8.8"])("%s est publique", (ip) => {
    expect(adressePrivee(ip)).toBe(false);
  });
});

describe("sourceDe et hoteAffiche", () => {
  it("devine la source par l'hôte", () => {
    expect(sourceDe("https://calendar.google.com/calendar/ical/x/private-abc/basic.ics")).toBe("google");
    expect(sourceDe("https://outlook.office365.com/owa/calendar/x/y/calendar.ics")).toBe("outlook");
    expect(sourceDe("https://outlook.live.com/owa/calendar/x/y/calendar.ics")).toBe("outlook");
    expect(sourceDe("https://exemple.ch/a.ics")).toBe("autre");
  });
  it("n'affiche que l'hôte, jamais le secret", () => {
    const h = hoteAffiche("https://calendar.google.com/calendar/ical/x/private-abc/basic.ics?k=1");
    expect(h).toBe("calendar.google.com");
  });
});

describe("normaliserAdresse en mode local (essais seulement)", () => {
  it("accepte http, un port et la boucle locale pour un serveur d'essai", () => {
    expect(normaliserAdresse("http://127.0.0.1:4545/a.ics", true)).toEqual({ ok: true, url: "http://127.0.0.1:4545/a.ics" });
    expect(normaliserAdresse("http://localhost:4545/a.ics", true)).toEqual({ ok: true, url: "http://localhost:4545/a.ics" });
  });
  it("refuse toujours les réseaux privés et les identifiants", () => {
    expect(normaliserAdresse("http://192.168.1.1:80/a.ics", true)).toEqual({ ok: false, erreur: "adresse" });
    expect(normaliserAdresse("http://moi:x@127.0.0.1:4545/a.ics", true)).toEqual({ ok: false, erreur: "adresse" });
    expect(normaliserAdresse("ftp://127.0.0.1/a.ics", true)).toEqual({ ok: false, erreur: "adresse" });
  });
  it("hors mode local, la boucle locale reste refusée", () => {
    expect(normaliserAdresse("http://127.0.0.1:4545/a.ics")).toEqual({ ok: false, erreur: "adresse" });
  });
});

it.each([
  ["https://calendar.google.com/calendar/ical/claire%40example.com/public/basic.ics", true],
  ["https://calendar.google.com/calendar/ical/claire%40example.com/private-0a1b2c/basic.ics", false],
  ["https://exemple.ch/calendar/ical/claire/public/basic.ics", false],
])("reconnaît l'adresse publique d'un agenda Google : %s", (url, attendu) => {
  expect(adressePubliqueGoogle(url)).toBe(attendu);
});
