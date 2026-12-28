import { environnement } from "@/lib/environnement";
import { configEnvoi, configPourCave, decisionEnvoi } from "@/domaine/notifications/regles";

/**
 * Un message part-il vers ce visiteur ? Le mode test redirige tout vers l'adresse de test :
 * sur le dev, l'écran se comporte quand même comme en réel ; en production, il ne promet rien que le visiteur ne recevra pas.
 */
export function peutPrevenir(cave: { validation: string; demonstration: boolean }, email?: string | null) {
  const config = configPourCave(configEnvoi(process.env), cave.demonstration);
  return cave.validation === "validee" && !!email && decisionEnvoi(config, email) === "envoyer"
    && (config.mode !== "test" || environnement() !== "production" || config.adressesTest.includes(email.trim().toLowerCase()));
}
