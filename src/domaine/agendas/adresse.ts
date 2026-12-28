/**
 * E2.6 — L'adresse secrète d'un agenda (iCal) : ce que la cave colle, ce qu'EnCave accepte de lire.
 * Pure, sans réseau : la lecture (`src/connecteurs/agendas/lire.ts`) revérifie chaque adresse résolue.
 */
import { ADRESSE_MAX, type SourceAgenda } from "./choix";

export type AdresseNormalisee = { ok: true; url: string } | { ok: false; erreur: "adresse" };

const REFUSEE: AdresseNormalisee = { ok: false, erreur: "adresse" };

/**
 * webcal:// devient https:// ; seul https:// sur le port 443, sans identifiant, vers un hôte public.
 * `local` (essais de bout en bout seulement, jamais en production) ajoute la boucle locale : http et n'importe quel port.
 */
export function normaliserAdresse(saisie: string, local = false): AdresseNormalisee {
  let texte = saisie.trim();
  if (!texte || texte.length > ADRESSE_MAX) return REFUSEE;
  if (/^webcals?:\/\//i.test(texte)) texte = texte.replace(/^webcals?:/i, "https:");
  let u: URL;
  try {
    u = new URL(texte);
  } catch {
    return REFUSEE;
  }
  if (u.username || u.password) return REFUSEE;
  if (local && estBoucleLocale(u.hostname) && (u.protocol === "https:" || u.protocol === "http:")) {
    u.hash = "";
    return { ok: true, url: u.href };
  }
  if (u.protocol !== "https:" || u.port) return REFUSEE;
  if (hotePrive(u.hostname)) return REFUSEE;
  u.hash = "";
  const url = u.href;
  return url.length > ADRESSE_MAX ? REFUSEE : { ok: true, url };
}

/** L'adresse publique d'un agenda Google : elle ne répond que si l'agenda est public. L'adresse secrète finit par « /private-…/basic.ics ». */
export function adressePubliqueGoogle(url: string): boolean {
  const u = new URL(url);
  return u.hostname === "calendar.google.com" && /^\/calendar\/ical\/[^/]+\/public\//.test(u.pathname);
}

/** La machine elle-même : 127.0.0.0/8, ::1, localhost. */
export function estBoucleLocale(hote: string): boolean {
  const h = hote.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (h === "localhost") return true;
  const ip = analyserIp(h);
  return !!ip && ((ip.v === 4 && ip.octets[0] === 127) || (ip.v === 6 && ip.groupes.slice(0, 7).every((x) => x === 0) && ip.groupes[7] === 1));
}

/** Un nom d'hôte (ou une adresse IP écrite dans l'adresse) qui vise la machine ou son réseau. */
export function hotePrive(hote: string): boolean {
  const h = hote.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (!h) return true;
  if (analyserIp(h)) return adressePrivee(h);
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")) return true;
  // Un nom sans point désigne une machine du réseau local.
  return !h.includes(".");
}

type Ip = { v: 4; octets: number[] } | { v: 6; groupes: number[] };

function analyserIp(texte: string): Ip | null {
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(texte);
  if (v4) {
    const octets = v4.slice(1).map(Number);
    return octets.every((o) => o <= 255) ? { v: 4, octets } : null;
  }
  if (!texte.includes(":")) return null;
  // Une IPv4 écrite à la fin d'une IPv6 (::ffff:10.0.0.1) vaut deux groupes.
  let t = texte;
  const fin = /(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/.exec(t);
  if (fin) {
    const ip4 = analyserIp(fin[1]);
    if (!ip4 || ip4.v !== 4) return null;
    const [a, b, c, d] = ip4.octets;
    t = t.slice(0, -fin[1].length) + `${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const doubles = t.split("::");
  if (doubles.length > 2) return null;
  const decouper = (s: string) => (s ? s.split(":") : []);
  const tete = decouper(doubles[0]);
  const queue = doubles.length === 2 ? decouper(doubles[1]) : [];
  const manque = 8 - tete.length - queue.length;
  if (doubles.length === 1 ? manque !== 0 : manque < 1) return null;
  const tous = [...tete, ...Array<string>(doubles.length === 2 ? manque : 0).fill("0"), ...queue];
  if (tous.length !== 8 || !tous.every((g) => /^[0-9a-f]{1,4}$/i.test(g))) return null;
  return { v: 6, groupes: tous.map((g) => parseInt(g, 16)) };
}

function ipv4Privee([a, b, c]: number[]): boolean {
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 192 && b === 0 && c === 0) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

/** Une adresse IP (v4 ou v6) qui n'est pas publique : boucle locale, réseaux privés, lien local, multicast, IPv4 encapsulée. */
export function adressePrivee(ip: string): boolean {
  const a = analyserIp(ip.toLowerCase().replace(/^\[|\]$/g, ""));
  if (!a) return true; // illisible : on refuse.
  if (a.v === 4) return ipv4Privee(a.octets);
  const g = a.groupes;
  const octetsDe = (x: number, y: number) => [x >> 8, x & 255, y >> 8, y & 255];
  if (g.every((x) => x === 0) || (g.slice(0, 7).every((x) => x === 0) && g[7] === 1)) return true;
  if ((g[0] & 0xfe00) === 0xfc00 || (g[0] & 0xffc0) === 0xfe80 || (g[0] & 0xffc0) === 0xfec0 || (g[0] & 0xff00) === 0xff00) return true;
  // IPv4 encapsulée : ::ffff:a.b.c.d, ::a.b.c.d, 64:ff9b::a.b.c.d, 2002:a.b.c.d::
  if (g.slice(0, 5).every((x) => x === 0) && (g[5] === 0xffff || g[5] === 0)) return ipv4Privee(octetsDe(g[6], g[7]));
  if (g[0] === 0x64 && g[1] === 0xff9b) return ipv4Privee(octetsDe(g[6], g[7]));
  if (g[0] === 0x2002) return ipv4Privee(octetsDe(g[1], g[2]));
  return false;
}

/** Google, Outlook ou autre, devinés par l'hôte de l'adresse. */
export function sourceDe(url: string): SourceAgenda {
  const h = hoteAffiche(url);
  if (h === "google.com" || h.endsWith(".google.com")) return "google";
  if (/(^|\.)(outlook\.(office365|office|live)\.com|office365\.com|live\.com)$/.test(h)) return "outlook";
  return "autre";
}

/** Seul l'hôte s'affiche : le reste de l'adresse est le secret. */
export function hoteAffiche(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return "";
  }
}
