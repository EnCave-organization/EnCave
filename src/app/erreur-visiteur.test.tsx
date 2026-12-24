import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import ErreurModule from "./r/error";
import ErreurVisiteur from "./v/error";
import { MemoireVisiteur, PageVisiteur } from "./memoire-visiteur";

it.each([
  [ErreurModule, "fr", "Réessayer"],
  [ErreurModule, "de-CH", "Erneut versuchen"],
  [ErreurVisiteur, "en", "Try again"],
] as const)("relance la page en gardant les choix (%s, %s)", (Erreur, langue, bouton) => {
  history.replaceState(null, "", `?lang=${langue}&a=3`);
  const retry = vi.fn();
  render(<Erreur retry={retry} />);
  fireEvent.click(screen.getByRole("button", { name: bouton }));
  expect(retry).toHaveBeenCalledOnce();
  expect(location.search).toContain("a=3");
});

it("retrouve la langue et les coordonnées après une erreur, sans recopier le jeton", () => {
  history.replaceState(null, "", "/r/cave?etape=coord");
  const page = (jeton: string) => (
    <MemoireVisiteur>
      <PageVisiteur lang="de">
        <form className="mod-form">
          <input name="email" />
          <input name="jeton" type="hidden" defaultValue={jeton} />
        </form>
      </PageVisiteur>
    </MemoireVisiteur>
  );
  const vue = render(page("ancien"));
  fireEvent.input(screen.getByRole("textbox"), { target: { value: "test@example.com" } });
  vue.rerender(<MemoireVisiteur><ErreurModule retry={() => {}} /></MemoireVisiteur>);
  expect(screen.getByRole("button", { name: "Erneut versuchen" })).toBeVisible();
  vue.rerender(page("nouveau"));
  expect(screen.getByRole("textbox")).toHaveValue("test@example.com");
  expect(vue.container.querySelector("[name=jeton]")).toHaveValue("nouveau");
  expect(location.search).toBe("?etape=coord");
});
