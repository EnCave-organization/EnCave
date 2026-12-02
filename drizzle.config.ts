import { defineConfig } from "drizzle-kit";

// Migrations versionnées dans src/db/migrations (D-040). Elles s'appliquent
// au build sur Vercel (src/db/migrer.ts), avec la connexion directe.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  casing: "snake_case",
  dbCredentials: {
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "",
  },
});
