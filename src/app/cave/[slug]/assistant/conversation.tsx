"use client";
/**
 * E6.7 et E6.8 — La conversation avec l'assistant (maquette : assistant). On écrit ou on parle comme à un collègue ;
 * il se souvient de la conversation ; une inscription ou un blocage s'affiche en fiche, et ne se fait qu'au geste de la cave.
 */
import { Fragment, useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { unstable_rethrow, useSearchParams } from "next/navigation";
import { Check, Mic, Send, Sparkles, Square } from "lucide-react";
import { Icone } from "@/composants/icones";
import { Loader } from "@/composants/loader";
import { formatEnregistrement } from "@/composants/micro";
import { Lien } from "@/composants/attente";
import { REGLES_DICTEE } from "@/domaine/offres/dictee";
import { LIBELLES_LANGUE, type Langue } from "@/domaine/offres/choix";
import { enBlocs, exemplesPour } from "@/domaine/assistant/affichage";
import { peutAcceder, type Role } from "@/domaine/connexion/choix";
import { bloquer, demander, dicter, inscrire } from "./actions";
import { abonner, conversationDe, garder } from "./memoire";
import { enHistorique, remplacerFiches, type Carte, type CarteBloquer, type CarteInscrire, type EtatCarte, type ReponseAssistant, type Tour } from "./types";

function Texte({ texte }: { texte: string }) {
  return (
    <div className="chat-texte">
      {enBlocs(texte).map((b, i) =>
        b.type === "texte" ? (
          <p key={i}>{b.texte}</p>
        ) : (
          <ul key={i} className="chat-list">
            {b.lignes.map((l, j) => (
              <li key={j}>{l}</li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}

/** Les gestes sous une carte d'inscription. Au-delà des places, « Inscrire quand même » demande une confirmation. */
function Actions({ carte, enCours, confirme, onEcarter, onConfirmer, onInscrire }: { carte: CarteInscrire; enCours: boolean; confirme: boolean; onEcarter: () => void; onConfirmer: (oui: boolean) => void; onInscrire: (forcer: boolean) => void }) {
  const n = carte.adultes + carte.enfants;
  if (carte.peutForcer && confirme)
    return (
      <>
        <p className="chat-alerte" role="alert">
          Tu dépasses la capacité : {n} personnes pour {carte.restantes} place{carte.restantes > 1 ? "s" : ""}. L&apos;inscription sera notée « inscrite quand même » dans l&apos;historique.
        </p>
        <div className="chat-acts">
          <button type="button" className="ec-btn ec-btn--sm" onClick={() => onConfirmer(false)} disabled={enCours}>
            Non, revenir
          </button>
          <button type="button" className="ec-btn ec-btn--sm ec-btn--primary" onClick={() => onInscrire(true)} disabled={enCours}>
            Oui, inscrire quand même
          </button>
        </div>
      </>
    );
  return (
    <div className="chat-acts">
      <button type="button" className="ec-btn ec-btn--sm" onClick={onEcarter} disabled={enCours}>
        Écarter
      </button>
      {carte.peutForcer ? (
        <button type="button" className="ec-btn ec-btn--sm ec-btn--primary" onClick={() => onConfirmer(true)} disabled={enCours}>
          Inscrire quand même ({n} sur {carte.restantes} place{carte.restantes > 1 ? "s" : ""})
        </button>
      ) : (
        <button type="button" className="ec-btn ec-btn--sm ec-btn--primary" onClick={() => onInscrire(false)} disabled={enCours}>
          Inscrire la réservation
        </button>
      )}
    </div>
  );
}

/** Une fiche préparée : rien n'est écrit tant que la cave n'a pas touché le bouton. */
function Fiche({ carte, etat, enCours, onEcarter, onInscrire, onBloquer }: { carte: Carte; etat: EtatCarte | undefined; enCours: boolean; onEcarter: () => void; onInscrire: (c: CarteInscrire, forcer: boolean) => void; onBloquer: (c: CarteBloquer) => void }) {
  const [confirme, setConfirme] = useState(false);
  const lignes: [string, string][] =
    carte.type === "inscrire"
      ? [
          ["Offre", carte.offre],
          ["Quand", `${carte.jour}, ${carte.heure}`],
          ["Personnes", carte.enfants ? `${carte.adultes + carte.enfants}, dont ${carte.enfants} enfant${carte.enfants > 1 ? "s" : ""}` : String(carte.adultes)],
          ["Nom", carte.nom],
          ...(carte.contact ? [["Contact", carte.contact] as [string, string]] : []),
          ["Langue", LIBELLES_LANGUE[carte.langue as Langue] ?? carte.langue],
          ...(carte.remarques ? [["Remarques", carte.remarques] as [string, string]] : []),
        ]
      : [
          ["Bloquer", carte.offre],
          ["Quand", `${carte.jour}, ${carte.heure}`],
          ...(carte.inscrits ? [["Inscrits", `${carte.inscrits}, ils restent`] as [string, string]] : []),
        ];
  return (
    <div className="chat-card">
      <dl className="ec-kv">
        {lignes.map(([k, v]) => (
          <Fragment key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </Fragment>
        ))}
      </dl>
      {etat?.etat === "faite" ? (
        <p className="ib-check">
          <Icone icone={Check} />
          {etat.texte}{" "}
          {etat.href && (
            <Lien className="lnk" href={etat.href}>
              Voir la réservation
            </Lien>
          )}
        </p>
      ) : etat?.etat === "refusee" || etat?.etat === "inconnue" ? (
        <p className="chat-alerte" role="alert">
          {etat.texte}
        </p>
      ) : etat?.etat === "en_cours" ? (
        <p className="quiet chat-etat">J&apos;enregistre…</p>
      ) : etat ? (
        <p className="quiet chat-etat">{etat.etat === "remplacee" ? "Remplacée par la fiche plus bas." : "Écartée."}</p>
      ) : carte.type === "inscrire" ? (
        <Actions carte={carte} enCours={enCours} confirme={confirme} onEcarter={onEcarter} onConfirmer={setConfirme} onInscrire={(forcer) => onInscrire(carte, forcer)} />
      ) : (
        <div className="chat-acts">
          <button type="button" className="ec-btn ec-btn--sm" onClick={onEcarter} disabled={enCours}>
            Écarter
          </button>
          <button type="button" className="ec-btn ec-btn--sm ec-btn--primary" onClick={() => onBloquer(carte)} disabled={enCours}>
            Bloquer le créneau
          </button>
        </div>
      )}
    </div>
  );
}

const COUPURE: ReponseAssistant = { texte: "La connexion a coupé. Ta question n'est pas perdue : renvoie-la. Si ça recommence, recharge la page.", cartes: [], liens: [], erreur: true };
const accueil = (prenom: string, role: Role): Tour[] => [
  { de: "assistant", texte: `Bonjour ${prenom}. ${peutAcceder(role, "gerer_reservations") ? "Demande-moi ce que tu veux sur tes réservations, tes places ou tes visiteurs, ou dicte-moi une réservation. Je n'inscris rien sans ton accord." : "Demande-moi ce que tu veux sur les réservations, les places ou les offres."}`, cartes: [], liens: [], etats: {} },
];

export function Conversation({ slug, membre, nom, role }: { slug: string; membre: string; nom: string; role: Role }) {
  const prenom = nom.split(" ")[0];
  const [depart] = useState(() => accueil(prenom, role));
  const lire = () => conversationDe(membre) ?? depart;
  const tours = useSyncExternalStore(abonner, lire, () => depart);
  const changer = (f: (x: Tour[]) => Tour[]) => garder(membre, f(lire()));
  const [, relancer] = useTransition();
  // Lu dans la conversation elle-même : vrai aussi quand on revient d'un autre écran avant la réponse.
  const enCours = tours.at(-1)?.de === "moi" || tours.some((t) => t.de === "assistant" && Object.values(t.etats).some((e) => e.etat === "en_cours"));
  const [ecoute, setEcoute] = useState(false);
  const [texte, setTexte] = useState("");
  const enregistreur = useRef<MediaRecorder | null>(null);
  const ouverture = useRef(false);
  const fin = useRef<HTMLDivElement>(null);
  const minuterie = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // Tout en bas de la page : le dernier message s'affiche au-dessus de l'îlot de saisie, pas dessous.
    const page = fin.current?.closest(".main");
    page?.scrollTo({ top: page.scrollHeight });
  }, [tours, enCours, ecoute]);
  // Quitter l'écran coupe le micro et jette l'enregistrement, même si le navigateur n'a pas encore donné l'accès.
  const parti = useRef(false);
  useEffect(() => {
    parti.current = false;
    return () => {
      parti.current = true;
      if (minuterie.current) clearTimeout(minuterie.current);
      if (enregistreur.current?.state !== "recording") return;
      enregistreur.current.onstop = null;
      enregistreur.current.stream.getTracks().forEach((p) => p.stop());
      setEcoute(false); // Next garde l'écran quitté avec son état : au retour, il doit être prêt.
    };
  }, []);

  const repondu = (r: ReponseAssistant): Tour => ({ de: "assistant", ...r, etats: {} });
  const ajouter = (...t: Tour[]) => changer((x) => [...remplacerFiches(x.filter((y) => !("provisoire" in y)), t.flatMap((y) => (y.de === "assistant" ? y.cartes : []))), ...t]);

  /** Hors transition : une transition en attente retiendrait aussi le changement d'écran, le temps que l'IA réponde. */
  async function attendre(faire: () => Promise<void>, coupure: () => void) {
    try {
      await faire();
    } catch (e) {
      coupure();
      relancer(() => unstable_rethrow(e)); // Session finie : on va à la connexion, sans laisser la question en suspens.
    }
  }

  function poser(phrase: string) {
    const p = phrase.trim();
    if (!p || enCours || ecoute) return;
    setTexte("");
    const historique = enHistorique(tours);
    ajouter({ de: "moi", texte: p });
    void attendre(
      async () => ajouter(repondu(await demander(slug, historique, p))),
      () => {
        setTexte(p);
        ajouter(repondu(COUPURE));
      },
    );
  }

  async function parler() {
    if (ecoute) return enregistreur.current?.state === "recording" && enregistreur.current.stop();
    if (enCours || ouverture.current) return;
    const type = formatEnregistrement();
    if (!type || !navigator.mediaDevices) return ajouter(repondu({ ...COUPURE, texte: "Ce navigateur ne sait pas enregistrer. Écris ta question." }));
    let flux: MediaStream;
    ouverture.current = true; // Un double appui n'ouvre pas deux micros.
    try {
      flux = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return ajouter(repondu({ ...COUPURE, texte: "Le micro n'est pas autorisé. Autorise-le dans les réglages du navigateur, puis réessaie." }));
    } finally {
      ouverture.current = false;
    }
    if (parti.current) return flux.getTracks().forEach((p) => p.stop());
    const morceaux: Blob[] = [];
    const r = new MediaRecorder(flux, { mimeType: type, audioBitsPerSecond: REGLES_DICTEE.debitAudioBitsParSeconde });
    r.ondataavailable = (ev) => morceaux.push(ev.data);
    r.onstop = () => {
      flux.getTracks().forEach((p) => p.stop());
      if (minuterie.current) clearTimeout(minuterie.current);
      setEcoute(false);
      const fd = new FormData();
      fd.append("audio", new Blob(morceaux, { type: r.mimeType || type }), "assistant");
      fd.append("historique", JSON.stringify(enHistorique(lire())));
      // Visible tout de suite, même en revenant d'un autre écran ; la réponse le remplace par la phrase entendue.
      ajouter({ de: "moi", texte: "Message vocal…", voix: true, provisoire: true });
      void attendre(
        async () => {
          const { phrase, reponse } = await dicter(slug, fd);
          ajouter(...(phrase ? [{ de: "moi" as const, texte: phrase, voix: true }] : []), repondu(reponse));
        },
        () => ajouter(repondu({ ...COUPURE, texte: "La connexion a coupé pendant l'envoi du message. Redis-le, ou écris-le." })),
      );
    };
    enregistreur.current = r;
    r.start();
    setEcoute(true);
    minuterie.current = setTimeout(() => r.state === "recording" && r.stop(), REGLES_DICTEE.dureeMaxSecondes * 1000);
  }

  /** Note ce que la cave a fait de la fiche `j` du tour `i` ; l'assistant le saura à la question suivante. */
  const noter = (i: number, j: number, etat: EtatCarte) => changer((x) => x.map((t, k) => (k === i && t.de === "assistant" ? { ...t, etats: { ...t.etats, [j]: etat } } : t)));
  function agir(i: number, j: number, faire: () => Promise<EtatCarte>) {
    noter(i, j, { etat: "en_cours" });
    void attendre(
      async () => noter(i, j, await faire()),
      // On ne sait pas si l'écriture a eu lieu : on envoie vérifier plutôt que de laisser recommencer.
      () => noter(i, j, { etat: "inconnue", texte: "La connexion a coupé. Regarde dans l'agenda si c'est fait avant de recommencer." }),
    );
  }

  // Arrivé par « Dicter », en haut de l'écran : on écoute tout de suite. L'adresse oublie ensuite `micro`,
  // sinon un simple retour du navigateur rouvrirait le micro.
  const micro = useSearchParams().get("micro") === "1";
  useEffect(() => {
    if (!micro) return;
    window.history.replaceState(null, "", window.location.pathname);
    if (!ecoute) void parler(); // Déjà à l'écoute : « Dicter » ne doit pas envoyer une phrase à moitié dite.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [micro]);

  return (
    <div className="chat">
      <div className="chat-log" aria-live="polite">
        {tours.map((t, i) =>
          t.de === "moi" ? (
            <div key={i} className="chat-me">
              {t.voix && <Icone icone={Mic} />}
              {t.texte}
            </div>
          ) : (
            <div key={i} className="chat-ai">
              <span className="chat-av" aria-hidden="true">
                <Icone icone={Sparkles} />
              </span>
              <div className="chat-b">
                <Texte texte={t.texte} />
                {t.cartes.map((carte, j) => (
                  <Fiche
                    key={j}
                    carte={carte}
                    etat={t.etats[j]}
                    enCours={enCours}
                    onEcarter={() => noter(i, j, { etat: "ecartee" })}
                    onInscrire={(c, forcer) =>
                      agir(i, j, async () => {
                        const r = await inscrire(slug, c, forcer);
                        return r.id ? { etat: "faite", texte: r.nomFiche ? `Inscrite au nom de ${r.nomFiche} : ce contact est déjà le sien.` : "Inscrite.", href: `/cave/${slug}/reservations/${r.id}` } : { etat: "refusee", texte: `Pas inscrite : ${r.erreur}` };
                      })
                    }
                    onBloquer={(c) =>
                      agir(i, j, async () => {
                        const r = await bloquer(slug, c);
                        return r.erreur ? { etat: "refusee", texte: `Pas bloqué : ${r.erreur}` } : { etat: "faite", texte: "Bloqué. Plus personne ne peut réserver ce créneau." };
                      })
                    }
                  />
                ))}
                {t.liens.length > 0 && (
                  <div className="chat-liens">
                    {t.liens.map((l) => (
                      <Lien key={l.href} className="ec-btn ec-btn--sm" href={l.href}>
                        {l.libelle}
                      </Lien>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ),
        )}
        {ecoute && (
          <div className="chat-me chat-me--ecoute" role="status">
            <span className="wave" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
            Je t&apos;écoute. Touche « J&apos;ai fini » quand c&apos;est dit.
          </div>
        )}
        {enCours && <Loader taille="sm" texte="Je regarde" />}
        <div ref={fin} />
      </div>
      <div className="chat-foot">
        {tours.length === 1 ? (
          <>
            <p className="chat-tips-titre" id="chat-exemples">
              Essaie par exemple
            </p>
            <div className="chips chat-tips" role="group" aria-labelledby="chat-exemples">
              {exemplesPour(role).map((e) => (
                <button key={e} type="button" className="ec-chip" onClick={() => poser(e)} aria-disabled={enCours || ecoute || undefined}>
                  {e}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="chat-tips">
            <button type="button" className="ec-chip" onClick={() => garder(membre, null)} disabled={enCours || ecoute}>
              Nouvelle conversation
            </button>
          </div>
        )}
        <form
          className="chat-compose"
          data-ecoute={ecoute || undefined}
          onSubmit={(ev) => {
            ev.preventDefault();
            poser(texte);
          }}
        >
          <input
            className="chat-champ"
            name="t"
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
            autoComplete="off"
            enterKeyHint="send"
            placeholder={ecoute ? "Je t'écoute…" : "Écris ta question, ou touche Parler"}
            aria-label="Message à l'assistant"
            disabled={ecoute}
          />
          <div className="chat-barre">
            <button type="button" className="ec-btn chat-parler" onClick={parler} aria-pressed={ecoute} disabled={enCours && !ecoute}>
              {ecoute ? "J'ai fini" : "Parler"}
              <Icone icone={ecoute ? Square : Mic} />
            </button>
            <span className="chat-astuce" aria-hidden="true">
              Entrée pour envoyer
            </span>
            <button type="submit" className="ec-btn ec-btn--primary chat-envoyer" disabled={enCours || ecoute || !texte.trim()}>
              Envoyer
              <Icone icone={Send} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
