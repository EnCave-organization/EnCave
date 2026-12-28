import { configEnvoi, configPourCave, decisionEnvoi } from "@/domaine/notifications/regles";

/** Un message part-il vers ce visiteur ? En mode test aussi : il arrive à l'adresse de test, et l'écran se comporte comme en réel. */
export function peutPrevenir(cave: { validation: string; demonstration: boolean }, email?: string | null) {
  const config = configPourCave(configEnvoi(process.env), cave.demonstration);
  return cave.validation === "validee" && !!email && decisionEnvoi(config, email) === "envoyer";
}
