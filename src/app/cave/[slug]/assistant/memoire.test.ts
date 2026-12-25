import { expect, it } from "vitest";
import { conversationDe, garder, oublierConversations } from "./memoire";

it("chaque membre a sa conversation, et la déconnexion les efface toutes", () => {
  garder("m1", [{ de: "moi", texte: "Combien on a encaissé ?" }]);
  expect(conversationDe("m1")).toHaveLength(1);
  expect(conversationDe("m2")).toBeUndefined();
  oublierConversations();
  expect(conversationDe("m1")).toBeUndefined();
});
