import { createHmac, randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { chiffrer, configWhatsApp, dechiffrer, decisionWhatsApp, lireWebhook, normaliserNumero, reliable, signatureValide } from "./regles";

const CLE = randomBytes(32).toString("base64");
const COMPLET = { WHATSAPP_APP_ID: "1", WHATSAPP_APP_SECRET: "s", WHATSAPP_CONFIG_ID: "c", WHATSAPP_CLE: CLE };

describe("réglage (garde-fou D-064 appliqué à WhatsApp)", () => {
  it("essai par défaut, et un réglage incomplet retombe en essai", () => {
    expect(configWhatsApp({}).mode).toBe("essai");
    expect(configWhatsApp({ WHATSAPP_MODE: "reel" }).mode).toBe("essai");
    expect(configWhatsApp({ ...COMPLET, WHATSAPP_MODE: "test" }).mode).toBe("essai");
    expect(configWhatsApp({ ...COMPLET, WHATSAPP_MODE: "test", WHATSAPP_NUMEROS_TEST: " , " }).mode).toBe("essai");
    expect(configWhatsApp({ ...COMPLET, WHATSAPP_MODE: "test", WHATSAPP_NUMEROS_TEST: "+41 79 000 00 00" })).toMatchObject({ mode: "test", numerosTest: ["+41790000000"] });
    expect(configWhatsApp({ ...COMPLET, WHATSAPP_MODE: "reel", WHATSAPP_CLE: "courte" }).mode).toBe("essai");
  });

  it("le bouton « Relier » n'apparaît que si l'application Meta d'EnCave est branchée", () => {
    expect(reliable(configWhatsApp({}))).toBe(false);
    expect(reliable(configWhatsApp(COMPLET))).toBe(true);
  });

  it("numéros : un seul format", () => {
    expect(normaliserNumero("0041 79 123 45 67")).toBe("+41791234567");
    expect(normaliserNumero("41791234567")).toBe("+41791234567");
    expect(normaliserNumero("+41 (79) 123-45-67")).toBe("+41791234567");
    expect(normaliserNumero("079 123 45 67")).toBe("+41791234567");
    expect(normaliserNumero("")).toBe("");
  });
});

describe("décision d'envoi", () => {
  const recu = new Date("2026-12-18T10:00:00Z");
  const t = configWhatsApp({ ...COMPLET, WHATSAPP_MODE: "test", WHATSAPP_NUMEROS_TEST: "+41790000000" });
  const r = configWhatsApp({ ...COMPLET, WHATSAPP_MODE: "reel" });
  const apres = (h: number) => new Date(recu.getTime() + h * 3_600_000);
  it("essai : simulé ; test : seulement les numéros de test ; réel : tous", () => {
    expect(decisionWhatsApp(configWhatsApp({}), "+41791111111", recu, apres(1))).toBe("simuler");
    expect(decisionWhatsApp(t, "+41791111111", recu, apres(1))).toBe("retenir");
    expect(decisionWhatsApp(t, "41790000000", recu, apres(1))).toBe("envoyer");
    expect(decisionWhatsApp(r, "+41791111111", recu, apres(1))).toBe("envoyer");
  });
  it("plus de 24 heures après le message du visiteur : WhatsApp refuserait, la réponse reste à copier", () => {
    expect(decisionWhatsApp(r, "+41791111111", recu, apres(23.9))).toBe("envoyer");
    expect(decisionWhatsApp(r, "+41791111111", recu, apres(24))).toBe("fenetre_fermee");
  });
});

describe("webhook de Meta", () => {
  it("la signature vient du secret de l'application", () => {
    const corps = '{"entry":[]}';
    const sig = `sha256=${createHmac("sha256", "secret").update(corps).digest("hex")}`;
    expect(signatureValide(corps, sig, "secret")).toBe(true);
    expect(signatureValide(corps, sig, "autre")).toBe(false);
    expect(signatureValide(`${corps} `, sig, "secret")).toBe(false);
    expect(signatureValide(corps, null, "secret")).toBe(false);
    expect(signatureValide(corps, "sha256=abc", "secret")).toBe(false);
  });

  const avis = (field: string, value: object) => ({ object: "whatsapp_business_account", entry: [{ id: "waba", changes: [{ field, value }] }] });
  const meta = { messaging_product: "whatsapp", metadata: { display_phone_number: "41270000000", phone_number_id: "PN1" } };

  it("un texte, un vocal, un bouton ; réactions et autocollants ignorés", () => {
    const { messages, echos } = lireWebhook(
      avis("messages", {
        ...meta,
        contacts: [{ wa_id: "4915112345678", profile: { name: "Anna" } }],
        messages: [
          { id: "w1", from: "4915112345678", timestamp: "1766052000", type: "text", text: { body: " Hallo, Samstag zu zweit? " } },
          { id: "w2", from: "4915112345678", timestamp: "1766052001", type: "audio", audio: { id: "MEDIA1" } },
          { id: "w3", from: "4915112345678", timestamp: "1766052002", type: "button", button: { text: "Ja" } },
          { id: "w4", from: "4915112345678", timestamp: "1766052003", type: "reaction", reaction: { emoji: "👍" } },
          { id: "w5", from: "4915112345678", timestamp: "1766052004", type: "sticker", sticker: { id: "x" } },
        ],
      }),
    );
    expect(echos).toEqual([]);
    expect(messages).toEqual([
      { numeroId: "PN1", id: "w1", de: "+4915112345678", nom: "Anna", texte: "Hallo, Samstag zu zweit?", audio: null, recuLe: new Date(1766052000_000) },
      expect.objectContaining({ id: "w2", texte: "", audio: "MEDIA1" }),
      expect.objectContaining({ id: "w3", texte: "Ja" }),
    ]);
  });

  it("ce que la cave écrit depuis son téléphone (coexistence) ; un avis inconnu ne casse rien", () => {
    expect(lireWebhook(avis("smb_message_echoes", { ...meta, message_echoes: [{ from: "41270000000", to: "41791234567", id: "e1" }] })).echos).toEqual([
      { numeroId: "PN1", a: "+41791234567" },
    ]);
    expect(lireWebhook(avis("messages", { ...meta, statuses: [{ id: "w1", status: "read" }] }))).toEqual({ messages: [], echos: [] });
    expect(lireWebhook(null)).toEqual({ messages: [], echos: [] });
    expect(lireWebhook({ entry: "x" })).toEqual({ messages: [], echos: [] });
  });
});

describe("jeton chiffré", () => {
  it("se relit avec la même clé, jamais avec une autre", () => {
    const cle = randomBytes(32);
    const c = chiffrer("EAAG-jeton", cle);
    expect(c).not.toContain("EAAG");
    expect(dechiffrer(c, cle)).toBe("EAAG-jeton");
    expect(() => dechiffrer(c, randomBytes(32))).toThrow();
  });
});
