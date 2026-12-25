// La scène : caméra, lumière selon l'heure, déplacements et étiquettes.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { COULOIR, attribuerPlaces } from "./plan.js";
import { chemin } from "./simulation.js";
import { creerDecor } from "./decor.js";
import { creerPersonnage } from "./personnage.js";

const DIRECTION = new THREE.Vector3(0.78, 0.92, 1.12).normalize();
const VITESSE = 5; // unités par seconde

export function creerScene(boite, projet, { surChoix }) {
  const rendu = new THREE.WebGLRenderer({ antialias: true, powerPreference: "low-power" });
  rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
  rendu.shadowMap.enabled = true;
  rendu.shadowMap.type = THREE.PCFShadowMap;
  rendu.toneMapping = THREE.ACESFilmicToneMapping;
  boite.prepend(rendu.domElement);
  rendu.domElement.setAttribute("aria-hidden", "true");

  const scene = new THREE.Scene();
  scene.background = new THREE.Color();
  scene.fog = new THREE.Fog("#fff", 75, 135);
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 260);
  const controles = new OrbitControls(camera, rendu.domElement);
  Object.assign(controles, { enableDamping: true, minDistance: 14, maxDistance: 78, maxPolarAngle: 1.25, minPolarAngle: 0.35, screenSpacePanning: false });
  controles.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
  controles.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };

  const ciel = new THREE.HemisphereLight("#fff", "#a08c74", 1);
  const soleil = new THREE.DirectionalLight("#fff", 2);
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(2048, 2048);
  Object.assign(soleil.shadow.camera, { left: -24, right: 24, top: 22, bottom: -22, near: 1, far: 90 });
  soleil.shadow.bias = -0.0004;
  soleil.shadow.normalBias = 0.04;
  scene.add(ciel, soleil);
  const lampes = [[-6.7, 3.4], [9, 6.6], [-6, -7], [8.5, -1.5]].map(([x, z]) => {
    const l = new THREE.PointLight("#ffc987", 0, 22, 1.3);
    l.position.set(x, 4.4, z);
    scene.add(l);
    return l;
  });

  const places = attribuerPlaces(projet.equipe);
  const decor = creerDecor(scene, projet, places);
  const calme = matchMedia("(prefers-reduced-motion: reduce)");

  const etiquettes = document.createElement("div");
  etiquettes.className = "etiquettes";
  etiquettes.setAttribute("aria-hidden", "true");
  boite.append(etiquettes);

  const acteurs = new Map(projet.equipe.map((agent, i) => {
    const corps = creerPersonnage(agent, i);
    const place = places.get(agent.id).pause;
    corps.groupe.position.set(place.x, 0, place.z);
    scene.add(corps.groupe);
    const bulle = document.createElement("div");
    const nom = document.createElement("b"), tache = document.createElement("span");
    bulle.append(nom, tache);
    bulle.style.setProperty("--agent", agent.couleur);
    nom.textContent = agent.nom;
    etiquettes.append(bulle);
    return [agent.id, { agent, corps, place, etapes: [], bulle, tache, travail: null, angle: place.angle }];
  }));

  let choisi = null, suivi = false, allure = 1, cibleVue = null, distanceVue = null;

  function cadrer(immediat) {
    const large = boite.clientWidth / boite.clientHeight;
    // Sur un écran étroit, l'étage entier serait illisible : on part plus près et on fait glisser.
    const d = Math.min(70, large > 1.25 ? 62 : large > 0.8 ? 66 : 58);
    cibleVue = new THREE.Vector3(large > 0.8 ? 0.4 : -0.5, 0, large > 0.8 ? 0.6 : 0.4);
    distanceVue = d;
    if (immediat) {
      controles.target.copy(cibleVue);
      camera.position.copy(cibleVue).addScaledVector(DIRECTION, d);
      cibleVue = distanceVue = null;
    }
  }

  const taille = new ResizeObserver(() => {
    const l = boite.clientWidth, h = boite.clientHeight;
    if (!l || !h) return;
    rendu.setSize(l, h);
    camera.aspect = l / h;
    camera.updateProjectionMatrix();
  });
  taille.observe(boite);

  // Toucher un personnage le choisit ; faire glisser déplace la vue.
  let appui = null;
  rendu.domElement.addEventListener("pointerdown", (e) => { appui = [e.clientX, e.clientY]; cibleVue = distanceVue = null; suivi = false; });
  rendu.domElement.addEventListener("wheel", () => { distanceVue = null; }, { passive: true });
  rendu.domElement.addEventListener("pointerup", (e) => {
    if (!appui || Math.hypot(e.clientX - appui[0], e.clientY - appui[1]) > 8) return;
    const r = rendu.domElement.getBoundingClientRect();
    const rayon = new THREE.Raycaster();
    rayon.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
    const touche = rayon.intersectObjects([...acteurs.values()].map((a) => a.corps.zone))[0];
    surChoix(touche?.object.userData.agent ?? null);
  });

  function eclairer(heure) {
    // 0 en pleine nuit, 1 en plein jour, avec une aube et un crépuscule d'une heure et demie.
    const jour = Math.min(lisse(heure, 6.8, 8.6), 1 - lisse(heure, 16.4, 18.2));
    const dore = Math.max(0, 1 - Math.abs(jour - 0.5) * 2);
    const c = new THREE.Color("#1c2740").lerp(new THREE.Color("#cfe3ea"), jour).lerp(new THREE.Color("#e9a27c"), dore * 0.55);
    scene.background.copy(c);
    scene.fog.color.copy(c);
    ciel.intensity = 0.75 + jour * 0.95;
    ciel.color.set("#8fa3d6").lerp(new THREE.Color("#ffffff"), jour);
    soleil.intensity = 0.5 + jour * 2.3;
    soleil.color.set("#9db4ff").lerp(new THREE.Color("#fff1da"), jour).lerp(new THREE.Color("#ffb073"), dore * 0.6);
    const course = Math.min(1, Math.max(0, (heure - 8) / 9));
    soleil.position.set(24 - course * 12, 30, 6 + course * 16);
    for (const l of lampes) l.intensity = (1 - jour) * 75;
    for (const { m, jour: a, nuit } of decor.lumineux) m.emissiveIntensity = nuit + (a - nuit) * jour;
  }

  function majEtat(etat, { sauter = false } = {}) {
    for (const [id, a] of acteurs) {
      const e = etat.get(id);
      a.travail = e ?? null;
      const cible = places.get(id)[e?.activite.etat ?? "pause"] ?? places.get(id).travail;
      if (cible !== a.place) {
        // Encore en chemin : on finit le trajet prévu avant le suivant, pour ne pas couper les murs.
        a.etapes = [...a.etapes, ...chemin(a.place, cible, COULOIR)];
        a.place = cible;
      }
      if (sauter || calme.matches || a.etapes.length > 24) {
        a.etapes = [];
        a.corps.groupe.position.set(a.place.x, 0, a.place.z);
        a.angle = a.place.angle;
      }
      a.bulle.className = [e && "occupe", id === choisi && "choisi"].filter(Boolean).join(" ");
      a.tache.textContent = e ? e.activite.court + (e.enParallele ? ` +${e.enParallele}` : "") : "";
      const ecran = decor.ecrans.get(id);
      if (ecran) ecran.emissiveIntensity = e?.activite.etat === "travail" ? 1.6 : 0;
    }
  }

  const p = new THREE.Vector3();
  function animer(dt, temps) {
    for (const a of acteurs.values()) {
      const g = a.corps.groupe;
      let reste = VITESSE * allure * dt;
      const marche = a.etapes.length > 0;
      while (reste > 0 && a.etapes.length) {
        const [x, z] = a.etapes[0], dx = x - g.position.x, dz = z - g.position.z, d = Math.hypot(dx, dz);
        if (d > 0.01) a.angle = Math.atan2(dx, dz);
        if (d <= reste) { g.position.x = x; g.position.z = z; a.etapes.shift(); reste -= d; if (!a.etapes.length) a.angle = a.place.angle; }
        else { g.position.x += (dx / d) * reste; g.position.z += (dz / d) * reste; reste = 0; }
      }
      const ecart = Math.atan2(Math.sin(a.angle - g.rotation.y), Math.cos(a.angle - g.rotation.y));
      g.rotation.y += calme.matches ? ecart : ecart * Math.min(1, dt * 12);
      a.corps.poser(marche ? "marche" : a.place.pose, calme.matches ? 0 : temps, !marche && a.travail?.activite.etat === "travail");
    }
    const actif = [...acteurs.values()].some((a) => a.agent.poste === "machines" && a.travail);
    decor.voyants.forEach((v, i) => v.color.set(!actif ? "#3c4a45" : calme.matches || Math.sin(temps * (3 + (i % 5)) + i * 2.1) > -0.2 ? "#6fe3a4" : "#27463a"));

    if (suivi && choisi) cibleVue = acteurs.get(choisi).corps.groupe.position.clone().setY(0);
    const k = calme.matches ? 1 : Math.min(1, dt * 4);
    if (cibleVue) {
      const avant = controles.target.clone();
      controles.target.lerp(cibleVue, k);
      camera.position.add(controles.target).sub(avant);
      if (!suivi && controles.target.distanceTo(cibleVue) < 0.05) cibleVue = null;
    }
    if (distanceVue) {
      const v = camera.position.clone().sub(controles.target), d = v.length();
      camera.position.copy(controles.target).addScaledVector(v.normalize(), d + (distanceVue - d) * k);
      if (Math.abs(distanceVue - d) < 0.1) distanceVue = null;
    }
    controles.target.x = THREE.MathUtils.clamp(controles.target.x, -15, 15);
    controles.target.z = THREE.MathUtils.clamp(controles.target.z, -11, 11);
    controles.update();
    rendu.render(scene, camera);
    placerEtiquettes();
  }

  function placerEtiquettes() {
    const l = boite.clientWidth, h = boite.clientHeight, posees = [];
    const visibles = [...acteurs.values()].filter((a) => a.travail || a.agent.id === choisi)
      .map((a) => { p.copy(a.corps.groupe.position).setY(2.2).project(camera); return { a, x: ((p.x + 1) / 2) * l, y: ((1 - p.y) / 2) * h }; })
      .sort((u, v) => v.y - u.y);
    for (const a of acteurs.values()) if (!a.travail && a.agent.id !== choisi) a.bulle.style.visibility = "hidden";
    for (const v of visibles) {
      const b = v.a.bulle, w = b.offsetWidth + 6, t = b.offsetHeight + 4;
      const dedans = v.x > 0 && v.x < l && v.y > 0 && v.y < h;
      const x = Math.min(Math.max(v.x, w / 2), l - w / 2);
      let y = v.y;
      // Deux bulles ne se couvrent pas : la plus lointaine monte.
      for (const q of posees) if (Math.abs(q.x - x) < (q.w + w) / 2 && y > q.y - q.t && y - t < q.y) y = q.y - q.t;
      posees.push({ x, y, w, t });
      b.style.visibility = dedans ? "visible" : "hidden";
      b.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  }

  cadrer(true);
  return {
    eclairer, majEtat, animer, livrees: decor.caisses,
    allure(v) { allure = v; },
    choisir(id) {
      choisi = id;
      suivi = Boolean(id);
      if (id) distanceVue = Math.min(camera.position.distanceTo(controles.target), 34);
    },
    vueEntiere() { suivi = false; cadrer(calme.matches); },
  };
}

const lisse = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
