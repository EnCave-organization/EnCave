// @vitest-environment node
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import { proxy } from "./proxy";

const aller = (chemin: string, method = "GET") => proxy(new NextRequest(`https://encave.ch${chemin}`, { method })).headers.get("location");

it("sans cookie, une page mène à la connexion puis revient ici", () => {
  expect(aller("/cave/a/demandes/1?x=2")).toBe("https://encave.ch/connexion?suite=%2Fcave%2Fa%2Fdemandes%2F1%3Fx%3D2");
});

it.each(["demandes", "demandes/1", "offres/1", "visiteurs/1", "aujourdhui", "reglages/messages", "reservations/1"])("un envoi depuis %s arrive à son action, qui contrôle la session", (page) => {
  expect(aller(`/cave/a/${page}`, "POST")).toBeNull();
});
