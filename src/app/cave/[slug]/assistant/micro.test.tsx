import { Activity, type ReactNode } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { Dictaphone } from "../offres/dicter/dictaphone";
import { Conversation } from "./conversation";

const envois = vi.hoisted(() => ({ assistant: vi.fn(), offre: vi.fn() }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(window.location.search), unstable_rethrow: vi.fn() }));
vi.mock("./actions", () => ({ dicter: envois.assistant, demander: vi.fn(), inscrire: vi.fn(), bloquer: vi.fn() }));
vi.mock("../offres/actions", () => ({ dicter: envois.offre }));

const pistes: { stop: () => void; coupee: boolean; arret?: () => void }[] = [];
let donnerAcces: (() => void)[] = [];
class Enregistreur {
  static isTypeSupported = () => true;
  state = "inactive";
  mimeType = "audio/webm";
  onstop: (() => void) | null = null;
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  constructor(public stream: MediaStream) {}
  start() {
    this.state = "recording";
    // Comme un navigateur : couper la piste arrête aussi l'enregistreur, qui appelle `onstop`.
    (this.stream.getTracks()[0] as unknown as (typeof pistes)[number]).arret = () => this.state === "recording" && this.stop();
  }
  stop() {
    this.state = "inactive";
    this.ondataavailable?.({ data: new Blob(["bonjour"]) });
    this.onstop?.();
  }
}

beforeEach(() => {
  pistes.length = 0;
  window.history.replaceState(null, "", "/cave/c/assistant");
  donnerAcces = [];
  Object.values(envois).forEach((e) => e.mockReset().mockResolvedValue({ reponse: { texte: "Bien reçu.", cartes: [], liens: [] } }));
  vi.stubGlobal("MediaRecorder", Enregistreur);
  vi.stubGlobal("navigator", Object.assign(Object.create(navigator), {
    mediaDevices: {
      getUserMedia: () =>
        new Promise((ok) => {
          const piste: (typeof pistes)[number] = { coupee: false, stop: () => {
            piste.coupee = true;
            piste.arret?.();
          } };
          pistes.push(piste);
          donnerAcces.push(() => ok({ getTracks: () => [piste] }));
        }),
    },
  }));
});

const acces = () => act(async () => donnerAcces.forEach((f) => f()));
/** Next garde l'écran quitté dans un `Activity` : effets nettoyés, état conservé. */
const ecran = (enfant: ReactNode, visible = true) => <Activity mode={visible ? "visible" : "hidden"}>{enfant}</Activity>;

const cas = [
  ["assistant", () => <Conversation slug="c" membre="m" nom="Claire" role="proprietaire" />, "Parler", "J'ai fini", envois.assistant],
  ["dictée d'une offre", () => <Dictaphone slug="c" />, "Commencer à parler", "Arrêter et envoyer", envois.offre],
] as const;

it.each(cas)("%s : quitter en enregistrant coupe le micro, n'envoie rien, et l'écran est prêt au retour", async (_, page, parler, fini, envoi) => {
  const { rerender } = render(ecran(page()));
  fireEvent.click(screen.getByRole("button", { name: parler }));
  await acces();
  expect(screen.getByRole("button", { name: fini })).toBeEnabled();
  await act(async () => rerender(ecran(page(), false)));
  expect(pistes.map((p) => p.coupee)).toEqual([true]);
  await act(async () => rerender(ecran(page())));
  expect(screen.getByRole("button", { name: parler })).toBeEnabled();
  expect(envoi).not.toHaveBeenCalled();
});

it.each(cas)("%s : quitter avant l'accès au micro, puis l'accorder, n'ouvre rien ; un double appui n'ouvre qu'un micro", async (_, page, parler, fini, envoi) => {
  const { rerender } = render(ecran(page()));
  const bouton = screen.getByRole("button", { name: parler });
  fireEvent.click(bouton);
  fireEvent.click(bouton);
  expect(pistes).toHaveLength(1);
  await act(async () => rerender(ecran(page(), false)));
  await acces();
  expect(pistes[0].coupee).toBe(true);
  await act(async () => rerender(ecran(page())));
  fireEvent.click(screen.getByRole("button", { name: parler }));
  await acces();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: fini })));
  expect(envoi).toHaveBeenCalledTimes(1);
});

it("dictée d'une offre réussie : au retour sur l'écran, on peut en dicter une autre", async () => {
  envois.offre.mockResolvedValue(undefined);
  const { rerender } = render(ecran(<Dictaphone slug="c" />));
  fireEvent.click(screen.getByRole("button", { name: "Commencer à parler" }));
  await acces();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Arrêter et envoyer" })));
  expect(envois.offre).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("button", { name: "Commencer à parler" })).toBeNull();
  await act(async () => rerender(ecran(<Dictaphone slug="c" />, false)));
  await act(async () => rerender(ecran(<Dictaphone slug="c" />)));
  expect(screen.getByRole("button", { name: "Commencer à parler" })).toBeEnabled();
});

const dicter = () => window.history.replaceState(null, "", "/cave/c/assistant?micro=1");

it("« Dicter » écoute à chaque appui, un simple retour sur l'écran n'ouvre pas le micro", async () => {
  dicter();
  const page = cas[0][1];
  const { rerender } = render(ecran(page()));
  await acces();
  expect(screen.getByRole("button", { name: "J'ai fini" })).toBeEnabled();
  expect(window.location.search).toBe("");
  dicter();
  await act(async () => rerender(ecran(page())));
  expect(screen.getByRole("button", { name: "J'ai fini" })).toBeEnabled();
  expect(envois.assistant).not.toHaveBeenCalled();
  await act(async () => rerender(ecran(page(), false)));
  await act(async () => rerender(ecran(page())));
  await acces();
  expect(pistes.map((p) => p.coupee)).toEqual([true]);
  await act(async () => rerender(ecran(page(), false)));
  dicter();
  await act(async () => rerender(ecran(page())));
  await acces();
  expect(pistes.map((p) => p.coupee)).toEqual([true, false]);
});
