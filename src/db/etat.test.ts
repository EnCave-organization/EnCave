// @vitest-environment node
import { createServer, Socket, type AddressInfo } from "node:net";
import { afterAll, beforeAll, expect, it } from "vitest";
import { Client } from "pg";
import { creerBaseDeTest, URL_TEST } from "./base-de-test";
import { interrogerBase } from "./etat";

let url: string;
let fermer: () => Promise<void>;
beforeAll(async () => {
  ({ url, fermer } = await creerBaseDeTest());
});
afterAll(async () => fermer());

/** Une base figée : elle accepte la connexion. `relais` : elle ouvre la session comme la vraie, puis se tait à la première requête. */
async function baseFigee(relais?: string) {
  const prises: Socket[] = [];
  const serveur = createServer((prise) => {
    prises.push(prise);
    prise.on("error", () => {});
    if (!relais) return void prise.resume();
    const vraie = new URL(relais);
    const amont = new Socket().connect(Number(vraie.port || 5432), vraie.hostname);
    amont.on("error", () => {});
    amont.pipe(prise);
    // « Q » : le premier octet d'une requête. Elle n'arrive jamais à la vraie base.
    prise.on("data", (d) => { if (d[0] !== 0x51) amont.write(d); });
    prise.on("close", () => amont.destroy());
  });
  await new Promise<void>((ok) => serveur.listen(0, "127.0.0.1", ok));
  const adresse = new URL(relais ?? "postgres://x:x@127.0.0.1/x");
  adresse.hostname = "127.0.0.1";
  adresse.port = String((serveur.address() as AddressInfo).port);
  return { adresse: adresse.toString(), prises, fermer: () => new Promise((ok) => serveur.close(ok)) };
}

it("la base répond, et la connexion est rendue", async () => {
  await expect(interrogerBase(url)).resolves.toBeUndefined();
  const a = new Client({ connectionString: URL_TEST });
  await a.connect();
  const ouvertes = async () => (await a.query("select count(*)::int as n from pg_stat_activity where datname = $1", [new URL(url).pathname.slice(1)])).rows[0].n;
  await expect.poll(ouvertes).toBe(0);
  await a.end();
});

it("la base refuse la connexion : une erreur, tout de suite", async () => {
  await expect(interrogerBase("postgres://x:x@127.0.0.1:1/x")).rejects.toThrow("ECONNREFUSED");
});

it.each([["dès la connexion", false], ["à la première requête", true]])("base figée %s : la question est coupée au bout du délai, rien ne reste ouvert", async (_, apresConnexion) => {
  const figee = await baseFigee(apresConnexion ? url : undefined);
  await expect(interrogerBase(figee.adresse, 300)).rejects.toThrow("pas répondu à temps");
  expect(figee.prises).toHaveLength(1);
  await expect.poll(() => figee.prises[0].destroyed).toBe(true);
  await figee.fermer();
});

it("plusieurs passages pendant la panne : une seule connexion à la fois", async () => {
  const figee = await baseFigee();
  const passages = await Promise.allSettled(Array.from({ length: 10 }, () => interrogerBase(figee.adresse, 300)));
  expect(passages.every((p) => p.status === "rejected")).toBe(true);
  expect(figee.prises).toHaveLength(1);
  await expect(interrogerBase(url)).resolves.toBeUndefined();
  await figee.fermer();
});
