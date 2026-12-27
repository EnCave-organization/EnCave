"use client";
/**
 * Un formulaire de réglages envoyé sans recharger : une valeur refusée, ou un réglage enregistré ailleurs entre-temps,
 * laisse tout ce que la cave a écrit dans les champs, avec la phrase qui dit quoi faire.
 */
import { startTransition, useActionState, useEffect, useRef } from "react";
import { ARecharger } from "@/composants/a-recharger";
import { AttenteEnvoi } from "@/composants/attente";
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

type Etat = { version: string; faits: number; essais: number; erreur?: string; perimee?: boolean };

export function FormulaireReglage({ enregistrer, version, adresse, fait, dejaFait, dejaRefuse, className, children }: Props) {
  // La version de départ reste celle de l'ouverture : la page peut se rafraîchir (une photo ajoutée) sans toucher aux champs déjà tapés.
  const [etat, envoyer, enCours] = useActionState(
    async (avant: Etat, fd: FormData): Promise<Etat> => {
      const r = await enregistrer(fd);
      const essais = avant.essais + 1;
      if ("version" in r) return { version: r.version, faits: avant.faits + 1, essais };
      return { ...r, version: avant.version, faits: avant.faits, essais };
    },
    { version, faits: 0, essais: 0 },
  );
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
      action={envoyer}
      // Sans ça, React viderait la saisie après l'envoi, même refusé.
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => envoyer(fd));
      }}
    >
      <input type="hidden" name="version" value={etat.version} />
      {children}
      {erreur && (
        <div className="banner banner--attention" role="alert" ref={bandeau}>
          <span className="t">{erreur}</span>
        </div>
      )}
      {etat.perimee && (
        <ARecharger key={etat.essais} adresse={adresse} bouton="Recharger la page">
          Cette page a été modifiée entre-temps, dans un autre onglet ou par quelqu&apos;un d&apos;autre. Note ce que tu viens de changer
          ici, puis recharge-la : tu repartiras de la dernière version.
        </ARecharger>
      )}
      <p className="acts-ligne">
        <button type="submit" className="ec-btn ec-btn--primary" disabled={enCours}>
          Enregistrer
        </button>
        <AttenteEnvoi />
      </p>
      {toast && !erreur && !etat.perimee && <Toast key={etat.faits} texte={toast} />}
    </form>
  );
}
