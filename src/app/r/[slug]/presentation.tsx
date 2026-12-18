/**
 * D-116 — La cave, sous ses offres, sur sa page hébergée (`/r/<slug>`, pas dans le cadre du site de la cave) :
 * photos, histoire, cépages, comment venir, langues de l'accueil, autres pages. Ce que la cave a écrit, rien d'autre.
 */
import type { Cave } from "@/db/offres";
import type { Langue } from "@/domaine/offres/choix";
import { accesEnLangue, histoireEn, languesEnLangue, MOTS_PAGE_CAVE, nomDuLien, pagesDeLaCave, presentationVide } from "@/domaine/page-cave/regles";

export function PresentationCave({ cave, langue, enFrancais }: { cave: Cave; langue: Langue; enFrancais: string }) {
  if (presentationVide(cave)) return null;
  const M = MOTS_PAGE_CAVE[langue];
  const histoire = histoireEn(cave.histoire, langue);
  const acces = accesEnLangue(cave, langue);
  const langues = languesEnLangue(cave.langues, langue);
  const pages = pagesDeLaCave(cave);
  return (
    <section className="hp-cave" aria-labelledby="hp-cave-titre">
      <h2 id="hp-cave-titre" className="hp-cave-titre">
        {M.laCave}
      </h2>
      {cave.photos.length > 0 && (
        <ul className="hp-photos">
          {cave.photos.map((url, i) => (
            <li key={url}>
              {/* Photos déjà réduites à l'envoi (1600 px) ; taille fixe à l'affichage, chargées au défilement (D-057). */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={M.photo(i + 1, cave.nom)} width={320} height={240} loading={i === 0 ? "eager" : "lazy"} decoding="async" />
            </li>
          ))}
        </ul>
      )}
      {histoire && (
        <div className="hp-histoire" lang={histoire.enFrancais ? "fr" : undefined}>
          {histoire.enFrancais && <span className="mod-tag">{enFrancais}</span>}
          {histoire.texte.split(/\n{2,}/).map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>
      )}
      {cave.cepages.length > 0 && (
        <div className="hp-bloc">
          <h3>{M.cepages}</h3>
          <ul className="hp-cepages">
            {cave.cepages.map((c) => (
              <li key={c} lang="fr">
                {c}
              </li>
            ))}
          </ul>
        </div>
      )}
      {(acces.length > 0 || langues) && (
        <div className="hp-bloc">
          <h3>{M.venir}</h3>
          <ul className="hp-acces">
            {cave.adresse && <li>{cave.adresse}</li>}
            {acces.map((a) => (
              <li key={a}>{a}</li>
            ))}
            {langues && <li>{langues}</li>}
          </ul>
        </div>
      )}
      {pages.length > 0 && (
        <div className="hp-bloc">
          <h3>{M.suivre}</h3>
          <ul className="hp-liens">
            {pages.map((u) => (
              <li key={u}>
                <a href={u} target="_blank" rel="noopener">
                  {nomDuLien(u)}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
