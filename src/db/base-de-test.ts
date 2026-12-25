/**
 * Une base Postgres neuve par fichier de test, migrée comme en production.
 * Adresse d'administration : DATABASE_URL_TEST (CI : service Postgres ; local : Postgres du conteneur).
 */
import { Client } from "pg";
import { connecter, type Base } from "./client";
import { migrer } from "./migrer";

export const URL_TEST = process.env.DATABASE_URL_TEST;

/** `migrations` : un autre dossier, pour partir d'une base plus ancienne (test d'une migration). */
export async function creerBaseDeTest(migrations?: string): Promise<{ b: Base; url: string; fermer: () => Promise<void> }> {
  if (!URL_TEST) throw new Error("DATABASE_URL_TEST manque : les tests de base ont besoin d'un Postgres.");
  const nom = `encave_test_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
  const admin = new Client({ connectionString: URL_TEST });
  await admin.connect();
  await admin.query(`create database ${nom}`);
  // Le rôle `encave_app` vaut pour tout le serveur Postgres. Deux fichiers de test qui migrent
  // en même temps peuvent le créer ensemble (vu en CI le 3.12.2026) : on le crée ici d'abord,
  // et celui qui arrive second ignore le doublon. La migration le trouve alors déjà là.
  await admin
    .query("create role encave_app nologin nosuperuser nobypassrls")
    .catch((e: { code?: string }) => {
      if (e.code !== "42710" && e.code !== "23505") throw e;
    });
  await admin.end();
  const url = new URL(URL_TEST);
  url.pathname = `/${nom}`;
  await migrer(url.toString(), migrations);
  const b = connecter(url.toString());
  return {
    b,
    url: url.toString(),
    fermer: async () => {
      await b.$client.end();
      const a = new Client({ connectionString: URL_TEST });
      await a.connect();
      await a.query(`drop database if exists ${nom} with (force)`);
      await a.end();
    },
  };
}
