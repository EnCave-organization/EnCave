import { createHash, timingSafeEqual } from "node:crypto";

/** Comparer un secret en temps constant (empreintes de même longueur). */
export const memeTexte = (a: string, b: string) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
