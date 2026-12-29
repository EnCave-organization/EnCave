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
  // UTF-8 comme en production, quel que soit le Postgres de la machine : installé en locale C, il crée des bases SQL_ASCII, où « ü » ne se cherche pas.
  await admin.query(`create database ${nom} encoding 'UTF8' template template0`);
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
      // `end()` rend la main avant que Postgres ait fermé les connexions. Supprimer la base à ce moment les coupe, et Vitest
      // compte l'erreur (57P01) même quand tous les tests passent. On leur laisse deux secondes ; `force` reste pour les oubliées.
      for (let i = 0; i < 100; i++) {
        const { rows } = await a.query("select count(*)::int as n from pg_stat_activity where datname = $1", [nom]);
        if (!rows[0].n) break;
        await new Promise((ok) => setTimeout(ok, 20));
      }
      await a.query(`drop database if exists ${nom} with (force)`);
      await a.end();
    },
  };
}
