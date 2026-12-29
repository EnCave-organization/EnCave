import { describe, expect, it } from "vitest";
import { ERREUR_PREVENU, type EtatEnvoi } from "@/domaine/notifications/choix";
import type { StatutReservation } from "@/domaine/reservations/choix";
import { etatPrevenu, libellePrevenu, messageEnvoi, parRang, rappelRetrait, resumeTouchees, type EtatPrevenu, type NotePrevenu } from "./prevenir";

const JOUR = "2027-01-15";
const resa = (m: { statut?: StatutReservation; email?: string | null } = {}) => ({ date: JOUR, statut: "confirmee" as StatutReservation, email: "anna@example.com" as string | null, ...m });
const note = (etat: EtatEnvoi | null, m: Partial<NotePrevenu> = {}): NotePrevenu => ({ date: JOUR, moyen: "email", le: new Date(), etat, erreur: null, ...m });

describe("E2.4 — où en est un visiteur", () => {
  it.each<[string, EtatPrevenu, Parameters<typeof etatPrevenu>]>([
    ["confirmée, un e-mail peut partir", "a_prevenir", [resa(), null, true]],
    ["sans adresse e-mail", "sans_email", [resa({ email: null }), null, false]],
    ["une adresse, mais aucun envoi possible", "email_impossible", [resa(), null, false]],
    ["une demande", "demande", [resa({ statut: "demandee" }), null, true]],
    ["un paiement en cours", "paiement", [resa({ statut: "a_payer" }), null, true]],
    ["message prêt", "envoi", [resa(), note("a_envoyer"), true]],
    ["message en cours", "envoi", [resa(), note("en_cours"), true]],
    ["message envoyé", "prevenu", [resa(), note("envoye"), true]],
    ["message envoyé, l'adresse retirée ensuite", "prevenu", [resa({ email: null }), note("envoye"), false]],
    ["prévenu par téléphone", "prevenu", [resa({ email: null }), note(null, { moyen: "telephone" }), false]],
    ["message en échec", "pas_parti", [resa(), note("echec", { erreur: "Refus." }), true]],
    ["message en échec, l'adresse effacée ensuite", "sans_email", [resa({ email: null }), note("echec", { erreur: "Refus." }), false]],
    ["message bloqué", "pas_parti", [resa(), note("bloque", { erreur: "Pas d'adresse e-mail." }), true]],
    ["message gardé en mode essai", "pas_parti", [resa(), note("simule"), false]],
    ["« C'est réglé » dans À faire", "prevenu", [resa(), note("bloque", { erreur: ERREUR_PREVENU }), true]],
    ["prévenu, puis déplacée dans la même fermeture", "a_prevenir", [resa(), note("envoye", { date: "2027-01-12" }), true]],
  ])("%s : %s", (_, attendu, args) => {
    expect(etatPrevenu(...args)).toBe(attendu);
  });

  it("la date de l'envoi est celle de la Suisse, pas celle du serveur", () => {
    expect(libellePrevenu(new Date("2026-12-29T14:00:00Z"))).toBe("Prévenu le 29 déc.");
    expect(libellePrevenu(new Date("2026-12-29T23:30:00Z"))).toBe("Prévenu le 30 déc.");
  });
});

describe("E2.4 — ce que dit la fermeture", () => {
  it.each<[EtatPrevenu[], string, boolean]>([
    [["a_prevenir"], "1 réservation ces jours-là : à prévenir", true],
    [["a_prevenir", "sans_email", "a_prevenir"], "3 réservations ces jours-là : à prévenir", true],
    [["prevenu", "email_impossible", "prevenu"], "3 réservations ces jours-là : 1 à appeler", true],
    [["demande", "sans_email", "a_prevenir"], "3 réservations ces jours-là : 1 à prévenir, 1 à appeler, 1 à traiter", true],
    [["prevenu", "prevenu", "pas_parti"], "3 réservations ces jours-là : 1 message pas parti", true],
    [["pas_parti", "pas_parti"], "2 réservations ces jours-là : 2 messages pas partis", true],
    [["envoi", "envoi", "sans_email"], "3 réservations ces jours-là : 1 à appeler, 2 messages en cours d'envoi", true],
    [["envoi"], "1 réservation ces jours-là : 1 message en cours d'envoi", true],
    [["paiement", "a_prevenir"], "2 réservations ces jours-là : 1 à prévenir, 1 paiement en cours", true],
    [["paiement", "paiement"], "2 réservations ces jours-là : 2 paiements en cours", true],
    [["prevenu", "prevenu"], "2 réservations ces jours-là : à déplacer ou annuler", false],
  ])("%j", (etats, texte, alerte) => {
    expect(resumeTouchees(etats)).toEqual({ texte, alerte });
  });

  it("ce qui reste à faire monte en haut, dans l'ordre des dates", () => {
    const etats: EtatPrevenu[] = ["prevenu", "sans_email", "envoi", "pas_parti", "demande", "a_prevenir"];
    expect(parRang(etats.map((etat, i) => ({ etat, i }))).map((x) => x.i)).toEqual([3, 1, 4, 5, 0, 2]);
  });

  it("après l'envoi : combien partent, et qui reste à appeler", () => {
    expect(messageEnvoi(2, ["Famille Keller"])).toBe("Un message part à 2 visiteurs. Famille Keller reste à appeler.");
    expect(messageEnvoi(1, [])).toBe("Un message part à 1 visiteur.");
    expect(messageEnvoi(15, ["a", "b", "c"])).toBe("Un message part à 15 visiteurs. 3 autres restent à appeler.");
  });

  it("retirer la fermeture rappelle ceux qui sont déjà prévenus", () => {
    expect(rappelRetrait(0)).toBe("");
    expect(rappelRetrait(1)).toBe(" 1 visiteur croit déjà que tu fermes : à toi de le recontacter. Si tu recrées cette fermeture, il sera de nouveau à prévenir.");
    expect(rappelRetrait(3)).toBe(" 3 visiteurs croient déjà que tu fermes : à toi de les recontacter. Si tu recrées cette fermeture, ils seront de nouveau à prévenir.");
  });
});
