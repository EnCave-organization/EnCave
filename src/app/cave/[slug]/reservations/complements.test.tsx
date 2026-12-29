import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import PageNouvelleReservation from "./nouvelle/page";
import { ChiffrerPrix } from "./[id]/chiffrer-prix";
import { prixDevis, retardDemande } from "@/domaine/reservations/regles";

vi.mock("../donnees", () => ({ caveOu404: () => ({id:"A", acces:{membreId:"m"}}) }));
vi.mock("@/db/reservations", () => ({ lireVisiteur: vi.fn() }));
vi.mock("@/db/demandes", () => ({
  lireDemande: (cave: string, id: string) => cave === "A" && id === "ici" ? {
    expediteurNom:"Anna", expediteurContact:"anna@example.ch", langue:"de", adultes:5, enfants:2,
    offreId:"visite", date:"2027-02-03", heure:"15:00",
  } : null,
}));
vi.mock("./actions", () => ({ enregistrer: vi.fn(), chercherVisiteur: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("./saisie-donnees", () => ({
  donneesSaisie: (_: unknown, choix: {offreId?:string; date?:string}) => ({
    offres:["defaut","visite"].map(id=>({id,titre:id,options:[],manques:{},personnesMin:1,personnesMax:12,modePrix:"gratuit"})),
    offreId:choix.offreId ?? "defaut", date:choix.date ?? "2027-01-01", aujourdhui:"2027-01-01",
    jours:[], ouverts:[], creneaux:["10:00","15:00"].map(heure=>({heure,etat:"ouvert",restantes:10})),
  }),
}));

it.each(["ici","autre-cave"])("préremplit seulement une demande lue dans la cave : %s",async demande=>{
  render(await PageNouvelleReservation({params:Promise.resolve({slug:"a"}), searchParams:Promise.resolve({demande,o:"visite",d:"2027-02-03",h:"15:00"})}));
  const valeurs = new FormData(screen.getByRole("form") as HTMLFormElement);
  const ici = demande === "ici";
  expect(Object.fromEntries(valeurs)).toMatchObject(ici
    ? {nom:"Anna",contact:"anna@example.ch",langue:"de",adultes:"5",enfants:"2",offre:"visite",date:"2027-02-03",heure:"15:00"}
    : {nom:"",contact:"",langue:"fr",adultes:"2",enfants:"0",offre:"defaut",date:"2027-01-01",heure:"10:00"});
});

it("valide le prix et montre le devis allemand avec les options",()=>{
  render(<form><ChiffrerPrix personnes={3} depart={null} options={[{nom:"Planchette",quantite:1,prixCentimes:1800}]}
    apercu={{langue:"de",cave:{nom:"Cave",telephone:null,signature:"",email:true},offreTitre:null,typeOffre:"groupe",
      date:"2027-02-03",heure:"15:00",lieu:"Fully",numero:1111,nom:"Anna",lien:"https://example.invalid/v"}} /></form>);
  const bouton = screen.getByRole("button",{name:"Envoyer le prix au visiteur"});
  const saisir = (value:string) => fireEvent.change(screen.getByRole("textbox"),{target:{value}});
  for (const texte of ["0","-5","abc","100000.01","1e3","2.001"]) {
    saisir(texte);
    expect(bouton).toBeDisabled();
    expect(prixDevis(texte)).toBeNull();
  }
  saisir("25,00");
  expect(bouton).toBeEnabled();
  expect(screen.getByText(/pro Person.*93.*insgesamt/)).toBeVisible();
  expect(prixDevis("100000")).toBe(10_000_000);
});

it("écrit le retard en jours après 48 heures",()=>{
  expect(retardDemande(404)).toBe("En retard de 17 jours");
  expect(retardDemande(48)).toBe("Délai dépassé depuis 48 h");
});
