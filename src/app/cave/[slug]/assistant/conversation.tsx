"use client";
/**
 * E6.7 et E6.8 — La conversation avec l'assistant (maquette : assistant). On écrit ou on parle comme à un collègue ;
 * une inscription ou un blocage s'affiche en carte, et ne se fait qu'au geste du vigneron.
 */
import { useEffect, useRef, useState, useTransition } from "react";
import { Check, Mic, Send, Sparkles, Square } from "lucide-react";
import { Icone } from "@/composants/icones";
import { Loader } from "@/composants/loader";
import { formatEnregistrement } from "@/composants/micro";
import { Lien } from "@/composants/attente";
import { REGLES_DICTEE } from "@/domaine/offres/dictee";
import { EXEMPLES_ASSISTANT } from "@/domaine/assistant/regles";
import { bloquer, choisirOffre, demander, dicter, inscrire } from "./actions";
import type { CarteInscrire, ReponseAssistant, Tour } from "./types";

function Reponse({ r }: { r: ReponseAssistant }) {
  if (r.type === "liste")
    return (
      <>
        {r.titre}
        {r.lignes.length ? (
          <ul className="chat-list">
            {r.lignes.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        ) : (
          <p>{r.vide}</p>
        )}
      </>
    );
  return <>{r.texte}</>;
}

/** Les gestes sous une carte d'inscription. Au-delà des places, « Inscrire quand même » demande une confirmation. */
function Actions({ carte, enCours, confirme, onEcarter, onConfirmer, onInscrire }: { carte: CarteInscrire; enCours: boolean; confirme: boolean; onEcarter: () => void; onConfirmer: (oui: boolean) => void; onInscrire: (forcer: boolean) => void }) {
  const n = carte.adultes + carte.enfants;
  if (carte.peutForcer && confirme)
    return (
      <>
        <p className="chat-alerte" role="alert">
          Tu dépasses la capacité : {n} personnes pour {carte.restantes} place{carte.restantes > 1 ? "s" : ""}. L&apos;inscription sera notée « saisie forcée » dans l&apos;historique.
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

export function Conversation({ slug, prenom, micro }: { slug: string; prenom: string; micro: boolean }) {
  const [tours, setTours] = useState<Tour[]>([{ de: "assistant", reponse: { type: "texte", texte: `Bonjour ${prenom}. Pose-moi une question ou dicte-moi une réservation. Je ne fais rien sans ton accord.` } }]);
  const [enCours, demarrer] = useTransition();
  const [ecoute, setEcoute] = useState(false);
  const [texte, setTexte] = useState("");
  // La carte dont le vigneron confirme le dépassement (« Inscrire quand même »).
  const [confirmeForcage, setConfirmeForcage] = useState<number | null>(null);
  const enregistreur = useRef<MediaRecorder | null>(null);
  const fin = useRef<HTMLDivElement>(null);
  const minuterie = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // Tout en bas de la page : le dernier message s'affiche au-dessus de l'îlot de saisie, pas dessous.
    const page = fin.current?.closest(".main");
    page?.scrollTo({ top: page.scrollHeight });
  }, [tours, enCours, ecoute]);
  useEffect(
    () => () => {
      if (minuterie.current) clearTimeout(minuterie.current);
      enregistreur.current?.stream.getTracks().forEach((p) => p.stop());
    },
    [],
  );

  const ajouter = (...t: Tour[]) => setTours((x) => [...x, ...t]);

  function poser(phrase: string) {
    const p = phrase.trim();
    if (!p || enCours || ecoute) return;
    setTexte("");
    ajouter({ de: "moi", texte: p });
    demarrer(async () => ajouter({ de: "assistant", reponse: await demander(slug, p) }));
  }

  async function parler() {
    if (ecoute) return enregistreur.current?.state === "recording" && enregistreur.current.stop();
    const type = formatEnregistrement();
    if (!type || !navigator.mediaDevices) return ajouter({ de: "assistant", reponse: { type: "erreur", texte: "Ce navigateur ne sait pas enregistrer. Écris ta question." } });
    let flux: MediaStream;
    try {
      flux = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return ajouter({ de: "assistant", reponse: { type: "erreur", texte: "Le micro n'est pas autorisé. Autorise-le dans les réglages du navigateur, puis réessaie." } });
    }
    const morceaux: Blob[] = [];
    const r = new MediaRecorder(flux, { mimeType: type, audioBitsPerSecond: REGLES_DICTEE.debitAudioBitsParSeconde });
    r.ondataavailable = (ev) => morceaux.push(ev.data);
    r.onstop = () => {
      flux.getTracks().forEach((p) => p.stop());
      if (minuterie.current) clearTimeout(minuterie.current);
      setEcoute(false);
      const fd = new FormData();
      fd.append("audio", new Blob(morceaux, { type: r.mimeType || type }), "assistant");
      demarrer(async () => {
        const { phrase, reponse } = await dicter(slug, fd);
        ajouter(...(phrase ? [{ de: "moi" as const, texte: phrase, voix: true }] : []), { de: "assistant", reponse });
      });
    };
    enregistreur.current = r;
    r.start();
    setEcoute(true);
    minuterie.current = setTimeout(() => r.state === "recording" && r.stop(), REGLES_DICTEE.dureeMaxSecondes * 1000);
  }

  function agir(i: number, faire: () => Promise<string>) {
    demarrer(async () => {
      const fait = await faire();
      setTours((x) => x.map((t, j) => (j === i && t.de === "assistant" ? { ...t, fait } : t)));
    });
  }
  const ecarter = (i: number) => setTours((x) => x.map((t, j) => (j === i && t.de === "assistant" ? { ...t, ecartee: true } : t)));

  // Arrivé par le micro du haut de l'écran : on écoute tout de suite.
  const dejaParti = useRef(false);
  useEffect(() => {
    if (micro && !dejaParti.current) {
      dejaParti.current = true;
      void parler();
    }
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
                <Reponse r={t.reponse} />
                {t.reponse.type === "choisir_offre" &&
                  (t.fait ? (
                    <p className="ib-check">
                      <Icone icone={Check} />
                      {t.fait}
                    </p>
                  ) : (
                    <div className="chat-acts">
                      {t.reponse.options.map((o) => (
                        <button
                          key={o.offreId}
                          type="button"
                          className="ec-btn ec-btn--sm ec-btn--primary"
                          disabled={enCours}
                          onClick={() => {
                            const rep = t.reponse as Extract<ReponseAssistant, { type: "choisir_offre" }>;
                            demarrer(async () => {
                              const suite = await choisirOffre(slug, rep.brouillon, o.offreId);
                              setTours((x) => x.map((u, j) => (j === i && u.de === "assistant" ? { ...u, fait: o.offre } : u)));
                              ajouter({ de: "assistant", reponse: suite });
                            });
                          }}
                        >
                          {o.offre}
                        </button>
                      ))}
                    </div>
                  ))}
                {t.reponse.type === "inscrire" && (
                  <div className="chat-card">
                    <dl className="ec-kv">
                      <dt>Offre</dt>
                      <dd>{t.reponse.carte.offre}</dd>
                      <dt>Quand</dt>
                      <dd>
                        {t.reponse.carte.jour}, {t.reponse.carte.heure}
                      </dd>
                      <dt>Personnes</dt>
                      <dd>{t.reponse.carte.adultes + t.reponse.carte.enfants}</dd>
                      <dt>Nom</dt>
                      <dd>{t.reponse.carte.nom}</dd>
                    </dl>
                    {t.fait ? (
                      <p className="ib-check">
                        <Icone icone={Check} />
                        {t.fait.startsWith("/") ? (
                          <>
                            Inscrite.{" "}
                            <Lien className="lnk" href={t.fait}>
                              Voir la réservation
                            </Lien>
                          </>
                        ) : (
                          t.fait
                        )}
                      </p>
                    ) : t.ecartee ? (
                      <p className="quiet">Écartée.</p>
                    ) : (
                      <Actions
                        carte={(t.reponse as Extract<ReponseAssistant, { type: "inscrire" }>).carte}
                        enCours={enCours}
                        confirme={confirmeForcage === i}
                        onEcarter={() => ecarter(i)}
                        onConfirmer={(oui) => setConfirmeForcage(oui ? i : null)}
                        onInscrire={(forcer) => {
                          const carte = (t.reponse as Extract<ReponseAssistant, { type: "inscrire" }>).carte;
                          setConfirmeForcage(null);
                          agir(i, async () => {
                            const r = await inscrire(slug, carte, forcer);
                            return r.id ? `/cave/${slug}/reservations/${r.id}` : `Pas inscrite : ${r.erreur}`;
                          });
                        }}
                      />
                    )}
                  </div>
                )}
                {t.reponse.type === "bloquer" &&
                  (t.fait ? (
                    <p className="ib-check">
                      <Icone icone={Check} />
                      {t.fait}
                    </p>
                  ) : t.ecartee ? (
                    <p className="quiet">Écarté.</p>
                  ) : (
                    <div className="chat-acts">
                      <button type="button" className="ec-btn ec-btn--sm" onClick={() => ecarter(i)} disabled={enCours}>
                        Non
                      </button>
                      {t.reponse.cartes.map((c) => (
                        <button
                          key={c.offreId}
                          type="button"
                          className="ec-btn ec-btn--sm ec-btn--primary"
                          disabled={enCours}
                          onClick={() =>
                            agir(i, async () => {
                              const r = await bloquer(slug, c);
                              return r.erreur ? `Pas bloqué : ${r.erreur}` : `${c.offre} bloquée ${c.jour.toLowerCase()} à ${c.heure}. Plus personne ne peut réserver ce créneau.`;
                            })
                          }
                        >
                          Bloquer {(t.reponse as Extract<ReponseAssistant, { type: "bloquer" }>).cartes.length > 1 ? c.offre : "le créneau"}
                          {c.inscrits > 0 ? ` (${c.inscrits} inscrits restent)` : ""}
                        </button>
                      ))}
                    </div>
                  ))}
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
        {enCours && <Loader taille="sm" texte="L'assistant cherche" />}
        <div ref={fin} />
      </div>
      <div className="chat-foot">
        <p className="chat-tips-titre" id="chat-exemples">
          Essaie par exemple
        </p>
        <div className="chips chat-tips" role="group" aria-labelledby="chat-exemples">
          {EXEMPLES_ASSISTANT.map((e) => (
            <button key={e} type="button" className="ec-chip" onClick={() => poser(e)} aria-disabled={enCours || ecoute || undefined}>
              {e}
            </button>
          ))}
        </div>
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
            <button type="button" className="ec-btn chat-parler" onClick={parler} aria-pressed={ecoute} disabled={enCours}>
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
