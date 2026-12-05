/**
 * E2.6 — Lire l'adresse iCal d'un agenda (Google, Outlook). Côté serveur seulement.
 * L'adresse est un secret et un point d'entrée vers l'extérieur : on la lit sous protection (SSRF).
 *  - https seulement, port 443, sans identifiant ;
 *  - le nom est résolu ici, chaque adresse est contrôlée, et la connexion se fait à l'adresse contrôlée ;
 *  - trois redirections au plus, chacune revérifiée ;
 *  - 2 Mo au plus, un délai total donné par l'appelant ;
 *  - jamais l'adresse dans une erreur, un journal ou une trace : seulement une clé (`ErreurAgenda`).
 */
import dns from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import { adressePrivee, estBoucleLocale, normaliserAdresse } from "@/domaine/agendas/adresse";
import { REDIRECTIONS_MAX, TAILLE_MAX_OCTETS, type ErreurAgenda } from "@/domaine/agendas/choix";

export type ResultatReseau = { ok: true; texte: string } | { ok: false; erreur: ErreurAgenda };
type Adresse = { address: string; family: number };
export type OptionsLecture = {
  /** Essais de bout en bout : la boucle locale est permise (http, port libre). Par défaut `modeLocal()`. */
  local?: boolean;
  /** Pour les tests : remplace la résolution DNS. */
  resoudre?: (hote: string) => Promise<Adresse[]>;
};

/** `E2E_AGENDAS_LOCAL=1` permet aux essais de lire un serveur local. Jamais sur Vercel. */
export function modeLocal(env: Record<string, string | undefined> = process.env): boolean {
  return env.E2E_AGENDAS_LOCAL === "1" && !env.VERCEL;
}

const echec = (erreur: ErreurAgenda): { ok: false; erreur: ErreurAgenda } => ({ ok: false, erreur });

type Reponse = { type: "corps"; texte: string } | { type: "redirection"; vers: string | null } | { type: "erreur"; erreur: ErreurAgenda };

/** Une seule demande, à l'adresse déjà contrôlée. `fin` : l'heure limite de toute la lecture. */
function demander(url: string, ip: Adresse, fin: number): Promise<Reponse> {
  return new Promise((resolve) => {
    let fini = false;
    const terminer = (r: Reponse, req?: http.ClientRequest) => {
      if (fini) return;
      fini = true;
      clearTimeout(minuteur);
      req?.destroy();
      resolve(r);
    };
    const u = new URL(url);
    const lib = u.protocol === "https:" ? https : http;
    const req = lib.request(
      {
        hostname: u.hostname.replace(/^\[|\]$/g, ""),
        port: u.port || undefined,
        path: `${u.pathname}${u.search}`,
        method: "GET",
        headers: { "User-Agent": "EnCave-agenda/1.0", Accept: "text/calendar, text/plain;q=0.5, */*;q=0.1", "Accept-Encoding": "identity" },
        // La connexion va à l'adresse qu'on vient de contrôler : une seconde résolution ne peut pas la changer.
        lookup: (_hote, options, rappel) => {
          if ((options as { all?: boolean }).all) (rappel as unknown as (e: null, a: Adresse[]) => void)(null, [ip]);
          else rappel(null, ip.address, ip.family);
        },
      },
      (res) => {
        const statut = res.statusCode ?? 0;
        if (statut >= 300 && statut < 400) {
          const lieu = res.headers.location;
          return terminer({ type: "redirection", vers: typeof lieu === "string" && lieu ? lieu : null }, req);
        }
        if (statut !== 200) {
          const erreur: ErreurAgenda = statut === 404 || statut === 410 ? "introuvable" : statut === 401 || statut === 403 ? "refusee" : "indisponible";
          return terminer({ type: "erreur", erreur }, req);
        }
        const annonce = Number(res.headers["content-length"]);
        if (Number.isFinite(annonce) && annonce > TAILLE_MAX_OCTETS) return terminer({ type: "erreur", erreur: "trop_gros" }, req);
        const morceaux: Buffer[] = [];
        let total = 0;
        res.on("data", (m: Buffer) => {
          total += m.length;
          if (total > TAILLE_MAX_OCTETS) return terminer({ type: "erreur", erreur: "trop_gros" }, req);
          morceaux.push(m);
        });
        res.on("end", () => terminer({ type: "corps", texte: new TextDecoder("utf-8").decode(Buffer.concat(morceaux)) }));
        res.on("error", () => terminer({ type: "erreur", erreur: "indisponible" }, req));
        res.on("aborted", () => terminer({ type: "erreur", erreur: "indisponible" }, req));
      },
    );
    const minuteur = setTimeout(() => terminer({ type: "erreur", erreur: "trop_lent" }, req), Math.max(1, fin - Date.now()));
    req.on("error", (e: NodeJS.ErrnoException) => terminer({ type: "erreur", erreur: e.code === "ENOTFOUND" ? "introuvable" : "indisponible" }));
    req.end();
  });
}

/** Lit l'agenda à cette adresse, en au plus `delaiMs`. Rend le texte, ou la clé de ce qui a échoué. */
export async function lireAdresse(adresse: string, delaiMs: number, options: OptionsLecture = {}): Promise<ResultatReseau> {
  const local = options.local ?? modeLocal();
  const resoudre = options.resoudre ?? ((hote: string) => dns.lookup(hote, { all: true, verbatim: true }));
  const fin = Date.now() + delaiMs;
  let courante = adresse;

  for (let saut = 0; saut <= REDIRECTIONS_MAX; saut++) {
    const n = normaliserAdresse(courante, local);
    if (!n.ok) return echec("adresse");
    const hote = new URL(n.url).hostname.replace(/^\[|\]$/g, "");

    let adresses: Adresse[];
    try {
      adresses = await Promise.race([
        resoudre(hote),
        new Promise<never>((_, rejet) => setTimeout(() => rejet(Object.assign(new Error("délai"), { code: "DELAI" })), Math.max(1, fin - Date.now()))),
      ]);
    } catch (e) {
      const code = (e as { code?: string }).code;
      return echec(code === "DELAI" ? "trop_lent" : code === "ENOTFOUND" || code === "ENODATA" ? "introuvable" : "indisponible");
    }
    if (!adresses.length) return echec("introuvable");
    // Toutes les adresses doivent être publiques : un nom qui en mélange une privée est refusé.
    if (adresses.some((a) => adressePrivee(a.address) && !(local && estBoucleLocale(a.address)))) return echec("adresse");

    const r = await demander(n.url, adresses[0], fin);
    if (r.type === "erreur") return echec(r.erreur);
    if (r.type === "redirection") {
      if (!r.vers) return echec("indisponible");
      try {
        courante = new URL(r.vers, n.url).href;
      } catch {
        return echec("adresse");
      }
      continue;
    }
    return /^\s*BEGIN:VCALENDAR/i.test(r.texte.replace(/^﻿/, "")) ? { ok: true, texte: r.texte } : echec("pas_un_agenda");
  }
  return echec("indisponible");
}
