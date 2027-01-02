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
  render(<Erreur error={null} retry={retry} />);
  fireEvent.click(screen.getByRole("button", { name: bouton }));
  expect(retry).toHaveBeenCalledOnce();
  expect(location.search).toContain("a=3");
});

it("retrouve l'e-mail après le passage des offres aux coordonnées sur la même page", () => {
  history.replaceState(null, "", "/r/cave");
  const vue = render(<MemoireVisiteur><PageVisiteur lang="fr">Offres</PageVisiteur></MemoireVisiteur>);
  const debut = screen.getByRole("main");
  history.pushState(null, "", "/r/cave?etape=coord");
  const coordonnees = (
    <MemoireVisiteur>
      <PageVisiteur lang="fr">
        <form className="mod-form"><input name="email" /></form>
      </PageVisiteur>
    </MemoireVisiteur>
  );
  vue.rerender(coordonnees);
  expect(screen.getByRole("main")).toBe(debut);
  fireEvent.input(screen.getByRole("textbox"), { target: { value: "visite@example.com" } });
  vue.rerender(<MemoireVisiteur><ErreurModule error={null} retry={() => {}} /></MemoireVisiteur>);
  vue.rerender(coordonnees);
  expect(screen.getByRole("textbox")).toHaveValue("visite@example.com");
});

it("ne recopie pas les coordonnées si l'adresse passe à une autre cave avant le démontage", () => {
  history.replaceState(null, "", "/r/cave-a?etape=coord");
  const page = (
    <MemoireVisiteur>
      <PageVisiteur lang="fr">
        <form className="mod-form"><input name="email" /></form>
      </PageVisiteur>
    </MemoireVisiteur>
  );
  const vue = render(page);
  fireEvent.input(screen.getByRole("textbox"), { target: { value: "visite@example.com" } });
  history.pushState(null, "", "/r/cave-b?etape=coord");
  vue.rerender(<MemoireVisiteur><ErreurModule error={null} retry={() => {}} /></MemoireVisiteur>);
  vue.rerender(page);
  expect(screen.getByRole("textbox")).toHaveValue("");
});

it("reprend la couleur de la cave et son encre contrastée", () => {
  const style = { "--mod": "#580021", "--mod-ink": "#ffffff" } as React.CSSProperties;
  const vue = render(<MemoireVisiteur><PageVisiteur lang="fr" style={style} /></MemoireVisiteur>);
  vue.rerender(<MemoireVisiteur><ErreurModule error={null} retry={() => {}} /></MemoireVisiteur>);
  expect(screen.getByRole("button")).toHaveStyle({ backgroundColor: "#580021", color: "#ffffff" });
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
  vue.rerender(<MemoireVisiteur><ErreurModule error={null} retry={() => {}} /></MemoireVisiteur>);
  expect(screen.getByRole("button", { name: "Erneut versuchen" })).toBeVisible();
  vue.rerender(page("nouveau"));
  expect(screen.getByRole("textbox")).toHaveValue("test@example.com");
  expect(vue.container.querySelector("[name=jeton]")).toHaveValue("nouveau");
  expect(location.search).toBe("?etape=coord");
});
