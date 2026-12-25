// Relie les données, le temps, la scène et les listes.
import { MIN, preparer, etatA, livraisons, parJour, prochaineActivite } from "./simulation.js";

const $ = (id) => document.getElementById(id);
const lire = async (adresse) => {
  const r = await fetch(adresse, { cache: "no-store" });
  if (!r.ok) throw new Error(`${adresse} : ${r.status}`);
  return r.json();
};
const el = (nom, texte, props = {}) => Object.assign(document.createElement(nom), { textContent: texte ?? "" }, props);

const projet = await lire("projet.json");
document.title = $("titre").textContent = projet.titre;
document.documentElement.style.setProperty("--marque", projet.couleurs.marque);

const heureLocale = new Intl.DateTimeFormat("fr-CH", { timeZone: projet.fuseau, hour: "2-digit", minute: "2-digit" });
const nomDuJour = new Intl.DateTimeFormat("fr-CH", { timeZone: projet.fuseau, weekday: "long", day: "numeric", month: "long" });
const morceaux = new Intl.DateTimeFormat("en-GB", { timeZone: projet.fuseau, hour: "numeric", minute: "numeric", hourCycle: "h23" });
const heureDecimale = (t) => {
  const p = Object.fromEntries(morceaux.formatToParts(t).map((x) => [x.type, Number(x.value)]));
  return p.hour + p.minute / 60;
};

const agents = new Map(projet.equipe.map((a) => [a.id, a]));
const connues = (d, limite) => preparer(d.activites.filter((a) => agents.has(a.agent)), limite);

let journees = []; // { titre, note, activites, debut, fin }
let journee, t = 0, enLecture = true, vitesse = Number($("vitesse").value), choisi = null, scene = null, enDirect = false;
let derniereCle = "";

const DIRECT = "direct", FRAICHEUR = 15 * MIN;

function bornes(activites, releve) {
  const fin = Math.max(...activites.map((a) => Math.min(a.t1, releve ?? Infinity)).filter(Number.isFinite));
  return { debut: activites[0].t0 - 2 * MIN, fin: Math.max(fin + 4 * MIN, activites[0].t0 + 10 * MIN) };
}

function journeesDe(donnees) {
  const releve = Date.parse(donnees.releveLe);
  const note = `Rejoué depuis ${donnees.source}, relevé le ${nomDuJour.format(releve)} à ${heureLocale.format(releve)}. ` +
    "La fin de chaque tâche est exacte. Son début est estimé, sauf pour les tests.";
  return [...parJour(connues(donnees, releve + (projet.direct ? FRAICHEUR : 0)), projet.fuseau)].reverse().map(([cle, activites]) => ({
    cle, titre: nomDuJour.format(activites[0].t0), note, activites, ...bornes(activites, releve) }));
}

async function charger() {
  const donnees = await lire(projet.direct ?? "donnees/activite.json");
  const exemples = await Promise.all((projet.exemples ?? []).map(async (e) => {
    const activites = connues(await lire(e.fichier));
    return activites.length && { cle: e.fichier, titre: e.titre, exemple: true, activites, ...bornes(activites),
      note: "Exemple inventé, d'après le déroulé normal d'une mission. Ce n'est pas une vraie journée." };
  }));
  const frais = projet.direct && Date.now() - Date.parse(donnees.releveLe) < FRAICHEUR;
  const vraies = journeesDe(donnees);
  const direct = frais && vraies[0] ? [{ ...vraies[0], cle: DIRECT, titre: "En direct" }] : [];
  journees = [...direct, ...vraies, ...exemples.filter(Boolean)];
  const garde = $("jour").value;
  $("jour").replaceChildren(...journees.map((j) => new Option(j.titre, j.cle)));
  if (journees.some((j) => j.cle === garde)) $("jour").value = garde;
}

function ouvrirJournee() {
  journee = journees.find((j) => j.cle === $("jour").value) ?? journees[0];
  enDirect = journee.cle === DIRECT;
  t = enDirect ? Date.now() : journee.debut;
  $("temps").min = journee.debut;
  $("temps").max = journee.fin;
  $("temps").disabled = enDirect;
  $("lecture").disabled = enDirect;
  $("reperes").replaceChildren(...journee.activites.filter((a) => a.livree).map((a) => {
    const i = el("i");
    i.style.left = `${((a.livree - journee.debut) / (journee.fin - journee.debut)) * 100}%`;
    return i;
  }));
  $("note").textContent = journee.note;
  afficher(true);
}

function afficher(sauter) {
  const etat = etatA(journee.activites, t);
  $("heure").textContent = heureLocale.format(t);
  $("temps").value = t;
  $("temps").setAttribute("aria-valuetext", heureLocale.format(t));
  scene?.eclairer(heureDecimale(t));

  const livrees = livraisons(journee.activites, t).length;
  const cle = [journee.cle, choisi, livrees, ...[...etat].map(([id, e]) => `${id}:${e.activite.id}:${e.enParallele}`)].join("|");
  if (cle === derniereCle && !sauter) return;
  derniereCle = cle;
  scene?.majEtat(etat, { sauter });
  scene?.livrees(livrees);
  const n = etat.size;
  $("resume").textContent = `${n === 0 ? "Personne au travail" : n === 1 ? "1 agent au travail" : `${n} agents au travail`}, ` +
    (livrees === 0 ? "rien de livré encore" : `${livrees} ${livrees > 1 ? "livraisons" : "livraison"}`);
  afficherEquipe(etat);
  if (!$("journal").hidden) afficherJournal();
}

// Les lignes sont créées une fois : les redessiner ferait perdre le focus du clavier.
const lignes = new Map(projet.equipe.map((a) => {
  const li = el("li"), bouton = el("button", "", { type: "button" }), statut = el("span"), fiche = el("dl", "", { hidden: true });
  li.style.setProperty("--agent", a.couleur);
  bouton.append(el("b", a.nom), statut);
  bouton.addEventListener("click", () => choisir(choisi === a.id ? null : a.id));
  li.append(bouton, fiche);
  $("equipe").append(li);
  return [a.id, { li, bouton, statut, fiche }];
}));

function afficherEquipe(etat) {
  for (const [id, l] of lignes) {
    const e = etat.get(id), agent = agents.get(id), jour = journee.activites.filter((a) => a.agent === id);
    l.li.className = e ? "occupe" : "";
    const autres = e?.enParallele ? `, et ${e.enParallele} en parallèle` : "";
    l.statut.textContent = e ? e.activite.court + autres : jour.length ? `En pause · ${projet.salles.pause}` : "Aucune trace ce jour-là";
    l.bouton.setAttribute("aria-expanded", id === choisi);
    l.fiche.hidden = id !== choisi;
    if (id !== choisi) continue;
    const ligne = (titre, ...contenu) => { const dd = el("dd"); dd.append(...contenu); return [el("dt", titre), dd]; };
    l.fiche.replaceChildren(
      ...ligne("Son métier", agent.role),
      ...ligne("Son modèle prévu", agent.modele),
      ...(e ? ligne("En ce moment", ...lien(e.activite), el("br"), e.activite.detail) : []),
      ...ligne("Sur la journée", `${jour.length} ${jour.length > 1 ? "tâches" : "tâche"}`));
  }
}

// Une adresse venue des données n'est suivie que si c'est du https.
const lien = (a) => {
  const texte = a.pr ? `#${a.pr} ${a.titre}` : a.titre;
  return a.lien?.startsWith("https://") ? [el("a", texte, { href: a.lien, target: "_blank", rel: "noopener" })] : [texte];
};

function afficherJournal() {
  const faits = journee.activites.flatMap((a) => {
    const quand = a.livree ?? a.t1;
    return a.fin && !a.suite && quand <= t ? [{ a, quand }] : [];
  }).sort((x, y) => y.quand - x.quand);
  $("journal").replaceChildren(...(faits.length ? faits.map(({ a, quand }) => {
    const li = el("li"), quoi = el("div"), ou = el("span");
    quoi.append(el("b", agents.get(a.agent).nom), ` · ${a.detail}`);
    ou.append(...lien(a));
    li.append(el("time", heureLocale.format(quand)), quoi, ou);
    return li;
  }) : [el("li", "La journée commence. Les tâches terminées s'ajoutent ici.", { className: "vide" })]));
}

function choisir(id) {
  choisi = id;
  scene?.choisir(id);
  if (id) ouvrirOnglet("equipe");
  afficher(false);
  if (id && matchMedia("(min-width: 761px)").matches) lignes.get(id).li.scrollIntoView({ block: "nearest" });
}

function ouvrirOnglet(nom) {
  for (const n of ["equipe", "journal"]) {
    $(n).hidden = n !== nom;
    $(`onglet-${n}`).setAttribute("aria-selected", n === nom);
    $(`onglet-${n}`).tabIndex = n === nom ? 0 : -1;
  }
  if (nom === "journal") afficherJournal();
}
for (const [n, autre] of [["equipe", "journal"], ["journal", "equipe"]]) {
  $(`onglet-${n}`).addEventListener("click", () => ouvrirOnglet(n));
  $(`onglet-${n}`).addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { ouvrirOnglet(autre); $(`onglet-${autre}`).focus(); }
  });
}

function lecture(v) {
  enLecture = v;
  $("lecture").setAttribute("aria-label", v ? "Mettre en pause" : "Lire");
  $("lecture").querySelector("path").setAttribute("d", v ? "M6 4.5h4.5v15H6zM13.5 4.5H18v15h-4.5z" : "M7 4.5v15l13-7.5z");
}
$("lecture").addEventListener("click", () => {
  if (!enLecture && t >= journee.fin) { t = journee.debut; afficher(true); }
  lecture(!enLecture);
});
$("temps").addEventListener("input", (e) => { t = Number(e.target.value); afficher(true); });
$("jour").addEventListener("change", () => { ouvrirJournee(); lecture(true); });
$("vitesse").addEventListener("change", (e) => { vitesse = Number(e.target.value); scene?.allure(Math.max(1, vitesse / 3)); });
$("vue").addEventListener("click", () => { choisir(null); scene?.vueEntiere(); });

try {
  await charger();
  if (!journees.length) throw new Error("Aucune activité ne correspond à l'équipe de projet.json.");
  const [{ creerScene }] = await Promise.all([import("./scene.js"), document.fonts.load("700 84px Archivo").catch(() => {})]);
  scene = creerScene($("scene"), projet, { surChoix: choisir });
} catch (erreur) {
  console.error(erreur);
  if (!journees.length) { $("resume").textContent = "Aucune activité à montrer pour cette équipe."; throw erreur; }
  $("panne").hidden = false;
  $("vue").hidden = true;
}
ouvrirJournee();
lecture(!matchMedia("(prefers-reduced-motion: reduce)").matches);

let avant = performance.now(), dernierRendu = 0;
function boucle(maintenant) {
  requestAnimationFrame(boucle);
  const dt = Math.min(0.1, (maintenant - avant) / 1000);
  avant = maintenant;
  if (enDirect) { t = Date.now(); afficher(false); }
  else if (enLecture) {
    t += dt * vitesse * MIN;
    // Personne au travail pendant plus de cinq minutes : on saute à la prochaine tâche.
    const suite = prochaineActivite(journee.activites, t);
    if (suite && suite - t > 5 * MIN && etatA(journee.activites, t).size === 0) t = suite - MIN;
    if (t >= journee.fin) { t = journee.fin; lecture(false); }
    afficher(false);
  }
  // À l'arrêt, 30 images par seconde suffisent.
  if (!enLecture && maintenant - dernierRendu < 32) return;
  const pas = Math.min(0.1, (maintenant - dernierRendu) / 1000);
  dernierRendu = maintenant;
  scene?.animer(pas, maintenant / 1000);
}
requestAnimationFrame(boucle);

if (projet.direct) setInterval(async () => {
  try {
    await charger();
    const j = journees.find((x) => x.cle === journee.cle);
    if (j) { journee = j; $("temps").max = j.fin; afficher(false); } else ouvrirJournee();
  } catch (erreur) { console.error(erreur); $("note").textContent = "La mise à jour en direct est interrompue. Nouvel essai dans 20 secondes."; }
}, 20_000);
