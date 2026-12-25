// Transforme les traces d'un dépôt GitHub en activités. Aucun appel réseau ici : tout est testable.
const MIN = 60_000;
const ms = (d) => Date.parse(d);
const iso = (n) => new Date(n).toISOString();

export function versActivites({ prs, executions }, projet) {
  const r = projet.collecte;
  const max = (agent) => (r.dureeMaxMinutes[agent] ?? r.dureeMaxMinutes.defaut) * MIN;
  const activites = [];
  const ajouter = (a) => activites.push({ id: `${a.agent}-${a.pr ?? "x"}-${ms(a.fin)}`, ...a });

  for (const pr of prs) {
    const base = { pr: pr.numero, titre: pr.titre, lien: pr.lien };
    // GitHub donne la fin d'un travail, pas son début : on l'estime par la trace précédente de la PR, avec un plafond.
    const traces = [
      ...pr.commits.filter((c) => c.parents < 2).map((c) => ({
        fin: ms(c.date), agent: agentDuCommit(c, r), etat: "travail",
        court: `Écrit ${reference(pr)}`, detail: c.message.split("\n")[0],
      })),
      ...pr.commentaires.flatMap((c) => {
        const regle = r.commentaires.find((x) =>
          x.auteur ? x.auteur === c.auteur : c.corps.startsWith(x.debut));
        if (!regle) return [];
        const verdict = lireVerdict(c.corps);
        return [{ fin: ms(c.date), agent: regle.agent, etat: "travail", court: `Relit ${reference(pr)}`,
          detail: verdict ? `Verdict : ${verdict}` : "Relecture rendue", verdict }];
      }),
    ].sort((a, b) => a.fin - b.fin);

    let precedente = 0;
    for (const t of traces) {
      const debut = Math.max(precedente, t.fin - max(t.agent));
      ajouter({ ...base, ...t, debut: iso(Math.min(debut, t.fin - MIN)), fin: iso(t.fin), debutEstime: true });
      precedente = t.fin;
    }
    if (pr.fusion) {
      ajouter({ ...base, agent: r.fusion, etat: "livraison", court: `Livre ${reference(pr)}`,
        detail: "PR fusionnée", debut: iso(ms(pr.fusion) - MIN), fin: iso(ms(pr.fusion) + 2 * MIN),
        livreeA: iso(ms(pr.fusion)), debutEstime: true });
    }
  }

  for (const e of executions) {
    const agent = r.workflows[e.nom];
    if (!agent || e.resultat === "skipped") continue;
    const pr = prs.find((p) => p.branche === e.branche);
    ajouter({ agent, etat: "travail", pr: pr?.numero, titre: pr?.titre ?? `Branche ${e.branche}`, lien: e.lien,
      court: pr ? `Teste ${reference(pr)}` : `Teste ${e.branche}`,
      detail: { success: "Tests verts", failure: "Tests rouges", cancelled: "Annulé, un commit plus récent l'a remplacé" }[e.resultat] ?? "En cours",
      debut: e.debut, fin: e.resultat ? e.fin : null });
  }
  return activites.sort((a, b) => ms(a.debut) - ms(b.debut));
}

const reference = (pr) => `#${pr.numero}`;

export function agentDuCommit(commit, regles) {
  return regles.commits.find((x) => commit.message.includes(`Co-Authored-By: ${x.signature}`))?.agent
    ?? regles.commitsParDefaut;
}

// Le verdict est le premier des deux mots qui apparaît : un « OK pour merge » cite souvent l'ancien « BLOQUANT ».
export function lireVerdict(corps) {
  const m = corps.slice(0, 600).match(/BLOQUANT|OK pour merge|Verdict : OK/);
  return m ? (m[0] === "BLOQUANT" ? "bloquant" : "OK") : null;
}
