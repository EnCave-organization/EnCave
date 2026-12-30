import QRCode from "qrcode";
import { TEXTES_ATTENTE } from "@/domaine/inscription/choix";
import { Download, ExternalLink, ShieldCheck } from "lucide-react";
import { AttenteEnvoi, Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { Toast } from "@/composants/toast";
import { adresseApp } from "@/db/notifications";
import { caveOu404 } from "../../donnees";
import { OngletsReglages } from "../onglets";
import { Copier } from "@/composants/copier";
import { Logo } from "./logo";
import { enregistrerCouleurCave } from "./actions";

export const metadata = { title: "Sur ton site · Réglages · EnCave" };

/** E5.1 — Le guide d'installation, en 4 étapes au plus par plateforme (critère d'acceptation : moins de 5). */
const PLATEFORMES = {
  wordpress: {
    nom: "WordPress",
    guide: [
      "Touche « Copier le code » ci-dessus.",
      "Dans WordPress, ouvre « Pages », choisis ta page et touche « Modifier ».",
      "À l’endroit voulu, touche +, cherche « HTML personnalisé » et choisis ce résultat.",
      "Touche « Modifier le HTML » si tu le vois, colle le code, puis « Mettre à jour ». Enfin, en haut de la page, touche « Enregistrer » ou « Publier ».",
    ],
  },
  wix: {
    nom: "Wix",
    guide: [
      "Touche « Copier l’adresse de la page » sous le QR.",
      "Dans Wix, ouvre ta page et ajoute un bouton « Réserver ».",
      "Touche le bouton, puis « Lien » et « Adresse web ». Colle l’adresse.",
      "Touche « Publier ». Le bouton ouvre ta page de réservation.",
    ],
  },
  html: {
    nom: "Un autre site",
    guide: [
      "Touche « Copier le code » ci-dessus.",
      "Écris à la personne qui s’occupe de ton site. Indique la page et l’endroit où tu veux recevoir les réservations.",
      "Colle ce que tu as copié dans ton message et demande-lui de l’ajouter à cet endroit.",
      "Une fois la page publiée, ouvre-la et essaie de choisir une date.",
    ],
  },
} as const;
type Plateforme = keyof typeof PLATEFORMES;

const FORMES = {
  bouton: { nom: "Un bouton « Réserver »", aide: "Le bouton ouvre la réservation dans une fenêtre, sans quitter ton site." },
  calendrier: { nom: "Le calendrier dans la page", aide: "La réservation s'affiche directement dans ta page, à l'endroit du code." },
} as const;
type Forme = keyof typeof FORMES;

const COULEURS_PROPOSEES = ["#8a1c2c", "#2f5d3a", "#1f3f6b", "#7a5a12", "#3d3d3d"];

/** E5.1, E5.2, E5.5, E5.6 — Réglages, Sur ton site (maquette : reglages/site). */
export default async function PageReglagesSite({ params, searchParams }: PageProps<"/cave/[slug]/reglages/site">) {
  const { slug } = await params;
  const q = await searchParams;
  const cave = await caveOu404(slug, "module");
  const forme: Forme = q.forme === "calendrier" ? "calendrier" : "bouton";
  const plateforme: Plateforme = q.plateforme === "wix" || q.plateforme === "html" ? q.plateforme : "wordpress";
  const app = adresseApp();
  const code = `<script src="${app}/module.js" data-cave="${cave.slug}"${forme === "calendrier" ? ' data-forme="calendrier"' : ""} async></script>`;
  const page = `${app}/r/${cave.slug}`;
  const qr = await QRCode.toString(page, { type: "svg", margin: 0, errorCorrectionLevel: "M" });
  const lien = (m: Record<string, string>) => `/cave/${slug}/reglages/site?${new URLSearchParams({ forme, plateforme, ...m })}`;

  return (
    <>
      <div className="head">
        <div>
          <h1 className="title-page">Sur ton site</h1>
          <p className="sum">Un bouton Réserver sur WordPress, Wix ou un autre site. Et une page de réservation, à partager sur Instagram ou en code QR au caveau.</p>
        </div>
      </div>
      <OngletsReglages slug={slug} courant="site" role={cave.acces.role} />
      {cave.validation !== "validee" && (
        <div className="banner banner--info" role="status">
          <span className="t">{TEXTES_ATTENTE.lien}</span>
        </div>
      )}
      {q.erreur === "couleur" && (
        <div className="banner banner--attention" role="alert">
          <span className="t">Choisis une couleur, par exemple #8a1c2c.</span>
        </div>
      )}
      <div className="detail reglages-module">
        <section className="stack">
          <section className="ec-card">
            <h2 className="ec-card-title">Le plus simple : mets ce lien ou ce QR, sans toucher à ton site</h2>
            <div className="hosted">
              <div className="qr" role="img" aria-label="Code QR de la page de réservation" dangerouslySetInnerHTML={{ __html: qr }} />
              <div className="form">
                <p className="muted">Pour une cave sans site, pour le lien Instagram, ou en code QR au caveau.</p>
                <div className="snippet">
                  <span className="adresse-page">{page}</span>
                  <Copier explicite texte={page} libelle="Copier l’adresse de la page" />
                </div>
                <p className="acts-ligne">
                  <a className="ec-btn" href={`/r/${cave.slug}`} target="_blank" rel="noopener">
                    <Icone icone={ExternalLink} />
                    Ouvrir la page
                  </a>
                  <a className="ec-btn" href={`/cave/${slug}/reglages/site/qr.png`} download>
                    <Icone icone={Download} />
                    Télécharger le code QR
                  </a>
                </p>
                <span className="ec-help">Une grande image, prête à imprimer pour le caveau.</span>
              </div>
            </div>
          </section>
          <section className="ec-card">
            <h2 className="ec-card-title">Dans une page de ton site</h2>
            <div className="form">
              <div className="ec-field">
                <span className="ec-label">Comment le montrer</span>
                <nav className="ec-seg choix-site" aria-label="Comment montrer la réservation">
                  {(Object.keys(FORMES) as Forme[]).map((f) => (
                    <Lien key={f} href={lien({ forme: f })} aria-current={f === forme ? "true" : undefined} replace scroll={false}>
                      {FORMES[f].nom}
                    </Lien>
                  ))}
                </nav>
                <span className="ec-help">{FORMES[forme].aide} Si tu changes ce choix, recopie la ligne dans ton site.</span>
              </div>
              <div className="ec-field">
                <span className="ec-label">Ligne à copier dans ton site, une seule fois</span>
                <div className="snippet">
                  <code>{code}</code>
                  <Copier explicite texte={code} libelle="Copier le code" />
                </div>
              </div>
              <div className="ec-field">
                <span className="ec-label">Mon site est fait avec</span>
                <nav className="ec-seg" aria-label="Plateforme du site">
                  {(Object.keys(PLATEFORMES) as Plateforme[]).map((p) => (
                    <Lien key={p} href={lien({ plateforme: p })} aria-current={p === plateforme ? "true" : undefined} replace scroll={false}>
                      {PLATEFORMES[p].nom}
                    </Lien>
                  ))}
                </nav>
                <ol className="guide">
                  {PLATEFORMES[plateforme].guide.map((g) => (
                    <li key={g}>{g}</li>
                  ))}
                </ol>
                {plateforme === "wordpress" && (
                  <span className="ec-help">
                    Rien ne s&apos;affiche ? Vérifie d&apos;abord que la page est enregistrée. Sinon, ton compte WordPress n&apos;a peut-être pas le droit d&apos;ajouter du code : mets plutôt un bouton vers l&apos;adresse de ta page de réservation, en haut de cet écran.
                  </span>
                )}
              </div>
            </div>
          </section>
        </section>
        <aside className="stack">
          <section className="ec-card">
            <h2 className="ec-card-title">Couleurs de la cave</h2>
            <div className="form">
              <form action={enregistrerCouleurCave.bind(null, slug)} className="ec-field">
                <span className="ec-label" id="couleur-titre">
                  Couleur principale
                </span>
                <div className="couleur-ligne">
                  <input type="color" name="couleur" defaultValue={cave.couleur} aria-labelledby="couleur-titre" list="couleurs-proposees" />
                  <datalist id="couleurs-proposees">
                    {COULEURS_PROPOSEES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                  <button type="submit" className="ec-btn ec-btn--primary">
                    Enregistrer
                  </button>
                  <AttenteEnvoi />
                </div>
                <span className="ec-help">Elle habille le bouton et la page de réservation. Le texte posé dessus passe en clair ou en foncé, pour rester lisible.</span>
              </form>
              <Logo slug={slug} url={cave.logoUrl} />
            </div>
          </section>
          <section className="ec-card">
            <h2 className="ec-card-title">Protections</h2>
            <div>
              <div className="line">
                <span className="t">
                  <b>Places vérifiées deux fois</b>
                  <span>À l&apos;affichage, puis au moment de valider. Aucune double réservation.</span>
                </span>
              </div>
              <div className="line">
                <span className="t">
                  <b>Contre les robots et les abus</b>
                  <span>
                    Vérification invisible, et pas plus de {cave.moduleMaxParVisiteur} réservations par{" "}
                    {cave.moduleFenetreMinutes === 60 ? "heure" : `${cave.moduleFenetreMinutes} minutes`} pour un même visiteur.
                  </span>
                </span>
                <Icone icone={ShieldCheck} />
              </div>
              <div className="line">
                <span className="t">
                  <b>Accord pour recevoir des nouvelles</b>
                  <span>Une case, jamais cochée d&apos;avance. L&apos;accord est daté et gardé dans la fiche du visiteur.</span>
                </span>
              </div>
            </div>
          </section>
        </aside>
      </div>
      {q.fait === "couleur" && <Toast texte="Couleur enregistrée." />}
    </>
  );
}
