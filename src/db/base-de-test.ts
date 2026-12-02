/**
 * Une base Postgres neuve par fichier de test, migrée comme en production.
 * Adresse d'administration : DATABASE_URL_TEST (CI : service Postgres ; local : Postgres du conteneur).
 */
import { Client } from "pg";
import { connecter, type Base } from "./client";
import { migrer } from "./migrer";

export const URL_TEST = process.env.DATABASE_URL_TEST;

export async function creerBaseDeTest(): Promise<{ b: Base; url: string; fermer: () => Promise<void> }> {
  if (!URL_TEST) throw new Error("DATABASE_URL_TEST manque : les tests de base ont besoin d'un Postgres.");
  const nom = `encave_test_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
  const admin = new Client({ connectionString: URL_TEST });
  await admin.connect();
  await admin.query(`create database ${nom}`);
  await admin.end();
  const url = new URL(URL_TEST);
  url.pathname = `/${nom}`;
  await migrer(url.toString());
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
