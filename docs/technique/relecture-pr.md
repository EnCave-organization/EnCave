---
type: guide
maj: 2026-12-25
---

# Relecture des PR par Claude

> Décision : [[decisions]] D-039. Règle des threads : `.claude/rules/git.md`.

## Ce qui tourne déjà (0 $, rien à faire)
Avant chaque merge, le `verificateur` relit la PR à contexte vierge et **poste son verdict en commentaire sur la PR**. Tu le lis sur GitHub, depuis ton téléphone.

## Claude dans GitHub (actif depuis le 2.12.2026)
Le fichier `.github/workflows/relecture-claude.yml` tourne avec ton abonnement Claude (secret `CLAUDE_CODE_OAUTH_TOKEN`, posé par toi).
- Claude commente chaque PR à son ouverture (verdict et 5 points au plus, en français).
- Tu peux écrire « @claude explique-moi ce changement » dans un commentaire de PR, il répond.

**Si les commentaires s'arrêtent :** ouvre l'onglet **Actions** du repo, l'erreur y est. Le jeton a pu expirer. Dis-le dans un thread : on en crée un avec `claude setup-token`, et tu le colles dans <https://github.com/EnCave-organization/EnCave/settings/secrets/actions> sous le même nom.

## Codex, second avis (D-132)
L'application GitHub « ChatGPT Codex Connector » relit chaque PR à son ouverture ou quand un brouillon devient prêt, et sur demande avec « @codex review ». C'est son seul rôle dans EnCave depuis le 25.12.2026 : il ne code plus et ne planifie plus.
- Il n'a besoin d'aucun fichier du dépôt ; il se règle chez OpenAI : <https://chatgpt.com/codex/cloud/settings/general>.
- Il ne bloque pas le merge. Sans remarque, il met un 👍.

## Écarté
- **Rendre la relecture GitHub bloquante** avant merge : les threads attendraient le check à chaque PR. On le reverra quand le code du produit arrivera, avec la CI.
- **Relire à chaque push** (`synchronize`) : coûte plus pour peu de gain, les threads poussent souvent.
