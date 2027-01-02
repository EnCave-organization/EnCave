"use client";
/**
 * Un formulaire de réglages envoyé sans recharger : une valeur refusée, ou un réglage enregistré ailleurs entre-temps,
 * laisse tout ce que la cave a écrit dans les champs, avec la phrase qui dit quoi faire.
 */
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { ARecharger } from "@/composants/a-recharger";
import { AttenteEnvoi } from "@/composants/attente";
import { BandeauCoupure, lireCoupure, peutEtreArrive, type Coupure } from "@/composants/coupure";
import { Toast } from "@/composants/toast";

/** `version` : enregistré, voici l'empreinte de ce qui est maintenant en base. */
export type ResultatReglage = { version: string } | { erreur: string } | { perimee: true };

type Props = {
  enregistrer: (fd: FormData) => Promise<ResultatReglage>;
  /** L'empreinte de ce que le formulaire montre (`domaine/caves/empreinte.ts`). */
  version: string;
  /** L'adresse de cet écran, sans ancre : une ancre empêcherait le navigateur de recharger. */
  adresse: string;
  fait: string;
  /** Le message du geste d'avant, remplacé par `fait` dès le premier enregistrement. */
  dejaFait?: string;
  /** Le refus du geste d'avant, retiré dès le premier envoi. */
  dejaRefuse?: string;
  className: string;
  children: React.ReactNode;
};

type Etat = { version: string; faits: number; essais: number; jusqua: number; erreur?: string; perimee?: boolean; coupure?: Coupure; apresCoupure?: boolean };

/** `jusqua` : combien de frappes cet envoi emporte. Envoyé par le navigateur avant que la page soit prête, le formulaire arrive seul. */
type Envoi = FormData | { fd: FormData; jusqua: number };

export function FormulaireReglage({ enregistrer, version, adresse, fait, dejaFait, dejaRefuse, className, children }: Props) {
  // La version de départ reste celle de l'ouverture : la page peut se rafraîchir (une photo ajoutée) sans toucher aux champs déjà tapés.
  const [etat, envoyer, enCours] = useActionState(
    async (avant: Etat, envoi: Envoi): Promise<Etat> => {
      const { fd, jusqua } = envoi instanceof FormData ? { fd: envoi, jusqua: 0 } : envoi;
      const essais = avant.essais + 1;
      let r: ResultatReglage;
      try {
        r = await enregistrer(fd);
      } catch (e) {
        return { version: avant.version, faits: avant.faits, essais, jusqua: avant.jusqua, coupure: lireCoupure(e), apresCoupure: peutEtreArrive(avant) };
      }
      if ("version" in r) return { version: r.version, faits: avant.faits + 1, essais, jusqua };
      return { ...r, version: avant.version, faits: avant.faits, essais, jusqua: avant.jusqua, apresCoupure: peutEtreArrive(avant) };
    },
    { version, faits: 0, essais: 0, jusqua: 0 },
  );
  /** Une frappe pendant l'envoi compte encore : `jusqua` dit jusqu'où le dernier envoi a enregistré. */
  const [frappes, setFrappes] = useState(0);
  const aEnregistrer = frappes > etat.jusqua;
  const bandeau = useRef<HTMLDivElement>(null);
  // Au téléphone, le formulaire est sous l'aperçu : après la redirection, le refus serait hors de l'écran.
  useEffect(() => {
    if (dejaRefuse) bandeau.current?.scrollIntoView?.({ block: "center" });
  }, [dejaRefuse]);
  const erreur = etat.essais > 0 ? etat.erreur : dejaRefuse;
  const toast = etat.faits > 0 ? fait : dejaFait;
  return (
    <form
      className={className}
      // Avant que la page soit prête, c'est cette action qui part : sans elle, la saisie finirait dans l'adresse.
      action={envoyer}
      // `onInput` et pas `onChange` : une traduction posée dans un champ par l'assistant compte aussi.
      onInput={() => setFrappes((n) => n + 1)}
      // Sans ça, React viderait la saisie après l'envoi, même refusé.
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => envoyer({ fd, jusqua: frappes }));
      }}
    >
      <input type="hidden" name="version" value={etat.version} />
      {children}
      {erreur && (
        <div className="banner banner--attention" role="alert" ref={bandeau}>
          <span className="t">{erreur}</span>
        </div>
      )}
      {etat.coupure && <BandeauCoupure coupure={etat.coupure} />}
      {etat.perimee && (
        <ARecharger key={etat.essais} adresse={adresse} bouton="Recharger la page" apresCoupure={etat.apresCoupure}>
          Cette page a été modifiée entre-temps, dans un autre onglet ou par quelqu&apos;un d&apos;autre. Note ce que tu viens de changer
          ici, puis recharge-la : tu repartiras de la dernière version.
        </ARecharger>
      )}
      {/* Un réglage changé en haut d'un long formulaire : le bouton suit à l'écran, il ne se cherche plus. */}
      <div className={aEnregistrer ? "savebar savebar--reglage" : "acts-ligne"}>
        {aEnregistrer && (
          <span className="t" role="status">
            Pas encore enregistré
          </span>
        )}
        <button type="submit" className="ec-btn ec-btn--primary" disabled={enCours}>
          Enregistrer
        </button>
        <AttenteEnvoi />
      </div>
      {toast && !erreur && !etat.perimee && !etat.coupure && <Toast key={etat.faits} texte={toast} />}
    </form>
  );
}
