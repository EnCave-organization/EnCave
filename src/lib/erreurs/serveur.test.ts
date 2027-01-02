import { expect, it, vi } from "vitest";

const capture = vi.hoisted(() => vi.fn<(erreur: Error) => void>());
vi.mock("@sentry/nextjs", async (reel) => ({
  ...(await reel<typeof import("@sentry/nextjs")>()),
  NodeClient: class {
    init() {}
    captureException = capture;
    flush = async () => true;
  },
}));

it("l'erreur du serveur part sans son message dans la pile", async () => {
  const { envoyer } = await import("./serveur");
  await envoyer(new TypeError("avocat Marie (/node_modules/favre:1:2)"), "/", "serveur, render");
  expect(capture).toHaveBeenCalledOnce();
  expect(capture.mock.calls[0][0].stack).not.toContain("favre");
});
