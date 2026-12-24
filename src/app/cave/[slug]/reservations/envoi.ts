import { configEnvoi, decisionEnvoi } from "@/domaine/notifications/regles";

/** Le mode test peut rediriger les courriels vers une adresse interne. */
export function peutPrevenir(validation: string, email?: string | null) {
  const config = configEnvoi(process.env);
  return validation === "validee" && !!email && decisionEnvoi(config, email) === "envoyer"
    && (config.mode !== "test" || config.adressesTest.includes(email.trim().toLowerCase()));
}
