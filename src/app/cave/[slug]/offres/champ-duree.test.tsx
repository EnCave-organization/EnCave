import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DUREES_RACCOURCIS, DUREE_OFFRE } from "@/domaine/offres/choix";
import { ChampDuree } from "./champ-duree";

afterEach(cleanup);

describe("3.2 : la durée se saisit en minutes", () => {
  it("un champ numérique en minutes : 75 est possible, la valeur part sous le nom « duree »", () => {
    render(<ChampDuree defaut={60} />);
    const champ = screen.getByLabelText("Durée (en minutes)") as HTMLInputElement;
    expect(champ.type).toBe("number");
    expect(champ.name).toBe("duree");
    expect(champ.min).toBe(String(DUREE_OFFRE.min));
    expect(champ.max).toBe(String(DUREE_OFFRE.max));
    expect(champ.value).toBe("60");
    fireEvent.change(champ, { target: { value: "75" } });
    expect(champ.value).toBe("75");
  });

  it("retour 3.2 : quatre raccourcis au plus (pas de mur de badges) ; le champ se vide à la main pour « variable »", () => {
    render(<ChampDuree defaut={60} />);
    const champ = screen.getByLabelText("Durée (en minutes)") as HTMLInputElement;
    expect(DUREES_RACCOURCIS.length).toBeLessThanOrEqual(4);
    expect(screen.getAllByRole("button")).toHaveLength(DUREES_RACCOURCIS.length);
    fireEvent.click(screen.getByRole("button", { name: "1 h 30" }));
    expect(champ.value).toBe("90");
    fireEvent.change(champ, { target: { value: "" } });
    expect(champ.value).toBe("");
  });

  it("une offre à durée variable arrive avec un champ vide", () => {
    render(<ChampDuree defaut={null} />);
    expect((screen.getByLabelText("Durée (en minutes)") as HTMLInputElement).value).toBe("");
  });

  it("le message du serveur s'affiche sous le champ", () => {
    render(<ChampDuree defaut={60} erreur="Écris la durée en minutes." />);
    expect(screen.getByText("Écris la durée en minutes.")).toBeTruthy();
  });
});
