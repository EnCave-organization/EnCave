import { describe, expect, it, vi } from "vitest";
import { envoyerEmail, ErreurEnvoi } from "./client";

const email = {
  de: { nom: "Cave des Trois Murets", email: "reservations@encave.ch" },
  a: { nom: "Katrin Weber", email: "katrin@example.ch" },
  repondreA: { nom: "Cave des Trois Murets", email: "bonjour@trois-murets.example" },
  sujet: "Ihre Buchung ist bestätigt",
  html: "<p>Hallo</p>",
  texte: "Hallo",
  pieces: [{ nom: "besuch.ics", contenu: "BEGIN:VCALENDAR" }],
};

describe("Brevo — envoi d'un e-mail", () => {
  it("appelle l'API avec la clé, l'expéditeur au nom de la cave, la réponse à la cave et la pièce jointe en base64", async () => {
    const appel = vi.fn(async () => new Response(JSON.stringify({ messageId: "<abc@brevo>" }), { status: 201 }));
    const r = await envoyerEmail(email, { cle: "k", appel });
    expect(r.id).toBe("<abc@brevo>");
    const [adresse, init] = appel.mock.calls[0] as unknown as [string, RequestInit];
    expect(adresse).toBe("https://api.brevo.com/v3/smtp/email");
    expect((init.headers as Record<string, string>)["api-key"]).toBe("k");
    const corps = JSON.parse(String(init.body));
    expect(corps.sender).toEqual({ name: "Cave des Trois Murets", email: "reservations@encave.ch" });
    expect(corps.replyTo.email).toBe("bonjour@trois-murets.example");
    expect(corps.to).toEqual([{ name: "Katrin Weber", email: "katrin@example.ch" }]);
    expect(Buffer.from(corps.attachment[0].content, "base64").toString()).toBe("BEGIN:VCALENDAR");
  });
  it("refus du service : erreur lisible, sans la clé", async () => {
    const appel = vi.fn(async () => new Response("{}", { status: 401 }));
    await expect(envoyerEmail(email, { cle: "secret", appel })).rejects.toThrow(ErreurEnvoi);
    await expect(envoyerEmail(email, { cle: "secret", appel })).rejects.not.toThrow(/secret/);
  });
  it("pas de réponse à temps : erreur", async () => {
    const appel = vi.fn(async () => {
      throw new Error("timeout");
    });
    await expect(envoyerEmail(email, { cle: "k", appel })).rejects.toThrow("n'a pas répondu");
  });
});

it("omet le HTML pour une alerte en texte simple", async () => {
  const appel = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
    expect(JSON.parse(String(init?.body))).not.toHaveProperty("htmlContent");
    return new Response("{}");
  });
  await envoyerEmail({ ...email, html: "" }, { cle: "k", appel });
});
