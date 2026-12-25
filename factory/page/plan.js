// Le plan de l'étage. Unités : mètres environ. x vers la droite, z vers l'avant.
export const ETAGE = { x0: -14, x1: 14, z0: -10, z1: 10 };
export const COULOIR = { x: 3.4, z: -3.2 };

export const SALLES = {
  direction: { x: -11, z: -7, l: 5.6, p: 5.6, sol: "#a9735a", texte: [-11, -4.75] },
  reunion: { x: -3.1, z: -7, l: 9.2, p: 5.6, sol: "#6f8f9b", texte: [-3.1, -4.65] },
  machines: { x: 4.5, z: -7, l: 5, p: 5.6, sol: "#59636e", texte: [4.5, -4.75] },
  quai: { x: 10.7, z: -7, l: 6.2, p: 5.6, sol: "#b59a72", texte: [10.7, -4.75] },
  plateau: { x: -5.6, z: 3.4, l: 16, p: 12, sol: "#dcc7a4", texte: [-6.6, 8.6] },
  controle: { x: 9.1, z: -0.1, l: 9.4, p: 4.4, sol: "#d3b765", texte: [9.1, 1.65] },
  pause: { x: 9.1, z: 6.5, l: 9.4, p: 6.4, sol: "#7c3b34", texte: [9.1, 6.55] },
};

const BUREAUX_PLATEAU = [0.7, 6].flatMap((z) => [-12, -8.5, -5, -1.5].map((x) => [x, z]));
const BUREAUX_CONTROLE = [6, 9.1, 12.2].map((x) => [x, 0.2]);
const TABLES_PAUSE = [[6.3, 4.8], [9.3, 4.8], [6.3, 8.4], [9.3, 8.4]];
export { TABLES_PAUSE };

const place = (x, z, acces, extra) => ({ x, z, acces, ...extra });
const assis = { pose: "assis", angle: 0 };

function poste(agent, rang) {
  if (agent.poste === "direction") return place(-11, -7.6, [[-8.9, -7.6], [-8.9, COULOIR.z]], { ...assis, bureau: [-11, -6.5] });
  if (agent.poste === "machines") return place(4.5, -6.6, [[4.5, COULOIR.z]], { pose: "debout", angle: Math.PI });
  if (agent.poste === "controle") {
    const [x, z] = BUREAUX_CONTROLE[rang];
    return place(x, z - 1.1, [[x, COULOIR.z]], { ...assis, bureau: [x, z] });
  }
  const [x, z] = BUREAUX_PLATEAU[rang];
  const acces = z < 3 ? [[x, COULOIR.z]] : [[x, 3.6], [COULOIR.x, 3.6]];
  return place(x, z - 1.1, acces, { ...assis, bureau: [x, z] });
}

const CAPACITE = { direction: 1, machines: 1, controle: BUREAUX_CONTROLE.length, plateau: BUREAUX_PLATEAU.length };
export const EQUIPE_MAX = TABLES_PAUSE.length * 4;

// Donne à chaque agent ses quatre places : son poste, la réunion, le quai, la pause.
export function attribuerPlaces(equipe) {
  if (equipe.length > EQUIPE_MAX) throw new Error(`Le plan accueille ${EQUIPE_MAX} agents au plus.`);
  const rangs = {};
  return new Map(equipe.map((agent, i) => {
    if (!(agent.poste in CAPACITE)) throw new Error(`${agent.id} : poste « ${agent.poste} » inconnu.`);
    const rang = (rangs[agent.poste] = (rangs[agent.poste] ?? -1) + 1);
    if (rang >= CAPACITE[agent.poste]) throw new Error(`Plus de place au poste « ${agent.poste} » pour ${agent.id}.`);
    const fond = i % 2 === 0;
    const xr = -5.5 + (Math.floor(i / 2) % 4) * 1.6;
    const [tx, tz] = TABLES_PAUSE[Math.floor(i / 4)];
    const dx = i % 2 ? 0.85 : -0.85, dz = i % 4 < 2 ? -0.5 : 0.5;
    return [agent.id, {
      travail: poste(agent, rang),
      reunion: place(xr, fond ? -8.25 : -5.75, [[xr, fond ? -8.9 : -5.05], [0.85, fond ? -8.9 : -5.05], [0.85, COULOIR.z]],
        { pose: "assis", angle: fond ? 0 : Math.PI }),
      livraison: place(8.6 + (i % 4) * 1.3, -7.2, [[8.6 + (i % 4) * 1.3, COULOIR.z]], { pose: "debout", angle: Math.PI }),
      pause: place(tx + dx, tz + dz, [[tx + dx, 6.6], [COULOIR.x, 6.6]], { pose: "verre", angle: Math.atan2(-dx, -dz) }),
    }];
  }));
}
