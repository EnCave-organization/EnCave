import { Activity, type ReactNode } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { Dictaphone } from "../offres/dicter/dictaphone";
import { Conversation } from "./conversation";

const envois = vi.hoisted(() => ({ assistant: vi.fn(), offre: vi.fn() }));
vi.mock("./actions", () => ({ dicter: envois.assistant, demander: vi.fn(), inscrire: vi.fn(), bloquer: vi.fn() }));
vi.mock("../offres/actions", () => ({ dicter: envois.offre }));

const pistes: { stop: () => void; coupee: boolean }[] = [];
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
  }
  stop() {
    this.state = "inactive";
    this.ondataavailable?.({ data: new Blob(["bonjour"]) });
    this.onstop?.();
  }
}

beforeEach(() => {
  pistes.length = 0;
  donnerAcces = [];
  Object.values(envois).forEach((e) => e.mockReset().mockResolvedValue({ reponse: { texte: "Bien reçu.", cartes: [], liens: [] } }));
  vi.stubGlobal("MediaRecorder", Enregistreur);
  vi.stubGlobal("navigator", Object.assign(Object.create(navigator), {
    mediaDevices: {
      getUserMedia: () =>
        new Promise((ok) => {
          const piste = { coupee: false, stop: () => void (piste.coupee = true) };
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
  ["assistant", (micro = false) => <Conversation slug="c" membre="m" nom="Claire" role="proprietaire" micro={micro} />, "Parler", "J'ai fini", envois.assistant],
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

it("« Dicter » touché une deuxième fois, d'un autre écran, relance l'écoute", async () => {
  const page = cas[0][1](true);
  const { rerender } = render(ecran(page));
  await acces();
  await act(async () => rerender(ecran(page, false)));
  await act(async () => rerender(ecran(page)));
  await acces();
  expect(pistes.map((p) => p.coupee)).toEqual([true, false]);
  expect(screen.getByRole("button", { name: "J'ai fini" })).toBeEnabled();
});
