// Les petits personnages : corps, accessoire et poses.
import * as THREE from "three";

const PEAUX = ["#f0c9a4", "#d9a679", "#a8714a", "#f3d6bb", "#8a5a3c"];
const CHEVEUX = ["#2b211d", "#6b4a2f", "#b98a4a", "#8d8a86", "#1d1a22"];
const matiere = (couleur, plus) => new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.75, ...plus });

const maille = (geo, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
};

function membre(rayon, longueur, mat, x, y) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, 0);
  pivot.add(maille(new THREE.CapsuleGeometry(rayon, longueur, 4, 10), mat, 0, -longueur / 2 - rayon * 0.4, 0));
  return pivot;
}

const ACCESSOIRES = {
  tablier(g) { g.add(maille(new THREE.BoxGeometry(0.42, 0.5, 0.05), matiere("#f2e6d0"), 0, 0.78, 0.29)); },
  lunettes(g) {
    const noir = matiere("#1d1a1a");
    for (const x of [-0.1, 0.1]) g.add(maille(new THREE.TorusGeometry(0.08, 0.018, 8, 18), noir, x, 1.5, 0.27));
  },
  casque(g) {
    const m = matiere("#26262b");
    g.add(maille(new THREE.TorusGeometry(0.31, 0.035, 8, 24, Math.PI), m, 0, 1.5, 0));
    for (const x of [-0.31, 0.31]) {
      const o = maille(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 16), m, x, 1.48, 0);
      o.rotation.z = Math.PI / 2;
      g.add(o);
    }
  },
  beret(g, couleur) {
    const b = maille(new THREE.SphereGeometry(0.31, 20, 12), matiere(couleur), 0.05, 1.74, -0.02);
    b.scale.set(1.1, 0.36, 1.1);
    b.rotation.z = -0.18;
    g.add(b);
  },
  chapeau(g) {
    const paille = matiere("#e2c069");
    g.add(maille(new THREE.CylinderGeometry(0.5, 0.52, 0.04, 28), paille, 0, 1.67, 0));
    g.add(maille(new THREE.CylinderGeometry(0.22, 0.28, 0.22, 24), paille, 0, 1.79, 0));
  },
  aucun() {},
};

export function creerPersonnage(agent, rang) {
  const g = new THREE.Group();
  const robot = agent.accessoire === "robot";
  const habit = matiere(agent.couleur, robot ? { metalness: 0.35, roughness: 0.4 } : {});
  const peau = robot ? matiere("#cfd8df", { metalness: 0.3, roughness: 0.4 }) : matiere(PEAUX[rang % PEAUX.length]);
  const bas = matiere(robot ? "#4d5862" : "#33302f");

  const tronc = maille(new THREE.CapsuleGeometry(0.27, 0.36, 6, 18), habit, 0, 0.8, 0);
  const jambes = [-0.13, 0.13].map((x) => membre(0.105, 0.3, bas, x, 0.5));
  const bras = [-0.33, 0.33].map((x) => membre(0.08, 0.34, habit, x, 1.03));
  for (const b of bras) b.add(maille(new THREE.SphereGeometry(0.085, 10, 8), peau, 0, -0.45, 0));
  g.add(tronc, ...jambes, ...bras);

  const noir = new THREE.MeshBasicMaterial({ color: robot ? "#7ff0c0" : "#221a18" });
  if (robot) {
    g.add(maille(new THREE.BoxGeometry(0.56, 0.44, 0.46), peau, 0, 1.5, 0));
    g.add(maille(new THREE.BoxGeometry(0.44, 0.24, 0.02), matiere("#1d262d"), 0, 1.5, 0.235));
    g.add(maille(new THREE.CylinderGeometry(0.015, 0.015, 0.2), bas, 0, 1.8, 0));
    g.add(maille(new THREE.SphereGeometry(0.05, 10, 8), noir, 0, 1.92, 0));
  } else {
    g.add(maille(new THREE.SphereGeometry(0.29, 24, 18), peau, 0, 1.47, 0));
    const cheveux = maille(new THREE.SphereGeometry(0.31, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.48),
      matiere(CHEVEUX[(rang * 3) % CHEVEUX.length]), 0, 1.5, -0.03);
    cheveux.rotation.x = -0.35;
    g.add(cheveux);
    (ACCESSOIRES[agent.accessoire] ?? ACCESSOIRES.aucun)(g, agent.couleur);
  }
  for (const x of [-0.1, 0.1]) g.add(new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), noir).translateX(x).translateY(1.5).translateZ(robot ? 0.25 : 0.272));

  const verre = maille(new THREE.CylinderGeometry(0.06, 0.045, 0.13, 12), matiere("#8a1c2c"), 0, -0.5, 0.09);
  bras[1].add(verre);

  // Zone de toucher plus large que le personnage : il est petit sur un téléphone.
  const zone = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 2.2, 8), new THREE.MeshBasicMaterial({ visible: false }));
  zone.position.y = 1.1;
  zone.userData.agent = agent.id;
  g.add(zone);

  return {
    groupe: g, zone,
    poser(pose, temps, travaille) {
      const assis = pose === "assis";
      const marche = pose === "marche";
      const phase = temps * 9 + rang;
      const balancier = marche ? Math.sin(phase) * 0.65 : 0;
      jambes[0].rotation.x = assis ? -1.45 : balancier;
      jambes[1].rotation.x = assis ? -1.45 : -balancier;
      const frappe = travaille ? Math.sin(temps * 14 + rang * 2) * 0.09 : 0;
      const avant = assis ? -1.15 : pose === "debout" ? -0.95 : 0;
      bras[0].rotation.x = pose === "verre" ? 0.05 : avant + frappe - balancier;
      bras[1].rotation.x = pose === "verre" ? -1.1 + Math.max(0, Math.sin(temps * 0.6 + rang * 1.7) - 0.86) * -5 : avant - frappe + balancier;
      verre.visible = pose === "verre" && !robot;
      g.position.y = assis ? 0.06 : marche ? Math.abs(Math.sin(phase)) * 0.05 : 0;
      tronc.scale.y = 1 + (marche ? 0 : Math.sin(temps * 1.8 + rang) * 0.012);
    },
  };
}
