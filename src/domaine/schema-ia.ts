/**
 * Les schémas JSON envoyés à l'IA en sortie structurée stricte (D-042).
 * Une valeur facultative s'écrit `anyOf: [type, null]`, jamais `type: [x, "null"]` avec un `enum` qui contient null :
 * ce mélange fait refuser la demande par certains fournisseurs (campagnes E6 à E8 : l'assistant ne lisait plus rien).
 */
export const ouNul = <T extends object>(schema: T) => ({ anyOf: [schema, { type: "null" }] }) as const;
export const texteOuNul = ouNul({ type: "string" });
export const choixOuNul = (valeurs: readonly string[]) => ouNul({ type: "string", enum: [...valeurs] });
