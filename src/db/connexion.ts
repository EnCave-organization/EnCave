/**
 * La connexion des caves : code reçu par e-mail, session sur l'appareil, équipe et rôles (D-075).
 * Codes et sessions se lisent avec la connexion propriétaire (aucune cave n'est encore déclarée) ;
 * l'équipe d'une cave se modifie sous sa cave, comme le reste (`avecCave`).
 */
import { and, asc, eq, gt, gte, isNull, sql } from "drizzle-orm";
import { avecCave, base, type Base } from "./client";
import { domaineAdresse } from "@/domaine/inscription/regles";
import { autoriserPublication, compterIp, empreinteIp, noterIp, verrouiller } from "./limites";
import { caves, codesConnexion, journal, membres, retraitsEquipe, sessions } from "./schema";
import {
  CODE_ESSAIS_MAX,
  CODES_PAR_DOMAINE_HEURE_MAX,
  VERIFICATIONS_PAR_DOMAINE_HEURE_MAX,
  CODE_VALIDITE_MINUTES,
  CODES_PAR_HEURE_MAX,
  CODES_PAR_IP_HEURE_MAX,
  adresseDeTest,
  codeAffiche,
  SESSION_JOURS,
  SESSION_PROLONGEE_APRES_HEURES,
  empreinte,
  empreinteCode,
  genererCode,
  genererJeton,
  MESSAGES_EQUIPE,
  normaliserEmail,
  resteUnProprietaire,
  type CleEquipe,
  type Role,
} from "@/domaine/connexion/regles";

const MINUTE = 60_000;
const HEURE = 60 * MINUTE;
const JOUR = 24 * HEURE;

export type Acces = { caveId: string; slug: string; caveNom: string; demonstration: boolean; membreId: string; nom: string; role: Role; cave: typeof caves.$inferSelect };
export type Session = { email: string; acces: Acces[] };

/** Les caves où cette adresse a un accès. */
async function accesDe(email: string, b: Base): Promise<Acces[]> {
  return b
    .select({ cave: caves, membreId: membres.id, nom: membres.nom, role: membres.role })
    .from(membres)
    .innerJoin(caves, eq(caves.id, membres.caveId))
    .where(eq(membres.email, normaliserEmail(email)))
    .orderBy(asc(caves.nom))
    .then((l) => l.map(versAcces));
}

function versAcces(l: { cave: typeof caves.$inferSelect; membreId: string; nom: string; role: Role }): Acces {
  return { caveId: l.cave.id, slug: l.cave.slug, caveNom: l.cave.nom, demonstration: l.cave.demonstration, membreId: l.membreId, nom: l.nom, role: l.role, cave: l.cave };
}

export type CodeDemande =
  /** Toute adresse valide reçoit un code (D-099) : `acces` est vide pour une adresse sans cave, l'écran ne le dit pas. */
  | { etat: "envoye"; id: string; code: string; acces: Acces[] }
  | { etat: "trop_de_codes" }
  /** Une adresse d'essai hors de la démonstration : aucune boîte ne la reçoit, aucun code n'est créé. */
  | { etat: "sans_boite" };

type OptionsCode = { maintenant?: Date; b?: Base; ip?: string; env?: Record<string, string | undefined> };

/**
 * Prépare un code pour cette adresse, connue ou non (D-099 : même écran pour se connecter et s'inscrire).
 * L'envoi par e-mail se fait à côté, derrière le garde-fou (D-064).
 * Limites : par adresse, IP et domaine, sauf quand le code s'affiche à l'écran (aucun e-mail ne part, aucune vraie boîte).
 */
export async function demanderCode(emailSaisi: string, { maintenant = new Date(), b = base(), ip, env = process.env }: OptionsCode = {}): Promise<CodeDemande> {
  const email = normaliserEmail(emailSaisi);
  const acces = await accesDe(email, b);
  const exemptee = codeAffiche(acces, email, env);
  if (!exemptee && adresseDeTest(email)) return { etat: "sans_boite" };
  return b.transaction(async (tx): Promise<CodeDemande> => {
    if (!exemptee) {
      await verrouiller(tx, "code-email", empreinte(email));
      if (ip !== undefined) await verrouiller(tx, "code-ip", empreinteIp("code", ip));
      const [{ n }] = await tx
        .select({ n: sql<number>`count(*)::int` })
        .from(codesConnexion)
        .where(and(eq(codesConnexion.email, email), gte(codesConnexion.creeLe, new Date(maintenant.getTime() - HEURE))));
      if (n >= CODES_PAR_HEURE_MAX) return { etat: "trop_de_codes" };
      if (ip !== undefined && await compterIp("code", ip, new Date(maintenant.getTime() - HEURE), tx) >= CODES_PAR_IP_HEURE_MAX) return { etat: "trop_de_codes" };
      const domaine = domaineAdresse(email);
      if (domaine) await noterIp("demande_domaine", domaine, maintenant, tx);
      if (ip !== undefined) await noterIp("code", ip, maintenant, tx);
    }
    const code = genererCode();
    const [{ id }] = await tx.insert(codesConnexion).values({
      email,
      empreinte: empreinteCode(email, code),
      expireLe: new Date(maintenant.getTime() + CODE_VALIDITE_MINUTES * MINUTE),
      creeLe: maintenant,
    }).returning({ id: codesConnexion.id });
    return { etat: "envoye", id, code, acces };
  });
}

// Le préfixe du code est écrit côté serveur après succès de Brevo, jamais d'après le cookie d'attente.
// Celui du jeton est inclus dans son empreinte en base : le client ne peut pas l'ajouter à une session.
const ENVOI_REEL = "mail.";

export async function confirmerEnvoiCode(id: string, b: Base = base()) {
  await b.update(codesConnexion).set({ empreinte: sql`${ENVOI_REEL} || ${codesConnexion.empreinte}` })
    .where(and(eq(codesConnexion.id, id), isNull(codesConnexion.utiliseLe)));
}

export type Verification = { etat: "ok"; jeton: string; session: Session } | { etat: "faux"; essaisRestants: number } | { etat: "expire" };

/** Vérifie le dernier code valable de l'adresse. Juste : ouvre une session et rend son jeton (pour le cookie). */
export async function verifierCode(
  emailSaisi: string,
  code: string,
  { maintenant = new Date(), b = base() }: { maintenant?: Date; b?: Base } = {},
): Promise<Verification> {
  const email = normaliserEmail(emailSaisi);
  return b.transaction(async (tx) => {
    const [dernier] = await tx
      .select()
      .from(codesConnexion)
      .where(and(eq(codesConnexion.email, email), isNull(codesConnexion.utiliseLe), gt(codesConnexion.expireLe, maintenant)))
      .orderBy(sql`${codesConnexion.creeLe} desc`)
      .limit(1)
      .for("update");
    if (!dernier || dernier.essais >= CODE_ESSAIS_MAX) return { etat: "expire" as const };
    // Le quota du domaine limite la publication, jamais l'accès à une cave existante.
    const domaine = domaineAdresse(email);
    const verificationPermise = await autoriserPublication(tx, domaine, VERIFICATIONS_PAR_DOMAINE_HEURE_MAX, maintenant);
    const prefixe = dernier.empreinte.startsWith(ENVOI_REEL) ? ENVOI_REEL : "";
    if (dernier.empreinte !== prefixe + empreinteCode(email, code)) {
      await tx.update(codesConnexion).set({ essais: dernier.essais + 1 }).where(eq(codesConnexion.id, dernier.id));
      const restants = CODE_ESSAIS_MAX - dernier.essais - 1;
      return restants > 0 ? { etat: "faux" as const, essaisRestants: restants } : { etat: "expire" as const };
    }
    await tx.update(codesConnexion).set({ utiliseLe: maintenant }).where(eq(codesConnexion.id, dernier.id));
    const demandesPermises = !domaine || await compterIp("demande_domaine", domaine, new Date(maintenant.getTime() - HEURE), tx) <= CODES_PAR_DOMAINE_HEURE_MAX;
    const jeton = (verificationPermise && demandesPermises ? prefixe : "") + genererJeton();
    await tx.insert(sessions).values({ empreinte: empreinte(jeton), email, expireLe: new Date(maintenant.getTime() + SESSION_JOURS * JOUR), vueLe: maintenant, creeeLe: maintenant });
    return { etat: "ok" as const, jeton, session: { email, acces: await accesDe(email, tx as unknown as Base) } };
  });
}

/**
 * La session d'un jeton de cookie, ou rien (inconnu, expiré, ou plus aucun accès).
 * Une seule requête (session, équipe et caves ensemble) : elle passe à chaque page (D-057). Prolongée à l'usage.
 */
export async function sessionDuJeton(jeton: string, { maintenant = new Date(), b = base() }: { maintenant?: Date; b?: Base } = {}): Promise<Session | null> {
  if (!jeton) return null;
  const lignes = await b
    .select({ sessionId: sessions.id, email: sessions.email, vueLe: sessions.vueLe, cave: caves, membreId: membres.id, nom: membres.nom, role: membres.role })
    .from(sessions)
    .innerJoin(membres, eq(membres.email, sessions.email))
    .innerJoin(caves, eq(caves.id, membres.caveId))
    .where(and(eq(sessions.empreinte, empreinte(jeton)), gt(sessions.expireLe, maintenant)))
    .orderBy(asc(caves.nom));
  if (!lignes.length) return null;
  const [{ sessionId, email, vueLe }] = lignes;
  if (maintenant.getTime() - vueLe.getTime() > SESSION_PROLONGEE_APRES_HEURES * HEURE) {
    await b
      .update(sessions)
      .set({ vueLe: maintenant, expireLe: new Date(maintenant.getTime() + SESSION_JOURS * JOUR) })
      .where(eq(sessions.id, sessionId));
  }
  return { email, acces: lignes.map(versAcces) };
}

/**
 * L'adresse e-mail d'une session valide, avec ou sans cave (D-099) : pour « Ouvrir ma cave »,
 * quand l'adresse est confirmée mais n'a encore aucun accès. Ne lit que `sessions`.
 */
export async function identiteDeSession(jeton: string, { maintenant = new Date(), b = base() }: { maintenant?: Date; b?: Base } = {}) {
  if (!jeton) return null;
  const [s] = await b
    .select({ email: sessions.email })
    .from(sessions)
    .where(and(eq(sessions.empreinte, empreinte(jeton)), gt(sessions.expireLe, maintenant)));
  return s ? { email: s.email, codeParEmail: jeton.startsWith(ENVOI_REEL) } : null;
}

export async function emailDeSession(jeton: string, options?: { maintenant?: Date; b?: Base }) {
  return (await identiteDeSession(jeton, options))?.email ?? null;
}

/** Se déconnecter : la session de cet appareil est effacée. */
export async function fermerSession(jeton: string, b: Base = base()) {
  await b.delete(sessions).where(eq(sessions.empreinte, empreinte(jeton)));
}

/* ---------- L'équipe d'une cave (Réglages, Équipe) ---------- */

export type Membre = { id: string; email: string; nom: string; role: Role; ajouteLe: Date };

export class EquipeRefusee extends Error {
  constructor(readonly cle: CleEquipe) {
    super(MESSAGES_EQUIPE[cle]);
  }
}

export async function listerMembres(caveId: string, b?: Base): Promise<Membre[]> {
  return avecCave(
    caveId,
    (tx) =>
      tx
        .select({ id: membres.id, email: membres.email, nom: membres.nom, role: membres.role, ajouteLe: membres.ajouteLe })
        .from(membres)
        .orderBy(asc(membres.ajouteLe)),
    b,
  );
}

async function noter(tx: Parameters<Parameters<typeof avecCave>[1]>[0], caveId: string, membreId: string, action: string, details: object) {
  await tx.insert(journal).values({ caveId, objet: "membre", objetId: membreId, action, details });
}

export async function ajouterMembre(caveId: string, m: { email: string; nom: string; role: Role }, b?: Base): Promise<string> {
  const email = normaliserEmail(m.email);
  return avecCave(
    caveId,
    async (tx) => {
      const [cave] = await tx.select({ demonstration: caves.demonstration }).from(caves).where(eq(caves.id, caveId));
      if (cave.demonstration !== adresseDeTest(email)) throw new EquipeRefusee(cave.demonstration ? "demonstration" : "sans_boite");
      const [deja] = await tx.select({ id: membres.id }).from(membres).where(eq(membres.email, email));
      if (deja) throw new EquipeRefusee("doublon");
      const [{ id }] = await tx.insert(membres).values({ caveId, email, nom: m.nom.trim(), role: m.role }).returning({ id: membres.id });
      await noter(tx, caveId, id, "ajoute", { email, role: m.role });
      return id;
    },
    b,
  );
}

async function rolesApres(tx: Parameters<Parameters<typeof avecCave>[1]>[0], membreId: string, nouveau: Role | null): Promise<Role[]> {
  const tous = await tx.select({ id: membres.id, role: membres.role }).from(membres);
  return tous.flatMap((x) => (x.id === membreId ? (nouveau ? [nouveau] : []) : [x.role]));
}

export async function changerRole(caveId: string, membreId: string, role: Role, b?: Base) {
  await avecCave(
    caveId,
    async (tx) => {
      if (!resteUnProprietaire(await rolesApres(tx, membreId, role))) throw new EquipeRefusee("proprietaire");
      const faits = await tx.update(membres).set({ role }).where(eq(membres.id, membreId)).returning({ id: membres.id });
      if (!faits.length) throw new EquipeRefusee("absent");
      await noter(tx, caveId, membreId, "role_change", { role });
    },
    b,
  );
}

/** Retire une personne : ses sessions ne donnent plus accès à cette cave dès la page suivante. */
export async function retirerMembre(caveId: string, membreId: string, b?: Base) {
  await avecCave(
    caveId,
    async (tx) => {
      if (!resteUnProprietaire(await rolesApres(tx, membreId, null))) throw new EquipeRefusee("proprietaire");
      const faits = await tx.delete(membres).where(eq(membres.id, membreId)).returning({ id: membres.id, email: membres.email });
      if (!faits.length) throw new EquipeRefusee("absent");
      await noter(tx, caveId, membreId, "retire", { email: faits[0].email });
      await tx.insert(retraitsEquipe).values({ caveId, email: faits[0].email });
    },
    b,
  );
}

/**
 * 2.6 — La dernière cave qui a retiré cette adresse de son équipe, si l'adresse n'en fait plus partie.
 * À n'appeler qu'après un code juste (jamais avant : ce serait dire à n'importe qui qui travaille où).
 */
export async function dernierRetrait(emailSaisi: string, b: Base = base()): Promise<{ caveNom: string; le: Date } | null> {
  const email = normaliserEmail(emailSaisi);
  const [r] = await b
    .select({ caveNom: caves.nom, le: retraitsEquipe.retireLe })
    .from(retraitsEquipe)
    .innerJoin(caves, eq(caves.id, retraitsEquipe.caveId))
    .where(
      and(
        eq(retraitsEquipe.email, email),
        sql`not exists (select 1 from ${membres} where ${membres.email} = ${retraitsEquipe.email} and ${membres.caveId} = ${retraitsEquipe.caveId})`,
      ),
    )
    .orderBy(sql`${retraitsEquipe.retireLe} desc`)
    .limit(1);
  return r ?? null;
}
