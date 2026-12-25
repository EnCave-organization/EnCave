"use client";
/**
 * E6.1 — « Relier mon WhatsApp » (D-113) : l'inscription intégrée de Meta s'ouvre dans une fenêtre ; la cave
 * choisit son application WhatsApp Business et scanne un code avec son téléphone. Elle garde son application.
 * Le kit de Meta n'est chargé qu'au toucher du bouton (D-057 : rien de lourd au chargement de la page).
 */
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { relierWhatsAppAction } from "./actions";

type FB = {
  init: (o: object) => void;
  login: (cb: (r: { authResponse?: { code?: string } | null }) => void, o: object) => void;
};
declare global {
  interface Window {
    FB?: FB;
    fbAsyncInit?: () => void;
  }
}

function chargerKit(appId: string, version: string): Promise<FB> {
  if (window.FB) return Promise.resolve(window.FB);
  return new Promise((ok, ko) => {
    window.fbAsyncInit = () => {
      window.FB!.init({ appId, autoLogAppEvents: false, xfbml: false, version });
      ok(window.FB!);
    };
    const s = document.createElement("script");
    s.src = "https://connect.facebook.net/fr_FR/sdk.js";
    s.async = true;
    s.crossOrigin = "anonymous";
    s.onerror = () => ko(new Error("Le kit de Meta ne s'est pas chargé."));
    document.body.appendChild(s);
  });
}

export function RelierWhatsApp({ slug, appId, configId, version }: { slug: string; appId: string; configId: string; version: string }) {
  const router = useRouter();
  const [etat, setEtat] = useState<"pret" | "ouvert" | "envoi">("pret");
  const [erreur, setErreur] = useState<string | null>(null);
  const session = useRef<{ compte?: string; numeroId?: string }>({});

  async function ouvrir() {
    setErreur(null);
    let fb: FB;
    try {
      fb = await chargerKit(appId, version);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "Le kit de Meta ne s'est pas chargé.");
      return;
    }
    // Meta dit dans un message de la fenêtre quel compte et quel numéro la cave a choisis.
    const ecouter = (ev: MessageEvent) => {
      if (!/^https:\/\/([a-z]+\.)?facebook\.com$/.test(ev.origin)) return;
      try {
        const m = typeof ev.data === "string" ? JSON.parse(ev.data) : ev.data;
        if (m?.type !== "WA_EMBEDDED_SIGNUP") return;
        if (m.data?.waba_id) session.current = { compte: m.data.waba_id, numeroId: m.data.phone_number_id };
        if (m.event === "CANCEL") setErreur("Inscription interrompue. Tu peux recommencer quand tu veux.");
      } catch {
        /* un autre message de Facebook : ignoré */
      }
    };
    window.addEventListener("message", ecouter);
    setEtat("ouvert");
    fb.login(
      (r) => {
        window.removeEventListener("message", ecouter);
        const code = r.authResponse?.code;
        if (!code || !session.current.compte) {
          setEtat("pret");
          return;
        }
        setEtat("envoi");
        relierWhatsAppAction(slug, { code, compte: session.current.compte, numeroId: session.current.numeroId }).then(
          (res) => {
            if ("erreur" in res) {
              setErreur(res.erreur);
              setEtat("pret");
            } else router.replace(`/cave/${slug}/reglages/assistant?fait=whatsapp`);
          },
          () => {
            setErreur("EnCave n'a pas pu relier ton WhatsApp. Réessaie dans un instant.");
            setEtat("pret");
          },
        );
      },
      {
        config_id: configId,
        response_type: "code",
        override_default_response_type: true,
        extras: { setup: {}, featureType: "whatsapp_business_app_onboarding", sessionInfoVersion: "3" },
      },
    );
  }

  return (
    <>
      <button type="button" className="ec-btn ec-btn--primary" onClick={ouvrir} disabled={etat !== "pret"}>
        {etat === "envoi" ? "EnCave relie ton WhatsApp…" : etat === "ouvert" ? "Termine dans la fenêtre de Meta…" : "Relier mon WhatsApp"}
      </button>
      {erreur && (
        <div className="banner banner--attention" role="alert">
          <span className="t">{erreur}</span>
        </div>
      )}
    </>
  );
}
