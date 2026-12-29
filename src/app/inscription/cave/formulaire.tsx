"use client";
/**
 * Retrouver sa cave, puis l'ouvrir (D-099, maquette « Retrouver ma cave »). La recherche interroge le registre
 * (une page de résultats, « Voir plus » pour la suite) ; choisir une fiche remplit les champs, tous modifiables. La saisie à la main passe
 * par un lien discret. Les valeurs restent dans l'écran quand le serveur refuse : rien n'est à retaper.
 */
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { ArrowRight, Search } from "lucide-react";
import { AttenteEnvoi } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { phraseInscription } from "@/lib/offre-commerciale";
import { RECHERCHE_MIN, TEXTE_FICHE_PRISE } from "@/domaine/inscription/choix";
import { chercherCaveAction, ouvrirCaveAction, type EtatOuverture, type FicheProposee } from "./actions";

const DEBOUNCE_MS = 250;

function Champ({ id, libelle, optionnel, erreur, children }: { id: string; libelle: string; optionnel?: boolean; erreur?: string; children: React.ReactNode }) {
  return (
    <div className={`ec-field${erreur ? " is-error" : ""}`}>
      <label className="ec-label" htmlFor={id}>
        {libelle}
        {optionnel && <span className="muted"> (facultatif)</span>}
      </label>
      {children}
      {erreur && (
        <span className="ec-help" id={`${id}-erreur`} role="alert">
          {erreur}
        </span>
      )}
    </div>
  );
}

export function FormulaireOuvrir() {
  const [etat, envoyer] = useActionState<EtatOuverture, FormData>(ouvrirCaveAction, {});
  const [q, setQ] = useState("");
  const [fiches, setFiches] = useState<FicheProposee[] | null>(null);
  const [reste, setReste] = useState(false);
  const [, chercher] = useTransition();
  const [choisi, setChoisi] = useState(false);
  const [nom, setNom] = useState("");
  const [commune, setCommune] = useState("");
  const [site, setSite] = useState("");
  const [prenom, setPrenom] = useState("");
  const [nomFamille, setNomFamille] = useState("");
  const [conditions, setConditions] = useState(false);
  const [registreSlug, setRegistreSlug] = useState("");
  const champNom = useRef<HTMLInputElement>(null);
  const champPrenom = useRef<HTMLInputElement>(null);
  const aFocaliser = useRef<"nom" | "prenom" | null>(null);

  // Recherche différée : un envoi au serveur quand la frappe s'arrête, jamais avant deux caractères.
  useEffect(() => {
    if (q.trim().length < RECHERCHE_MIN) return;
    const minuteur = setTimeout(() => {
      chercher(async () => {
        const page = await chercherCaveAction(q);
        setFiches(page.fiches);
        setReste(page.reste);
      });
    }, DEBOUNCE_MS);
    return () => clearTimeout(minuteur);
  }, [q]);

  useEffect(() => {
    if (!choisi || !aFocaliser.current) return;
    (aFocaliser.current === "nom" ? champNom : champPrenom).current?.focus();
    aFocaliser.current = null;
  }, [choisi]);

  function voirPlus() {
    const deja = fiches?.length ?? 0;
    chercher(async () => {
      const page = await chercherCaveAction(q, deja);
      setFiches((avant) => [...(avant ?? []), ...page.fiches.filter((n) => !(avant ?? []).some((a) => a.slug === n.slug))]);
      setReste(page.reste);
    });
  }

  function choisir(f: FicheProposee) {
    if (f.dejaOuverte) return;
    setRegistreSlug(f.slug);
    setNom(f.nom);
    setCommune(f.commune);
    setSite(f.site ?? "");
    aFocaliser.current = "prenom";
    setChoisi(true);
  }

  function saisirALaMain() {
    setRegistreSlug("");
    setNom("");
    setCommune("");
    setSite("");
    aFocaliser.current = "nom";
    setChoisi(true);
  }

  const e = etat.erreurs ?? {};
  // Sous deux caractères, aucun résultat n'est montré, même si une réponse plus ancienne est encore là.
  const proposees = q.trim().length >= RECHERCHE_MIN ? fiches : null;
  return (
    <form action={envoyer} className="form">
      {!choisi && (
        <div className="ouvrir-recherche">
          <div className="ec-search">
            <Icone icone={Search} />
            <input
              className="ec-input"
              type="search"
              inputMode="search"
              autoComplete="off"
              placeholder="Nom ou commune"
              aria-label="Nom ou commune de ta cave"
              value={q}
              onChange={(ev) => setQ(ev.target.value)}
              autoFocus
            />
          </div>
          <ul className="ouvrir-resultats" aria-live="polite">
            {proposees?.map((f) => (
              <li key={f.slug}>
                <button type="button" className="ouvrir-resultat" disabled={f.dejaOuverte} onClick={() => choisir(f)}>
                  <b>{f.nom}</b>
                  <span>{f.dejaOuverte ? TEXTE_FICHE_PRISE : f.commune}</span>
                </button>
              </li>
            ))}
          </ul>
          {proposees && reste && (
            <button type="button" className="ec-btn ec-btn--block" onClick={voirPlus}>
              Voir plus de caves
            </button>
          )}
          {proposees && !proposees.length && <p className="ouvrir-vide">Aucune cave trouvée. Essaie un autre mot, ou saisis ta cave à la main.</p>}
          <button type="button" className="ec-btn--lien" onClick={saisirALaMain}>
            Ma cave n&apos;est pas dans la liste
          </button>
        </div>
      )}
      {choisi && (
        <div className="ouvrir-champs">
          {etat.refus && (
            <div className="banner banner--attention banniere-ouvrir" role="alert">
              <span className="t">{etat.refus}</span>
            </div>
          )}
          <input type="hidden" name="registreSlug" value={registreSlug} />
          <Champ id="c-nom" libelle="Nom de la cave" erreur={e.nom}>
            <input ref={champNom} className="ec-input" id="c-nom" name="nom" autoComplete="organization" value={nom} onChange={(ev) => setNom(ev.target.value)} aria-describedby={e.nom ? "c-nom-erreur" : undefined} aria-invalid={!!e.nom} />
          </Champ>
          <Champ id="c-commune" libelle="Commune" erreur={e.commune}>
            <input className="ec-input" id="c-commune" name="commune" autoComplete="address-level2" value={commune} onChange={(ev) => setCommune(ev.target.value)} aria-describedby={e.commune ? "c-commune-erreur" : undefined} aria-invalid={!!e.commune} />
          </Champ>
          <Champ id="c-site" libelle="Site web" optionnel erreur={e.site}>
            <input className="ec-input" id="c-site" name="site" inputMode="url" autoComplete="url" placeholder="www.ta-cave.ch" value={site} onChange={(ev) => setSite(ev.target.value)} aria-describedby={e.site ? "c-site-erreur" : undefined} aria-invalid={!!e.site} />
          </Champ>
          <div className="ouvrir-2col">
            <Champ id="c-prenom" libelle="Ton prénom" erreur={e.prenom}>
              <input ref={champPrenom} className="ec-input" id="c-prenom" name="prenom" autoComplete="given-name" value={prenom} onChange={(ev) => setPrenom(ev.target.value)} aria-describedby={e.prenom ? "c-prenom-erreur" : undefined} aria-invalid={!!e.prenom} />
            </Champ>
            <Champ id="c-nom-famille" libelle="Ton nom" erreur={e.nomFamille}>
              <input className="ec-input" id="c-nom-famille" name="nomFamille" autoComplete="family-name" value={nomFamille} onChange={(ev) => setNomFamille(ev.target.value)} aria-describedby={e.nomFamille ? "c-nom-famille-erreur" : undefined} aria-invalid={!!e.nomFamille} />
            </Champ>
          </div>
          <div className={`ec-field${e.conditions ? " is-error" : ""}`}>
            <label className="ouvrir-case">
              <input type="checkbox" name="conditions" value="oui" checked={conditions} onChange={(ev) => setConditions(ev.target.checked)} aria-describedby={e.conditions ? "c-conditions-erreur" : undefined} aria-invalid={!!e.conditions} />
              <span>
                J&apos;accepte les{" "}
                <a href="/conditions" target="_blank" rel="noopener">
                  conditions d&apos;utilisation
                </a>{" "}
                et la{" "}
                <a href="/confidentialite" target="_blank" rel="noopener">
                  politique de confidentialité
                </a>
                .
              </span>
            </label>
            {e.conditions && (
              <span className="ec-help" id="c-conditions-erreur" role="alert">
                {e.conditions}
              </span>
            )}
          </div>
          <div className="ouvrir-pied">
            <button type="submit" className="ec-btn ec-btn--primary ec-btn--block">
              Ouvrir ma cave
              <Icone icone={ArrowRight} />
            </button>
            <p className="quiet" style={{ margin: 0, textAlign: "center" }}>
              {phraseInscription()} Rien à payer maintenant.
            </p>
          </div>
          <AttenteEnvoi />
        </div>
      )}
    </form>
  );
}
