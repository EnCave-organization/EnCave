/**
 * 8.5 — Le courriel de réponse à une demande (E6) : le message écrit par la cave, mis en page comme les autres
 * courriels EnCave. Tout vient de la cave en base (nom, adresse, téléphone, courriel, site, signature) ; seuls
 * les mots autour (« Téléphone », « Nous contacter »…) sont dits dans la langue du visiteur.
 */
import type { Langue } from "@/domaine/offres/choix";
import { numeroComposable } from "@/domaine/reservations/regles";
import { COULEURS_COURRIEL as C, echapperHtml, type MessageRendu } from "./regles";

type Coordonnees = { nom: string; adresse: string; telephone: string | null; email: string | null; siteWeb: string | null; signature: string };

const MOTS: Record<Langue, { adresse: string; telephone: string; email: string; site: string; repondre: string }> = {
  fr: { adresse: "Adresse", telephone: "Téléphone", email: "E-mail", site: "Site", repondre: "Vous pouvez répondre directement à ce message." },
  de: { adresse: "Adresse", telephone: "Telefon", email: "E-Mail", site: "Website", repondre: "Sie können direkt auf diese Nachricht antworten." },
  en: { adresse: "Address", telephone: "Phone", email: "Email", site: "Website", repondre: "You can reply directly to this message." },
};

export function rendreCourrielReponse(d: { langue: Langue; cave: Coordonnees; sujet: string; texte: string }): MessageRendu {
  const M = MOTS[d.langue];
  const h = echapperHtml;
  const paragraphes = d.texte.trim().split(/\n{2,}/);
  // La réponse composée porte déjà la signature de la cave : on ne la répète pas.
  const signature = d.cave.signature.trim() && !d.texte.includes(d.cave.signature.trim()) ? d.cave.signature.trim() : "";
  const coordonnees = (
    [
      [M.adresse, d.cave.adresse],
      [M.telephone, d.cave.telephone],
      [M.email, d.cave.email],
      [M.site, d.cave.siteWeb?.replace(/^https?:\/\//, "").replace(/\/$/, "")],
    ] as [string, string | null | undefined][]
  ).filter((c): c is [string, string] => !!c[1]?.trim());

  const texte = [d.texte.trim(), ...(signature ? ["", signature] : []), "", "--", d.cave.nom, ...coordonnees.map(([k, v]) => `${k} : ${v}`)].join("\n");

  const lien = (k: string, v: string) =>
    k === M.email ? `<a href="mailto:${h(v)}" style="color:${C.brand};text-decoration:none">${h(v)}</a>` : k === M.telephone && numeroComposable(v) ? `<a href="tel:${numeroComposable(v)}" style="color:${C.brand};text-decoration:none">${h(v)}</a>` : k === M.site && d.cave.siteWeb ? `<a href="${h(d.cave.siteWeb)}" style="color:${C.brand};text-decoration:none">${h(v)}</a>` : h(v);

  const html = `<!doctype html><html lang="${d.langue}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${h(d.sujet)}</title></head>
<body style="margin:0;padding:24px 12px;background:${C.side};font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:${C.ink}">
<div style="max-width:560px;margin:0 auto;background:${C.surface};border-radius:12px;overflow:hidden">
<div style="padding:20px 24px;background:${C.brand};color:${C.onBrand};font-size:18px;font-weight:600">${h(d.cave.nom)}</div>
<div style="padding:24px;line-height:1.6;font-size:16px">
${paragraphes.map((p) => `<p style="margin:0 0 16px">${p.split("\n").map(h).join("<br>")}</p>`).join("\n")}
${signature ? `<p style="margin:24px 0 0;font-weight:600">${h(signature)}</p>` : ""}
<p style="margin:${signature ? "2px" : "24px"} 0 0;color:${C.ink2}">${h(d.cave.nom)}</p>
</div>
<div style="padding:16px 24px;background:${C.muted};border-top:1px solid ${C.line};font-size:14px;line-height:1.6;color:${C.ink2}">
${coordonnees.map(([k, v]) => `<div><span>${h(k)} : </span>${lien(k, v)}</div>`).join("\n")}
<div style="margin-top:8px;font-size:13px">${h(M.repondre)}</div>
</div>
</div></body></html>`;

  return { sujet: d.sujet, texte, html };
}
