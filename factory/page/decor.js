// Le décor : dalle, murs, meubles, vignes et montagnes.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { ETAGE, SALLES, TABLES_PAUSE } from "./plan.js";

const cache = new Map();
const mat = (couleur, plus = {}) => {
  const cle = couleur + JSON.stringify(plus);
  if (!cache.has(cle)) cache.set(cle, new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.85, ...plus }));
  return cache.get(cle);
};
const VERRE = mat("#cfe6ea", { transparent: true, opacity: 0.2, roughness: 0.1, depthWrite: false });
const BOIS = "#c89a68", BOIS_FONCE = "#7d5535", BLANC = "#f4efe7", METAL = "#5d6670";

export function creerDecor(scene, projet, places) {
  const lumineux = []; // matières dont l'éclat dépend de l'heure
  const ecrans = new Map(); // écran de chaque agent
  const poser = (geo, m, x, y, z, ombre = true) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = ombre && m !== VERRE;
    o.receiveShadow = m !== VERRE;
    scene.add(o);
    return o;
  };
  const bloc = (l, h, p, couleur, x, y, z, r = 0.05) =>
    poser(new RoundedBoxGeometry(l, h, p, 2, Math.min(r, l / 2.1, h / 2.1, p / 2.1)), typeof couleur === "string" ? mat(couleur) : couleur, x, y + h / 2, z);
  const rond = (r, h, couleur, x, y, z, r2 = r) => poser(new THREE.CylinderGeometry(r, r2, h, 28), mat(couleur), x, y + h / 2, z);
  const plante = (x, z, t = 1) => {
    rond(0.24 * t, 0.4 * t, "#c56b45", x, 0, z, 0.17 * t);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05, f = poser(new THREE.SphereGeometry(0.26 * t, 10, 8), mat(i % 2 ? "#4f7f46" : "#6b9a4e"),
        x + Math.cos(a) * 0.18 * t, (0.65 + (i % 3) * 0.2) * t, z + Math.sin(a) * 0.18 * t);
      f.scale.set(0.8, 1.3, 0.8);
    }
  };

  // Dalle et sols
  const L = ETAGE.x1 - ETAGE.x0, P = ETAGE.z1 - ETAGE.z0;
  bloc(L + 0.8, 0.9, P + 0.8, "#8d8279", 0, -0.96, 0, 0.12);
  bloc(L + 0.4, 0.08, P + 0.4, "#ece2d3", 0, -0.08, 0, 0.03);
  for (const [cle, s] of Object.entries(SALLES)) {
    const sol = poser(new THREE.PlaneGeometry(s.l, s.p), mat(s.sol), s.x, 0.012, s.z, false);
    sol.rotation.x = -Math.PI / 2;
    ecrireAuSol(scene, projet.salles[cle], s.texte, cle);
  }

  // Murs du fond et de gauche, avec leurs fenêtres
  const H = 3;
  const fenetre = new THREE.MeshStandardMaterial({ color: "#bfe0ee", emissive: "#ffd48a", emissiveIntensity: 0, roughness: 0.2 });
  const mur = (long, x, z, tourne, vides) => {
    const g = new THREE.Group();
    const piece = (l, h, dx, y, m = mat(BLANC), p = 0.22) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), m);
      o.position.set(dx, y + h / 2, 0);
      o.castShadow = o.receiveShadow = true;
      g.add(o);
    };
    piece(long, 1, 0, 0);
    piece(long, 0.45, 0, H - 0.45);
    let debut = -long / 2;
    for (const [c, l] of vides) {
      piece(c - l / 2 - debut, H - 1.45, (debut + c - l / 2) / 2, 1);
      piece(l, H - 1.45, c, 1, fenetre, 0.06);
      piece(0.07, H - 1.45, c, 1);
      debut = c + l / 2;
    }
    piece(long / 2 - debut, H - 1.45, (debut + long / 2) / 2, 1);
    g.position.set(x, 0, z);
    if (tourne) g.rotation.y = Math.PI / 2;
    scene.add(g);
  };
  mur(L + 0.4, 0, ETAGE.z0 - 0.1, false, [[-11, 3.6], [-3.1, 6]]);
  mur(P + 0.4, ETAGE.x0 - 0.1, 0, true, [[-7.2, 3.6], [-0.6, 4.4], [6.4, 3.6]]);

  // Cloisons vitrées
  const cloison = (x, z, l, p) => {
    bloc(l, 0.1, p, METAL, x, 0, z, 0.02);
    poser(new THREE.BoxGeometry(Math.max(l - 0.04, 0.05), 2, Math.max(p - 0.04, 0.05)), VERRE, x, 1.1, z);
    bloc(l, 0.06, p, METAL, x, 2.1, z, 0.02);
  };
  for (const x of [-8, 1.75, 7.25]) cloison(x, -7, 0.09, 5.9);
  for (const [x, l] of [[-12, 4], [-3.9, 8], [2.6, 1.6], [6.3, 1.9]]) cloison(x, -4.05, l, 0.09);

  // Un poste de travail : plateau, pieds, portable, siège
  for (const agent of projet.equipe) {
    const pl = places.get(agent.id).travail;
    if (!pl.bureau) continue;
    const [x, z] = pl.bureau;
    bloc(2.1, 0.09, 1, BOIS, x, 0.72, z);
    for (const dx of [-0.92, 0.92]) bloc(0.08, 0.72, 0.8, METAL, x + dx, 0, z, 0.02);
    const ecran = new THREE.MeshStandardMaterial({ color: agent.couleur, emissive: agent.couleur, emissiveIntensity: 0, roughness: 0.5 });
    ecrans.set(agent.id, ecran);
    bloc(0.72, 0.04, 0.46, "#33363b", x, 0.81, z - 0.1, 0.015);
    const capot = bloc(0.72, 0.48, 0.035, "#cfd3d6", x, 0.84, z + 0.17, 0.015);
    capot.rotation.x = 0.22;
    const pastille = poser(new THREE.CircleGeometry(0.11, 24), ecran, x, 1.09, z + 0.2, false);
    pastille.rotation.x = 0.22;
    rond(0.06, 0.13, agent.couleur, x + 0.72, 0.81, z + 0.1);
    bloc(0.4, 0.03, 0.3, "#fbf8f2", x - 0.68, 0.81, z, 0.01);
    chaise(x, pl.z - 0.02, 0, agent.couleur);
  }
  function chaise(x, z, angle, couleur) {
    rond(0.28, 0.05, METAL, x, 0, z);
    rond(0.04, 0.34, METAL, x, 0.04, z);
    bloc(0.56, 0.09, 0.54, couleur, x, 0.36, z);
    const s = angle ? 1 : -1;
    bloc(0.54, 0.56, 0.08, couleur, x, 0.52, z + s * 0.31);
  }

  // Direction
  bloc(2.6, 2, 0.4, BOIS_FONCE, -12.3, 0, -9.65);
  for (let i = 0; i < 24; i++) bloc(0.13, 0.42, 0.24, ["#8a1c2c", "#e0b84f", "#48636b", "#e9dcc6"][i % 4], -13.4 + (i % 12) * 0.2, 0.35 + Math.floor(i / 12) * 0.72, -9.4, 0.01);
  plante(-8.7, -9.3, 1.1);

  // Réunion : longue table, huit chaises, écran
  bloc(6.6, 0.12, 1.5, BOIS, -3.1, 0.7, -7, 0.06);
  for (const x of [-5.4, -0.8]) bloc(0.5, 0.7, 0.8, BOIS_FONCE, x, 0, -7);
  for (let i = 0; i < 4; i++) { chaise(-5.5 + i * 1.6, -8.27, 0, "#48636b"); chaise(-5.5 + i * 1.6, -5.73, 1, "#48636b"); }
  for (let i = 0; i < 4; i++) bloc(0.36, 0.02, 0.26, "#fbf8f2", -5.3 + i * 1.5, 0.82, -7 + (i % 2 ? 0.35 : -0.35), 0.005);

  // Machines : baies et voyants
  const voyants = [];
  for (let i = 0; i < 4; i++) {
    const x = 2.7 + i * 1.2;
    bloc(1, 2.3, 0.8, "#2b333b", x, 0, -9.3);
    for (let j = 0; j < 12; j++) {
      const v = new THREE.MeshBasicMaterial({ color: "#3c4a45" });
      voyants.push(v);
      poser(new THREE.BoxGeometry(0.62 - (j % 3) * 0.14, 0.05, 0.02), v, x - (j % 3) * 0.07, 0.35 + j * 0.155, -8.89, false);
    }
  }
  bloc(1.6, 0.85, 0.5, METAL, 4.5, 0, -7.5);

  // Quai : étagères des caisses livrées
  for (const x of [7.95, 13.6]) bloc(0.1, 2.75, 0.9, METAL, x, 0, -9.35, 0.02);
  for (const y of [0.1, 0.98, 1.86]) bloc(5.7, 0.07, 0.9, BOIS_FONCE, 10.78, y, -9.35, 0.02);

  // Contrôle : tableau des verdicts, bacs de séparation
  for (const x of [5.9, 9.1, 12.3]) { bloc(2.2, 0.42, 0.4, "#e9dfd0", x, 0, 2.35); for (let i = 0; i < 5; i++) { const f = poser(new THREE.SphereGeometry(0.25, 10, 8), mat(i % 2 ? "#5d8a4a" : "#77a356"), x - 0.8 + i * 0.4, 0.52, 2.35); f.scale.y = 1.1; } }

  // Carnotzet : bar, tonneaux, bouteilles, guirlande
  bloc(0.9, 1.05, 4.4, BOIS_FONCE, 12.6, 0, 6.6);
  bloc(1.1, 0.08, 4.6, BOIS, 12.6, 1.05, 6.6);
  for (let i = 0; i < 7; i++) { rond(0.075, 0.3, i % 3 ? "#2f4a33" : "#d9c27a", 12.75, 1.13, 4.9 + i * 0.5); rond(0.03, 0.14, i % 3 ? "#2f4a33" : "#d9c27a", 12.75, 1.43, 4.9 + i * 0.5); }
  for (const [x, z] of TABLES_PAUSE) tonneau(x, z);
  function tonneau(x, z) {
    const profil = [[0.36, 0], [0.44, 0.25], [0.46, 0.45], [0.44, 0.65], [0.36, 0.9]].map(([a, b]) => new THREE.Vector2(a, b));
    poser(new THREE.LatheGeometry(profil, 26), mat("#a06a3d", { side: THREE.DoubleSide }), x, 0, z);
    for (const y of [0.2, 0.7]) rond(0.455, 0.06, "#3d3a38", x, y, z);
    rond(0.6, 0.06, BOIS, x, 0.9, z);
    rond(0.07, 0.3, "#2f4a33", x, 0.96, z);
  }
  const ampoule = new THREE.MeshStandardMaterial({ color: "#ffe7b0", emissive: "#ffc766", emissiveIntensity: 0.4 });
  lumineux.push({ m: ampoule, jour: 0.5, nuit: 2.6 });
  for (const x of [4.7, 13.5]) for (const z of [3.7, 9.5]) rond(0.05, 2.5, BOIS_FONCE, x, 0, z);
  for (const z of [3.7, 9.5]) for (let i = 1; i < 10; i++) poser(new THREE.SphereGeometry(0.085, 10, 8), ampoule, 4.7 + i * 0.88, 2.42 - Math.sin((i / 10) * Math.PI) * 0.5, z, false);
  for (const z of [3.7, 9.5]) {
    const fil = Array.from({ length: 11 }, (_, i) => new THREE.Vector3(4.7 + i * 0.88, 2.5 - Math.sin((i / 10) * Math.PI) * 0.5, z));
    poser(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fil), 40, 0.02, 5), mat("#3d3a38"), 0, 0, 0, false);
  }

  for (const [x, z, t] of [[-13.3, 3.4, 1.3], [-13.3, 9.2, 1.1], [2.4, 9.2, 1.2], [2.3, -1.6, 1]]) plante(x, z, t);
  lumineux.push({ m: fenetre, jour: 0, nuit: 0.55 });

  paysage(scene);
  return { lumineux, ecrans, voyants, caisses: creerCaisses(scene, projet) };
}

function ecrireAuSol(scene, texte, [x, z], cle) {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 128;
  const k = c.getContext("2d");
  k.font = "700 84px Archivo, sans-serif";
  k.textAlign = "center"; k.textBaseline = "middle";
  k.fillStyle = cle === "plateau" || cle === "quai" || cle === "controle" ? "#3a2c1e" : "#fff6e6";
  k.fillText(texte, 512, 68, 1000);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.7), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.85, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.03, z);
  scene.add(m);
}

export const CAISSES_MAX = 36;
function creerCaisses(scene, projet) {
  const m = new THREE.InstancedMesh(new RoundedBoxGeometry(0.78, 0.36, 0.6, 2, 0.03), mat(projet.couleurs.caisse), CAISSES_MAX);
  const b = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.14, 0.01), mat(projet.couleurs.marque), CAISSES_MAX);
  const o = new THREE.Object3D();
  for (let i = 0; i < CAISSES_MAX; i++) {
    const etage = Math.floor(i / 12), rang = i % 6, dessus = Math.floor((i % 12) / 6);
    o.position.set(8.5 + rang * 0.91, 0.35 + etage * 0.88 + dessus * 0.37, -9.3);
    o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    o.position.z += 0.306; o.updateMatrix(); b.setMatrixAt(i, o.matrix);
  }
  m.castShadow = m.receiveShadow = true;
  m.count = b.count = 0;
  m.frustumCulled = b.frustumCulled = false;
  scene.add(m, b);
  return (n) => { m.count = b.count = Math.min(n, CAISSES_MAX); };
}

function paysage(scene) {
  const sol = new THREE.Mesh(new THREE.CircleGeometry(90, 64), mat("#93a25c"));
  sol.rotation.x = -Math.PI / 2;
  sol.position.y = -0.9;
  sol.receiveShadow = true;
  scene.add(sol);

  // Rangs de vigne autour de la dalle
  const pieds = [];
  for (let rang = 0; rang < 9; rang++) for (let i = -34; i <= 38; i++) {
    pieds.push([i * 0.66, 12.6 + rang * 1.9]);
    if (i > -17 && i < 17) pieds.push([16.6 + rang * 1.9, i * 0.66]);
  }
  const feuilles = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.44, 1), mat("#ffffff"), pieds.length);
  const troncs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.07, 0.6, 6), mat("#5b4030"), pieds.length);
  const o = new THREE.Object3D(), teinte = new THREE.Color();
  pieds.forEach(([x, z], i) => {
    const h = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    o.scale.set(0.95 + h * 0.2, 0.85 + h * 0.45, 0.95 + h * 0.2);
    o.position.set(x, -0.2, z); o.rotation.y = h * 6; o.updateMatrix(); feuilles.setMatrixAt(i, o.matrix);
    o.scale.setScalar(1); o.position.y = -0.75; o.updateMatrix(); troncs.setMatrixAt(i, o.matrix);
    feuilles.setColorAt(i, teinte.setHSL(0.17 + h * 0.1, 0.5, 0.2 + h * 0.08));
  });
  feuilles.castShadow = feuilles.receiveShadow = true;
  scene.add(feuilles, troncs);

  // Montagnes à l'arrière : roche, puis neige sur le sommet
  for (const [x, z, r, h] of [[-29, -14, 6.5, 6], [-22, -21, 7, 8.5], [-12, -21, 5.5, 5.5], [-3, -24, 7, 8], [8, -22, 6, 6], [18, -22, 7, 7], [-30, -1, 6, 5.5], [-33, -30, 12, 13], [6, -40, 13, 13], [-13, -36, 11, 12], [26, -36, 12, 11]]) {
    const g = new THREE.ConeGeometry(r, h, 7, 6);
    const p = g.attributes.position, couleurs = [], c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), n = Math.sin(p.getX(i) * 2.3 + p.getZ(i) * 1.7 + x);
      if (y < h * 0.45) p.setX(i, p.getX(i) + n * 0.6);
      c.set(y > h * (0.1 + n * 0.08) ? "#f3f4f2" : y > -h * 0.3 ? "#7f8a8e" : "#6d8256");
      couleurs.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(couleurs, 3));
    const plat = g.toNonIndexed();
    plat.computeVertexNormals();
    const m = new THREE.Mesh(plat, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }));
    m.position.set(x, h / 2 - 1.2, z);
    m.rotation.y = x;
    scene.add(m);
  }
}
