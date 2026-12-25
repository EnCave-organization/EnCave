import { z } from "zod";

export const apiEurope = "https://eu.openrouter.ai/api/v1";
const montant = z.union([z.string().trim().min(1).transform(Number), z.number()]).pipe(z.number().nonnegative());
const prix = z.object({ prompt: montant, completion: montant, request: montant.optional() });
const catalogue = z.object({ data: z.array(z.object({
  model_id: z.string(), pricing: z.unknown(), status: z.number().nullable().optional(),
})) });

/** Sans arrondi, 0,1155 devient 0,11549999999999999 : sous le prix de la route, qui serait alors écartée. */
const parMillion = (parJeton: number) => Number((parJeton * 1e6).toPrecision(12));

/** Le tarif public d'un modèle peut inclure des routes qui conservent les données. */
export async function tarifsEurope(ids: string[], appel: typeof fetch = fetch) {
  const r = await appel(apiEurope + "/endpoints/zdr", { signal: AbortSignal.timeout(15000), redirect: "error" });
  if (!r.ok) throw new Error("Catalogue ZDR européen indisponible.");
  const { data } = catalogue.parse(await r.json());
  return new Map(ids.map(id => {
    const routes = data.filter(e => e.model_id === id && (e.status == null || e.status === 0));
    if (!routes.length) throw new Error("Aucune route ZDR européenne pour " + id);
    const tarifs = routes.map(e => {
      const p = prix.safeParse(e.pricing);
      if (!p.success || p.data.request || !p.data.prompt || !p.data.completion)
        throw new Error("Tarif ZDR non pris en charge pour " + id);
      return p.data;
    });
    return [id, {
      entree: parMillion(Math.max(...tarifs.map(p => p.prompt))),
      sortie: parMillion(Math.max(...tarifs.map(p => p.completion))),
    }];
  }));
}
