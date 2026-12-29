import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";
import { DISPONIBILITES_VIDES } from "@/domaine/calendrier/regles";
import { Saisie } from "./saisie";
import { FormulaireAnnulation } from "./[id]/annuler/formulaire";
import type { DonneesSaisie, OffreSaisie } from "./saisie-donnees";

vi.mock("./actions", () => ({ enregistrer: vi.fn(async () => ({})), modifier: vi.fn(), annuler: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
const offre: OffreSaisie = { id: "a", titre: "Visite", modePrix: "par_personne", prixCentimes: 2500, prixEnfantCentimes: 0,
  personnesMin: 1, personnesMax: 12, surDemande: false, mode: "dates", options: [{id:"p", nom:"Planchette", prixCentimes:1800}], manques:{} };
const date = "2027-01-09";
const offres = [offre, {...offre,id:"b",titre:"Dégustation"}, {...offre,id:"c",titre:"Repas"}];
const donnees: DonneesSaisie = {
  offres, offreId:"a", date, aujourdhui:"2026-12-24", horizon:"2027-02-01",
  creneaux:[{heure:"15:00",restantes:12,capacite:12,etat:"ouvert"}],
  calendrier: {
    ctx:{maintenant:new Date("2026-12-24T08:00Z"),dureeParDefautMinutes:60},
    offres:offres.map(o=>({id:o.id,statut:"publiee",archiveeLe:null,personnesMax:12,dureeMinutes:60,delaiMinHeures:0,modeDisponibilite:"dates"})),
    dispo:{...DISPONIBILITES_VIDES, dates:[{offreId:"a",date,heure:"15:00"},{offreId:"b",date,heure:"08:00"},{offreId:"b",date,heure:"13:00"},{offreId:"b",date:"2027-01-10",heure:"13:00"},{offreId:"b",date:"2027-01-11",heure:"13:00"}],
      fermetures:[{id:"f",du:"2027-01-11",au:"2027-01-11",motif:"Repos"}]},
  },
};
const vue = <Saisie slug="cave" langueCave="fr" donnees={donnees} />;
it("garde le jour et prend sa première heure, puis demande le jour d’un événement sans date",()=>{
  render(vue);
  fireEvent.click(screen.getByLabelText("Dégustation"));
  expect(document.querySelector('[name=heure]')).toHaveValue("08:00");
  expect(document.querySelector('[name=date]')).toHaveValue(date);
  fireEvent.click(screen.getByLabelText("Repas"));
  expect(document.querySelector('[name=date]')).toHaveValue("");
  expect(screen.getByText("quel jour ?")).toBeVisible();
});
it("enchaîne offre puis jour sans attendre le réseau",()=>{
  render(vue);
  fireEvent.click(screen.getByLabelText("Dégustation"));
  fireEvent.click(screen.getByLabelText(/Dimanche 10\sjanvier/));
  expect(screen.getByLabelText("Dégustation")).toBeChecked();
  expect(document.querySelector('[name=date]')).toHaveValue("2027-01-10");
});
it("montre le mois et autorise une fermeture avec forçage explicite",()=>{
  render(vue);
  expect(screen.getByLabelText(/Samedi 9\sjanvier/)).toBeChecked();
  fireEvent.click(screen.getByLabelText("Dégustation"));
  fireEvent.click(screen.getByText("Autre date"));
  fireEvent.click(document.querySelector('[data-date="2027-01-11"]')!);
  expect(screen.getByLabelText("Inscrire quand même")).not.toBeChecked();
});
it("reprend la version et les options, borne la quantité et recalcule le total",()=>{
  render(<Saisie slug="cave" langueCave="fr" donnees={donnees} edition={{id:"1",nom:"Anna",heure:"15:00",adultes:3,enfants:0,remarques:"",version:"v1",options:[{nom:"Planchette",prixCentimes:1800,quantite:1}],prixDevisCentimes:null}} />);
  expect(document.querySelector('[name=version]')).toHaveValue("v1");
  expect(screen.getByText(/93\s*CHF/)).toBeVisible();
  fireEvent.change(screen.getByLabelText("Quantité : Planchette"),{target:{value:"9"}});
  expect(screen.getByText(/129\s*CHF/)).toBeVisible();
});
it("ne promet aucun envoi par téléphone",()=>{
  render(<FormulaireAnnulation slug="cave" id="1" version="v" motifs={["Météo"]} refus={false} prevenu="" telephone="0791234567" retour="/" />);
  expect(screen.getByRole("link",{name:/079/})).toHaveAttribute("href","tel:0791234567");
  expect(screen.getByRole("button",{name:"Annuler la réservation"})).toBeVisible();
});
it("exige une confirmation pour une visite passée",()=>{
  render(<Saisie slug="cave" langueCave="fr" donnees={{...donnees,date:"2026-12-24",creneaux:[{...donnees.creneaux[0],heure:"08:00",etat:"passe"}]}} />);
  expect(screen.getByLabelText(/Cette visite est dans le passé/)).not.toBeChecked();
  expect(screen.getByRole("button",{name:"Enregistrer"})).toBeDisabled();
});
it("annonce l’enregistrement en cours",async()=>{
  const { enregistrer } = await import("./actions");
  let terminer!: () => void;
  vi.mocked(enregistrer).mockImplementationOnce(() => new Promise(resolve => { terminer = () => resolve({}); }));
  render(vue);
  fireEvent.submit(screen.getByRole("form"));
  expect(await screen.findByText("Enregistrement…")).toBeDisabled();
  terminer();
  await screen.findByText("Enregistrer");
});
it("laisse le POST sans cookie atteindre le contrôle de session de l’action",()=>{
  const res=proxy(new NextRequest("http://localhost/cave/test/reservations/nouvelle",{method:"POST",headers:{"next-action":"id"}}));
  expect(res.headers.get("location")).toBeNull();
});

it("retrouve le brouillon de cet onglet après reconnexion, sans conserver le forçage", async () => {
  sessionStorage.setItem("reservation:membre:cle", JSON.stringify({le:Date.now(), valeurs:{nom:"Alice",adultes:"4",contact:"0790000002",remarques:"Terrasse",forcer:"oui"}}));
  render(<Saisie slug="cave" langueCave="fr" donnees={donnees} membre="membre" reprise="cle" />);
  expect(await screen.findByDisplayValue("Alice")).toBeVisible();
  expect(screen.getByLabelText("Combien (adultes)")).toHaveValue("4");
  expect(screen.getByLabelText("Remarque (facultatif)")).toHaveValue("Terrasse");
  expect(sessionStorage.getItem("reservation:membre:cle")).toBeNull();
});

it("ne promet une confirmation que si l’e-mail peut partir", () => {
  const { rerender } = render(<Saisie slug="cave" langueCave="fr" donnees={{...donnees, envoiEmail:true}} />);
  fireEvent.change(screen.getByLabelText("Téléphone, e-mail ou les deux"), {target:{value:"anna@example.ch"}});
  expect(screen.getByText("Enregistrer et confirmer")).toBeVisible();
  rerender(vue);
  expect(screen.queryByText("Enregistrer et confirmer")).toBeNull();
  fireEvent.change(screen.getByLabelText("Téléphone, e-mail ou les deux"), {target:{value:"079 000 00 02"}});
  expect(screen.getByRole("link")).toHaveAttribute("href", "tel:+41790000002");
});

it("garde le prix réservé pour une remarque et annonce le nouveau total avec l’acompte", () => {
  render(<Saisie slug="cave" langueCave="fr" donnees={donnees} edition={{
    id:"1",nom:"Anna",date,heure:"15:00",adultes:2,enfants:0,remarques:"",version:"v1",
    options:[{nom:"Planchette",prixCentimes:1800,quantite:2}],prixDevisCentimes:null,montantCentimes:7600,paye:2600,
  }} />);
  expect(screen.getByText(/76\s*CHF/)).toBeVisible();
  fireEvent.click(screen.getByLabelText("Un de plus (adultes)"));
  expect(screen.getByText(/total passe de 76\s*CHF à 111\s*CHF/)).toBeVisible();
  expect(screen.getByText(/26\s*CHF déjà payés en ligne/)).toBeVisible();
});

it("après un remboursement, ne réclame pas le solde : il est à vérifier (D-157)", () => {
  render(<Saisie slug="cave" langueCave="fr" donnees={donnees} edition={{
    id:"1",nom:"Anna",date,heure:"15:00",adultes:2,enfants:0,remarques:"",version:"v1",
    options:[{nom:"Planchette",prixCentimes:1800,quantite:2}],prixDevisCentimes:null,montantCentimes:7600,paye:6600,rembourse:1000,
  }} />);
  fireEvent.click(screen.getByLabelText("Un de plus (adultes)"));
  expect(screen.getByText(/66\s*CHF déjà payés en ligne, 10\s*CHF remboursés déduits\. Solde à vérifier\./)).toBeVisible();
  expect(screen.queryByText(/se règle sur place/)).toBeNull();
});

it("tout remboursé : le dit aussi, et le solde reste à vérifier", () => {
  render(<Saisie slug="cave" langueCave="fr" donnees={donnees} edition={{
    id:"1",nom:"Anna",date,heure:"15:00",adultes:2,enfants:0,remarques:"",version:"v1",
    options:[{nom:"Planchette",prixCentimes:1800,quantite:2}],prixDevisCentimes:null,montantCentimes:7600,paye:0,rembourse:7600,
  }} />);
  fireEvent.click(screen.getByLabelText("Un de plus (adultes)"));
  expect(screen.getByText(/0\s*CHF déjà payés en ligne, 76\s*CHF remboursés déduits\. Solde à vérifier\./)).toBeVisible();
});

it("une seule confirmation pour la fermeture et les places manquantes", () => {
  render(<Saisie slug="cave" langueCave="fr" donnees={{...donnees,creneaux:[{...donnees.creneaux[0],etat:"ferme"}]}} />);
  fireEvent.change(screen.getByLabelText("Combien (adultes)"), {target:{value:"30"}});
  expect(screen.getByText(/fermée/)).toBeVisible();
  expect(screen.getByText(/Il reste 12 places.*30/)).toBeVisible();
  fireEvent.click(screen.getByLabelText("Inscrire quand même"));
  expect(screen.getByText("Enregistrer")).toBeEnabled();
});

it("un refus garde le nom, la remarque et le canal", async () => {
  const { enregistrer } = await import("./actions");
  vi.mocked(enregistrer).mockResolvedValueOnce({erreur:"Refus"});
  render(vue);
  fireEvent.change(screen.getByLabelText("Nom"), {target:{value:"Anna"}});
  fireEvent.change(screen.getByLabelText("Remarque (facultatif)"), {target:{value:"Terrasse"}});
  fireEvent.click(screen.getByLabelText("Sur place"));
  fireEvent.submit(screen.getByRole("form"));
  await screen.findByText("Refus");
  expect(screen.getByDisplayValue("Anna")).toBeVisible();
  expect(screen.getByDisplayValue("Terrasse")).toBeVisible();
  expect(screen.getByLabelText("Sur place")).toBeChecked();
});
