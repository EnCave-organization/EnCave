import { configEnvoi, configPourCave, decisionEnvoi } from "@/domaine/notifications/regles";

/** Le mode test peut rediriger les courriels vers une adresse interne. */
export function peutPrevenir(cave: { validation: string; demonstration: boolean }, email?: string | null) {
  const config = configPourCave(configEnvoi(process.env), cave.demonstration);
  return cave.validation === "validee" && !!email && decisionEnvoi(config, email) === "envoyer"
    && (config.mode !== "test" || config.adressesTest.includes(email.trim().toLowerCase()));
}
