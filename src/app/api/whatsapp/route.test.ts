// @vitest-environment node
import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "./route";

afterEach(() => vi.unstubAllEnvs());

describe("webhook WhatsApp (D-112)", () => {
  it("Meta vérifie l'adresse avec le jeton convenu, et seulement lui", async () => {
    vi.stubEnv("WHATSAPP_JETON_VERIFICATION", "jeton");
    const url = (j: string) => `https://x.test/api/whatsapp?hub.mode=subscribe&hub.verify_token=${j}&hub.challenge=42`;
    expect(await (await GET(new Request(url("jeton")))).text()).toBe("42");
    expect((await GET(new Request(url("autre")))).status).toBe(403);
  });

  it("dormant sans secret ; un avis non signé est refusé ; un avis signé sans message répond ok", async () => {
    vi.stubEnv("WHATSAPP_APP_SECRET", "");
    const corps = JSON.stringify({ entry: [] });
    expect((await POST(new Request("https://x.test/api/whatsapp", { method: "POST", body: corps }))).status).toBe(404);
    vi.stubEnv("WHATSAPP_APP_SECRET", "secret");
    expect((await POST(new Request("https://x.test/api/whatsapp", { method: "POST", body: corps, headers: { "x-hub-signature-256": "sha256=00" } }))).status).toBe(401);
    const sig = `sha256=${createHmac("sha256", "secret").update(corps).digest("hex")}`;
    const r = await POST(new Request("https://x.test/api/whatsapp", { method: "POST", body: corps, headers: { "x-hub-signature-256": sig } }));
    expect(r.status).toBe(200);
  });
});
