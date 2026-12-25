# Refonte du back-office : spécification prête à coder

Date : 4.12.2026. Auteur : agent `ux-ui`. Statut : **proposition**, à valider par Sam avant d'écrire du code (D-085 : le design system n'est mis à jour qu'après sa validation).

**Direction** : l'essai `docs/maquettes/essai-high-end/o1-backoffice.html`, généralisé. Crème et cornalin, Archivo (titres) et Geist (texte), double bord, pilules avec icône en bulle, ressort, ombres teintées. Dense : pas d'entrée au défilement, pas de grain, pas de grandes marges.

**Cibles (D-086)** : bureau de cave = ordinateur d'abord (1280 px : barre latérale, tableaux, colonnes), puis vérifié à 390 px. Vigneron (Aujourd'hui, agenda, inscrire, bloquer, assistant) et visiteur (`/r/trois-murets`) = téléphone d'abord.

**Captures lues** : les 20 de `/tmp/claude-0/cap/avant/` (ordi et tél) et 10 de plus dans `/tmp/claude-0/cap/extra/` (nouvelle offre avec erreur, menu « … » débordant, agenda semaine et mois, connexion, équipe en tél).

**Sommaire** : 1 Tokens · 2 Composants · 3 Écran par écran · 4 Nouvelle offre en étapes · 5 Points de contrôle · 6 Ordre de travail et points pour Sam.

---

## 0. Ce que montrent les captures (le diagnostic, en 8 lignes)

1. Tout est blanc pur, bordures grises de 1 px, coins de 10 à 14 px : on dirait un gabarit, pas un outil fini.
2. La page ne prend pas la place : Demandes tient dans 360 px de large sur 1280, Agenda dans 760, Offres-fiche dans 760.
3. Les boutons sont tous rectangulaires à 40 px, l'action principale ne ressort pas par la forme, seulement par la couleur.
4. Les `select` sont ceux du navigateur (Réservations, Équipe, fiche d'offre), et les bulles d'erreur aussi (champs `required`).
5. Le menu « … » est dans `details` à l'intérieur d'une ligne : il est coupé en bas et passe derrière la ligne suivante (`10-offre`, `menu-offre-ordi.png`).
6. Les choix sont des pastilles roses qui ne disent pas si l'on peut en prendre un ou plusieurs (type d'offre, langue, jour, rôle, filtres).
7. La nouvelle offre est une seule page de 7 cartes ; les créneaux sont sur une autre page, après la publication (état « Publiée, sans créneau » : un cas qu'on fabrique soi-même).
8. Sur téléphone, « Plus » reste allumé sur Réservations ou Offres, et Demandes affiche ses onglets au-dessus du détail.

---

## 1. Tokens (`src/styles/tokens.css`)

`tokens.css` est généré depuis `docs/design-system/project/tokens.json` : on modifie **le JSON**, on regénère, puis on recopie dans `docs/maquettes/app/tokens.css`. Les noms existants sont gardés. Les nouveaux sont marqués `(nouveau)`.

### 1.1 Couleurs (clair, sombre)

```css
:root{color-scheme:light dark;
/* surfaces */
--canvas:light-dark(#fbf7f1,#14100e);             /* (nouveau) fond de page ; avant, c'était --surface */
--surface:light-dark(#fffdf9,#26201c);            /* noyau des cartes, champs */
--surface-side:light-dark(#f1eae0,#1d1815);       /* coque des cartes, barre latérale */
--surface-hover:light-dark(#f6f0e7,#2d2621);
--surface-muted:light-dark(#f1ebe2,#312a25);      /* creux : piste du contrôle segmenté, vignettes */
--surface-glass:light-dark(rgba(251,247,241,.92),rgba(29,24,21,.92)); /* (nouveau) îlot du bas, fixe seulement */
--ring:light-dark(rgba(60,35,20,.10),rgba(255,240,225,.09));          /* (nouveau) filet de la coque */
--core-hi:light-dark(rgba(255,255,255,.95),rgba(255,240,225,.07));   /* (nouveau) reflet du noyau */
/* encre */
--ink:light-dark(#1f1a17,#f4ede5);
--ink-2:light-dark(#554b43,#c0b5aa);
--ink-3:light-dark(#695e55,#a3978b);
/* filets */
--line:light-dark(#e6ddd0,#352e29);               /* séparateur de tableau */
--line-strong:light-dark(#d9cfc2,#4a403a);        /* anneau d'un bouton secondaire */
--line-control:light-dark(#8d8176,#8a7e72);       /* bord d'un champ : 3,7:1 clair, 4,1:1 sombre */
/* marque */
--brand:light-dark(#8a1c2c,#b02a40);
--brand-press:light-dark(#6f1423,#c93a51);
--on-brand:#ffffff;
--brand-text:light-dark(#8a1c2c,#f3a6b1);
--brand-tint:light-dark(#f7e6e8,#3a1a20);
--brand-line:light-dark(#e7c3c9,#5a2a31);
--brand-bubble:light-dark(#9f4552,#be5062);       /* (nouveau) bulle d'icône sur fond cornalin */
/* états (gardés, sauf attention et warn légèrement chauffés) */
--attention-tint:light-dark(#fbf1d6,#2f2713);
--attention-line:light-dark(#e7d193,#5c4c1f);
--attention-ink:light-dark(#5c4300,#f2d98f);
--attention-mark:light-dark(#b0811a,#e0b84f);
--ok-tint:light-dark(#e3f0e0,#1c2e1f);  --ok-ink:light-dark(#22492a,#a5d6ad);  --ok-mark:light-dark(#3d8a4c,#6cc47d);
--warn-tint:light-dark(#fbe3d6,#40231a); --warn-ink:light-dark(#7a2a12,#f5b89c);
--danger:light-dark(#b3261e,#c2362d);  --on-danger:#ffffff;  --danger-text:light-dark(#b3261e,#ffb4ab);
--danger-bubble:light-dark(#c4473f,#d4584f);      /* (nouveau) */
--info-tint:light-dark(#dbe7f0,#172a36); --info-ink:light-dark(#1d465f,#a9cfe6);
--ai-tint:light-dark(#efe7f5,#2a1f33);   --ai-ink:light-dark(#4b2a63,#d5bdea);
--toast-bg:light-dark(#1f1a17,#f4ede5); --toast-ink:light-dark(#fbf7f1,#14100e); /* (nouveau) */
--scrim:light-dark(rgba(31,26,23,.36),rgba(0,0,0,.6));
```

**Ombres : teintées, jamais noires** (le skill interdit les ombres dures). La teinte vit dans un token, les ombres l'utilisent.

```css
--shadow-tint:light-dark(rgba(70,35,20,.22),rgba(0,0,0,.6));          /* (nouveau) */
--shadow-tint-strong:light-dark(rgba(70,35,20,.32),rgba(0,0,0,.78));  /* (nouveau) */
--shadow-tint-brand:light-dark(rgba(138,28,44,.5),rgba(176,42,64,.5));/* (nouveau) */
--shadow-raised:0 1px 2px var(--shadow-tint);                          /* gardé : pastille active d'un segmenté */
--shadow-card:0 14px 22px -16px var(--shadow-tint);                    /* (nouveau) */
--shadow-lift:0 18px 28px -16px var(--shadow-tint-strong);             /* (nouveau) carte survolée */
--shadow-overlay:0 24px 48px -18px var(--shadow-tint-strong);          /* changé : menus, dialogues, toast */
--shadow-button:0 10px 18px -10px var(--shadow-tint-brand);            /* (nouveau) bouton principal */
```

Supprimer les deux blocs `:root[data-theme=dark]` et `@media (prefers-color-scheme:dark)` qui redéfinissaient les ombres : `light-dark()` suffit. Les vignettes dessinées `--il-01` à `--il-31` se reprennent telles quelles de l'essai (lignes 63 à 94), identiques en clair et en sombre.

**Contrastes mesurés** (rapport WCAG) : `--ink-2` sur `--canvas` 7,95 ; `--ink-3` sur `--canvas` 5,90, sur `--surface-muted` 5,32 ; sombre 5,63 sur `--surface` ; `--brand-text` sur `--canvas` 8,62 et sur `--brand-tint` 7,64 ; blanc sur `--brand` 9,20 (sombre 6,46) ; blanc sur `--brand-bubble` 6,09 (sombre 4,65) ; `--attention-ink` sur `--attention-tint` 8,26 ; `--ok-ink` sur `--ok-tint` 8,67 ; `--danger-text` sur `--surface` 6,43 (sombre 9,47). Bord de champ sur `--surface` : 3,73 clair, 4,06 sombre (le minimum pour un composant est 3).

### 1.2 Police

```css
--font-display:Archivo,"Arial Narrow",system-ui,sans-serif;  /* titres, noms d'offre, chiffres clés */
--font-ui:Geist,system-ui,-apple-system,"Segoe UI",sans-serif; /* remplace Inter (interdite par le skill) */
--stretch-display:112%;   /* (nouveau) font-stretch des titres ; avant : 110% en dur dans 5 fichiers */
```

- `src/app/layout.tsx` : remplacer `Inter` par `Geist` (`next/font/google`, variable, poids 400 à 700, `display:swap`). Archivo garde l'axe `wdth`. Même nombre de fichiers de police qu'aujourd'hui : pas de coût de plus sur téléphone.
- Geist est libre (licence OFL) : pas de dépense.
- Chiffres : `font-variant-numeric:tabular-nums` partout où l'on aligne (prix, places, heures).

Échelle de texte (tokens de taille, valeurs de l'essai) :

| Token | Valeur | Usage |
|---|---|---|
| `--fs-xs` | 12px | pastilles, en-têtes de colonnes, aide courte |
| `--fs-sm` | 13px | texte de tableau, boutons, labels |
| `--fs-md` | 15px | texte courant, descriptions |
| `--fs-lg` | 16px | champs sur téléphone (évite le zoom iOS), nom d'offre |
| `--fs-h2` | 20px | titre de carte ou de volet |
| `--fs-h1` | 28px tél, 30px ordi | titre de page (Archivo 800, `line-height:1.05`, `letter-spacing:-.02em`) |
| `--fs-kpi` | 28px | chiffre clé (Paiements, Aujourd'hui) |
| `--lh-text` | 1.45 | |

Les classes `.title-page`, `.title-panel`, `.item`, `.body`, `.strong`, `.small`, `.caption` restent, avec ces tokens.

### 1.3 Espaces, formes, tailles

```css
--space-5:20px; --space-12:48px;          /* (nouveaux) ; 1, 2, 3, 4, 6, 8, 10 restent */
--radius-sm:10px; --radius-md:14px;       /* changés : 6 et 10 avant */
--radius-lg:18px; --radius-xl:22px;       /* changés : 14 et 20 avant. 22 = coque */
--radius-pill:999px;
--pad-shell:4px;                          /* (nouveau) épaisseur de la coque */
--radius-shell:var(--radius-xl);          /* (nouveau) */
--radius-core:calc(var(--radius-shell) - var(--pad-shell)); /* (nouveau) courbes concentriques : 18px */
--hair:1px;                               /* (nouveau) filet */
--stroke:1.5;                             /* (nouveau) trait des icônes (Phosphor Light) */
--control-md:44px;                        /* changé : 40 avant. = --touch-min */
--control-sm:36px;                        /* changé : 32 avant. voir ci-dessous */
--touch-min:44px;
--bubble:calc(var(--control-md) - var(--space-2));  /* (nouveau) 36px : bulle d'icône dans un bouton de 44px */
--thumb:48px;                             /* (nouveau) vignette d'offre */
```

Règle des 44 px : tout ce qui se touche fait 44 px au moins **sauf** les petits contrôles (`--control-sm` : 36 px) quand le pointeur est fin et l'écran large. Le jeton se redéfinit :

```css
@media (max-width:899px),(pointer:coarse){:root{--control-sm:44px}}
```

Résultat : sur téléphone, tout est à 44 px ; sur ordinateur à la souris, les boutons de ligne de tableau, les puces et le contrôle segmenté descendent à 36 px pour garder la densité. Les boutons principaux et les champs sont à 44 px partout.

Mise en page :

```css
--sidebar:248px;            /* inchangé */
--content-max:1200px;       /* 1120 avant */
--list-w:400px;             /* (nouveau) colonne liste d'un liste + détail */
--aside-w:340px;            /* (nouveau) colonne de droite d'une fiche */
--form-max:680px;           /* (nouveau) largeur d'un formulaire en étapes */
--menu-w:260px;             /* (nouveau) */
--nav-h:60px; --nav-gap:12px;           /* (nouveaux) îlot du bas, téléphone */
--page-pad:var(--space-4);              /* (nouveau) 16px téléphone ; 32px dès 900px */
--phone-max:899px;                      /* inchangé (documentaire : une variable ne marche pas dans @media) */
```

### 1.4 Mouvement

```css
--ease-spring:cubic-bezier(.32,.72,0,1);   /* (nouveau) la seule courbe, jamais linear ni ease-in-out */
--dur-touch:180ms; --dur-pop:220ms; --dur-move:450ms;   /* (nouveaux) */
--press:.97; --nudge-x:3px; --nudge-y:-1px; --lift:-2px;
--z-sticky:5; --z-nav:10;                   /* (nouveaux) seules couches ; menus, dialogues et toast vivent dans la couche supérieure du navigateur (popover, dialog) */
```

- On anime `transform` et `opacity` seulement. Jamais `width`, `height`, `top`, `left`, ni les colonnes de grille.
- `@media (prefers-reduced-motion:reduce)` : les trois durées passent à `1ms`, les déplacements au survol sont coupés.
- Pas d'entrée au défilement, pas de grain, pas de flou sur le contenu. Seul flou permis : l'îlot du bas du téléphone (fixe), 12 px, avec un fond à 92 % d'opacité qui reste lisible si `backdrop-filter` manque ou ralentit.

---

## 2. Composants communs

Les noms `.ec-*` du design system sont gardés (les écrans existants ne changent pas de classe). Les classes de structure (`.app`, `.side`, `.main`, `.head`, `.grp`…) aussi. Ce qui est nouveau est marqué. Tous les composants se déclarent dans `composants.css` (design system) ; la structure dans `application.css`.

### 2.1 Fond et coque de l'application

```css
body{background:var(--canvas);color:var(--ink);font:400 var(--fs-md)/var(--lh-text) var(--font-ui);-webkit-font-smoothing:antialiased}
.frame{background:var(--canvas)}
```

**Ordinateur (dès 900 px)** : la barre latérale est un plateau flottant, la page courante y est un noyau en relief (comme `o1-backoffice.html`).

```css
.app{display:grid;grid-template-columns:calc(var(--sidebar) + var(--space-3)) minmax(0,1fr)}
.side{margin:var(--space-3) 0 var(--space-3) var(--space-3);padding:var(--space-3) var(--space-2);border-radius:var(--radius-shell);
  background:var(--surface-side);box-shadow:0 0 0 var(--hair) var(--ring),var(--shadow-card);display:flex;flex-direction:column;gap:2px;overflow:auto}
.side nav a{display:flex;align-items:center;gap:var(--space-3);min-height:var(--touch-min);padding:0 var(--space-4);border-radius:var(--radius-pill);
  color:var(--ink-2);font:500 var(--fs-sm)/1 var(--font-ui);transition:background var(--dur-touch) var(--ease-spring),color var(--dur-touch) var(--ease-spring),transform var(--dur-touch) var(--ease-spring)}
.side nav a:hover{background:var(--surface-muted);color:var(--ink)}
.side nav a:active{transform:scale(var(--press))}
.side nav a[aria-current]{background:var(--surface);color:var(--brand-text);font-weight:600;box-shadow:0 0 0 var(--hair) var(--ring),var(--shadow-card)}
.ec-count{margin-left:auto;min-width:22px;padding:2px 7px;border-radius:var(--radius-pill);background:var(--attention-tint);color:var(--attention-ink);
  box-shadow:0 0 0 var(--hair) var(--attention-line);font:700 var(--fs-xs)/1.3 var(--font-ui);text-align:center;font-variant-numeric:tabular-nums}
.side .low{margin-top:auto;padding-top:var(--space-3);border-top:var(--hair) solid var(--ring)}
```

- En haut : le mot EnCave (cornalin, Archivo 15 px), puis le sélecteur de cave (logo rond 36 px + nom + prénom de l'utilisateur, pilule 44 px).
- En bas (`.low`) : Assistant, Réglages, puis une pastille « Claire · Propriétaire » qui mène à `/compte` (il n'y a aujourd'hui aucun accès visible depuis l'ordinateur).
- Le contenu : `.main{padding:var(--space-4) var(--page-pad) var(--space-8)}` à 32 px de côté ; `.in{max-width:var(--content-max);margin-inline:auto}`.

**Téléphone (jusqu'à 899 px)** : la barre du bas devient un îlot détaché.

```css
.tabs{position:fixed;z-index:var(--z-nav);left:50%;translate:-50% 0;bottom:calc(var(--nav-gap) + env(safe-area-inset-bottom,0px));
  display:flex;gap:var(--space-1);padding:var(--space-1);height:var(--nav-h);border-radius:var(--radius-pill);
  background:var(--surface-glass);-webkit-backdrop-filter:blur(12px) saturate(1.4);backdrop-filter:blur(12px) saturate(1.4);
  box-shadow:0 0 0 var(--hair) var(--ring),var(--shadow-overlay)}
.tabs a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:76px;min-height:var(--touch-min);padding:0 var(--space-2);
  border-radius:var(--radius-pill);font:500 var(--fs-xs)/1 var(--font-ui);color:var(--ink-3);transition:background var(--dur-touch) var(--ease-spring),color var(--dur-touch) var(--ease-spring),transform var(--dur-touch) var(--ease-spring)}
.tabs a:active{transform:scale(var(--press))}
.tabs a[aria-current]{background:var(--brand);color:var(--on-brand);font-weight:600}
.main{padding-bottom:calc(var(--nav-h) + var(--nav-gap) * 2 + env(safe-area-inset-bottom,0px) + var(--space-3))}
```

- Quatre destinations : Aujourd'hui, Demandes (pastille du nombre en coin), Agenda, Plus. Trois changements de comportement : **« Plus » ne s'allume que sur la page Plus** ; Réservations, Offres, Visiteurs, Paiements, Assistant, Réglages s'allument sur « Plus » seulement parce qu'ils en sont les enfants (on garde `section`), mais la page Plus elle-même devient une grille de 6 grosses cartes (voir 3.21).
- En-tête téléphone : logo rond 32 px + nom de la cave + micro (comme aujourd'hui), sans bordure, sur le canvas.
- **Mode focus** : sur les pages de saisie (nouvelle offre, nouvelle réservation, annuler, bloquer), l'îlot se masque (`.tabs[hidden]`) et une barre d'actions fixe prend sa place (2.4).

### 2.2 En-tête de page

```css
.head{display:flex;align-items:flex-end;justify-content:space-between;gap:var(--space-3) var(--space-6);flex-wrap:wrap;margin-top:var(--space-6)}
.title-page{font:800 var(--fs-h1)/1.05 var(--font-display);font-stretch:var(--stretch-display);letter-spacing:-.02em}
.sum{margin-top:var(--space-1);color:var(--ink-2)}  .sum b{color:var(--ink);font-weight:600}
.backlink{display:inline-flex;align-items:center;gap:var(--space-2);min-height:var(--touch-min);padding:0 var(--space-4) 0 var(--space-3);border-radius:var(--radius-pill);
  background:var(--surface-side);box-shadow:0 0 0 var(--hair) var(--ring);font:500 var(--fs-sm)/1 var(--font-ui);color:var(--ink-2)}
```

- Pas d'eyebrow décoratif. Le seul : le lien de retour en pilule (`← Offres`), qui fait office d'eyebrow et se touche à 44 px.
- À droite : au plus **un** bouton principal (pilule cornalin) et un ou deux secondaires.
- Téléphone : `.head` passe en colonne, `.acts` en pleine largeur (boutons `flex:1`), titre à 26 px.
- Dès 900 px, `margin-top:var(--space-6)` ; en dessous `var(--space-4)`.

### 2.3 Boutons

Forme commune : pilule, 44 px, texte 13 px 600, `white-space:nowrap`. **L'icône est toujours dans sa bulle, à droite** quand le bouton en a une. Bulle de 36 px, `border-radius:50%`.

```css
.ec-btn{display:inline-flex;align-items:center;justify-content:space-between;gap:var(--space-3);min-height:var(--control-md);padding:var(--space-1) var(--space-1) var(--space-1) var(--space-4);
  border-radius:var(--radius-pill);background:var(--surface);color:var(--ink);box-shadow:0 0 0 var(--hair) var(--line-strong);
  font:600 var(--fs-sm)/1 var(--font-ui);transition:transform var(--dur-touch) var(--ease-spring),background var(--dur-touch) var(--ease-spring)}
.ec-btn:not(:has(.ec-bub)){padding-right:var(--space-4)}      /* sans icône : padding symétrique */
.ec-bub{display:grid;place-items:center;width:var(--bubble);height:var(--bubble);border-radius:50%;background:var(--surface-muted);transition:transform var(--dur-move) var(--ease-spring)}
.ec-bub .ec-icon{width:18px;height:18px;stroke-width:var(--stroke)}
.ec-btn:active{transform:scale(var(--press))}
@media(hover:hover){.ec-btn:hover{background:var(--surface-hover)} .ec-btn:hover .ec-bub{transform:translate(var(--nudge-x),var(--nudge-y)) scale(1.06)}}
.ec-btn--primary{background:var(--brand);color:var(--on-brand);box-shadow:var(--shadow-button)}
.ec-btn--primary .ec-bub{background:var(--brand-bubble)}
.ec-btn--primary:hover{background:var(--brand-press)}
.ec-btn--danger{background:var(--danger);color:var(--on-danger);box-shadow:none} .ec-btn--danger .ec-bub{background:var(--danger-bubble)}
.ec-btn--quiet{background:none;box-shadow:none;color:var(--brand-text)}   /* discret : pas d'anneau */
.ec-btn--quiet:hover{background:var(--surface-muted)}
.ec-btn--sm{min-height:var(--control-sm);padding-left:var(--space-3);font-size:var(--fs-sm)}  /* ligne de tableau */
.ec-btn--sm .ec-bub{width:calc(var(--control-sm) - var(--space-2));height:calc(var(--control-sm) - var(--space-2))}
.ec-btn--icon{width:var(--control-md);min-height:var(--control-md);padding:0;justify-content:center;border-radius:50%;box-shadow:none;background:none;color:var(--ink-3)}
.ec-btn:disabled,.ec-btn[aria-disabled=true]{background:var(--surface-muted);color:var(--ink-3);box-shadow:none;cursor:not-allowed;transform:none}
.ec-btn[aria-busy=true]{pointer-events:none}   /* texte fixe + points animés, pas de rotation */
```

Choix d'icône dans la bulle (Phosphor Light, trait 1,5) : créer = `plus` ; enregistrer, confirmer = `check` ; continuer = `arrow-right` ; envoyer = `paper-plane-tilt` ; ajouter à… = `plus` ; exporter = `download-simple` ; dicter = `microphone`.

Hiérarchie : **une seule pilule cornalin par écran** (ou par étape). Secondaire = pilule à anneau. Discret = texte cornalin sans anneau (« Annuler », « Passer »). Danger plein (rouge) seulement dans le dialogue de confirmation d'une action qui ne se rattrape pas ; sur la page, « Refuser », « Retirer » sont des secondaires avec le texte en `--danger-text` (`.ec-btn--danger-quiet`, nouveau : anneau et texte `--danger-text`).

### 2.4 Barre d'actions fixe (pages de saisie)

```css
.savebar{position:sticky;bottom:var(--space-3);z-index:var(--z-sticky);display:flex;align-items:center;gap:var(--space-3);padding:var(--space-2) var(--space-2) var(--space-2) var(--space-5);
  margin-top:var(--space-6);border-radius:var(--radius-pill);background:var(--surface-glass);box-shadow:0 0 0 var(--hair) var(--ring),var(--shadow-overlay)}
.savebar .t{flex:1;color:var(--ink-2);font-size:var(--fs-sm)}
```

Un îlot arrondi qui flotte au bas du formulaire (au lieu de la barre plate collée avec bordure). Téléphone : le texte `.t` disparaît, les boutons prennent la largeur ; l'îlot de navigation est masqué (mode focus), donc la barre se pose en `bottom:calc(var(--space-3) + env(safe-area-inset-bottom,0px))`. L'ancien hack `bottom:-56px` disparaît (le `body` n'a plus de `overflow:hidden` qui l'oblige).

### 2.5 Cartes à double bord : quand oui, quand non

```css
.ec-card{position:relative;padding:var(--pad-shell);border-radius:var(--radius-shell);background:var(--surface-side);box-shadow:0 0 0 var(--hair) var(--ring),var(--shadow-card);
  transition:transform var(--dur-move) var(--ease-spring),box-shadow var(--dur-move) var(--ease-spring)}
.ec-card>.ec-core{border-radius:var(--radius-core);background:var(--surface);box-shadow:inset 0 var(--hair) 0 var(--core-hi);padding:var(--space-4)}
.ec-card--attention{background:var(--attention-tint);box-shadow:0 0 0 var(--hair) var(--attention-line),var(--shadow-card)}
@media(hover:hover){a.ec-card:hover,.ec-card--link:hover{transform:translateY(var(--lift));box-shadow:0 0 0 var(--hair) var(--ring),var(--shadow-lift)}}
.ec-well{border-radius:var(--radius-md);background:var(--surface-muted);padding:var(--space-3)}   /* un creux, pas une carte */
```

**Oui, double bord** : un bloc d'information ou de formulaire isolé (« La réservation », « Paiement », une étape du formulaire) ; un créneau de l'agenda ; un chiffre clé ; le groupe « À faire » (coque couleur or) ; une offre sur le téléphone du visiteur ; le menu, le dialogue, le toast (en version fine) ; la fiche du visiteur.

**Non** :
- **Un tableau ou une longue liste** (Réservations, Offres, Visiteurs, Messages, Équipe, Paiements) : **un seul** double bord autour de tout le tableau ; les lignes se séparent par un filet `--line` d'un pixel, jamais une carte par ligne sur ordinateur. Raison : 20 coques côte à côte font du bruit et mangent 8 px de plus par ligne.
- **Jamais une carte dans une carte.** Dans un noyau, un sous-bloc est un `.ec-well` (creux sans ombre ni filet) ou un simple filet.
- Champs, puces, pastilles, boutons : pas de coque (densité). Exceptions où un champ a sa coque : la recherche de la barre latérale ordinateur et la zone de saisie de l'assistant.
- Téléphone : la règle s'inverse pour les tableaux. Chaque ligne devient **sa propre carte à double bord** (huit pixels d'écart), parce que c'est ce que le pouce touche (voir l'essai, `.row`).

### 2.6 Tableaux et listes

```css
.table{display:block}                                   /* dans un .ec-card > .ec-core{padding:0} */
.cols,.tr{display:grid;grid-template-columns:var(--cols);column-gap:var(--space-4);align-items:center;padding:0 var(--space-4)}
.cols{min-height:40px;font:600 var(--fs-xs)/1 var(--font-ui);color:var(--ink-3);border-bottom:var(--hair) solid var(--line)}
.tr{position:relative;min-height:60px;border-bottom:var(--hair) solid var(--line);transition:background var(--dur-touch) var(--ease-spring)}
.tr:last-child{border-bottom:0}
.tr:hover{background:var(--surface-hover)}
.tr .cover::after{content:"";position:absolute;inset:0}        /* toute la ligne cliquable */
.tr .lift{position:relative;z-index:var(--z-link)}             /* boutons au-dessus du lien de ligne */
.tr:has(.cover:focus-visible){outline:2px solid var(--brand-text);outline-offset:-2px;border-radius:var(--radius-md)}
.grp-title{display:flex;align-items:center;gap:var(--space-2);min-height:40px;padding:0 var(--space-4);background:var(--surface-side);font:700 var(--fs-xs)/1 var(--font-ui);text-transform:uppercase;letter-spacing:.12em;color:var(--ink-2)}
```

- Colonnes : `--cols` défini par table. Le nom reste à gauche (`minmax(240px,2.2fr)`), les nombres à droite, `font-variant-numeric:tabular-nums`.
- En dessous de 900 px (`@container app (max-width:899px)`) : `.cols{display:none}`, `.tr` devient une carte double bord (grille de 3 zones nom / chiffre / action, comme `.row` de l'essai), les colonnes secondaires `.c-hide` disparaissent.
- Entre 900 et 1100 px de contenu : masquer `.c-hide` par `@container (max-width:960px)` pour éviter l'écrasement.
- Groupes repliables (`details.grp`) : titre en pilule de 44 px, chevron qui tourne de 90° avec la courbe de ressort. Le groupe « À régler » d'une page garde la coque couleur or.
- État vide : creux `--surface-muted` avec bord pointillé supprimé ; icône Phosphor 28 px dans une bulle, une phrase, **un** bouton.

### 2.7 Champs

```css
.ec-field{display:grid;gap:6px;align-content:start}
.ec-label{font:600 var(--fs-sm)/1.3 var(--font-ui);color:var(--ink-2)}
.ec-input{width:100%;min-height:var(--control-md);padding:var(--space-3) var(--space-4);border:0;border-radius:var(--radius-md);background:var(--surface);color:var(--ink);
  box-shadow:inset 0 0 0 var(--hair) var(--line-control);font:400 var(--fs-md)/1.3 var(--font-ui);transition:box-shadow var(--dur-touch) var(--ease-spring)}
.ec-input:hover{box-shadow:inset 0 0 0 var(--hair) var(--ink-3)}
.ec-input:focus{outline:0;box-shadow:inset 0 0 0 2px var(--brand-text),0 0 0 4px var(--brand-tint)}
textarea.ec-input{min-height:96px;resize:vertical}
.ec-help{font-size:var(--fs-sm);color:var(--ink-3)}
@media(max-width:899px){.ec-input{font-size:var(--fs-lg)}}
```

- Champ avec unité (CHF, %, personnes, min) : `.ec-affix`, l'unité est un `span` de 13 px `--ink-3` collé à droite **dans** le champ (`padding-right` calculé en `ch`), plutôt qu'écrite dans le label (« Prix en CHF, TVA incluse » devient label « Prix » + unité « CHF » + aide « TVA incluse »).
- Nombres entiers : `.ec-stepper` (− 12 +) sur 44 px, au lieu d'un champ texte `inputMode=numeric` (personnes min et max, adultes, enfants).
- Date et heure : champs natifs `type=date` / `type=time` restylés comme `.ec-input` (le sélecteur du navigateur reste natif, bon sur téléphone). Sélecteur de date maison : plus tard.
- Aucun `required` qui déclenche une bulle : voir 2.15.

### 2.8 Select stylé (tous les selects)

Un `select` natif ouvre une liste du système, qu'on ne peut pas habiller. On remplace **tous** les `<select>` de l'application par un composant `Selecteur` (client, environ 2 Ko) : un bouton, une liste dans un `popover`, un `<input type=hidden>` qui garde le formulaire fonctionnel.

- **Bouton** : comme `.ec-input`, avec à droite une bulle de 28 px (`--surface-muted`) contenant un chevron Phosphor `caret-down` ; il tourne de 180° à l'ouverture. Texte de la valeur à gauche, `--ink-3` si rien n'est choisi.
- **Liste** (`popover="auto"`, donc dans la couche supérieure : jamais coupée, jamais derrière une ligne) : fond `--surface`, coque fine (`box-shadow:0 0 0 var(--hair) var(--ring),var(--shadow-overlay)`), `border-radius:var(--radius-md)`, `padding:var(--space-2)`, `max-height:320px`, défilement interne.
- **Position** : sous le bouton, largeur = celle du bouton (mini 220 px), alignée à gauche ; **si l'espace en dessous est trop petit, elle s'ouvre vers le haut**. Calcul avec `getBoundingClientRect()` à l'ouverture, `position:fixed`. (CSS `anchor()` + `position-try-fallbacks:flip-block` est le plus propre, mais Firefox ne le gère pas encore : garder le calcul JavaScript.)
- **Options** : 44 px, `border-radius:var(--radius-sm)`, l'option choisie sur `--brand-tint` avec un `check` à droite ; survol `--surface-hover`.
- **Téléphone** : la liste s'ouvre en **feuille du bas** (comme le dialogue, 2.12) avec le label comme titre et des options de 48 px.
- Clavier : flèches, saisie de la première lettre, Entrée, Échap ; `role=combobox` sur le bouton, `role=listbox` / `role=option` sur la liste.
- Sans JavaScript : le `<select>` natif reste dans le HTML (balisage progressif) ; le composant le masque une fois monté.
- À utiliser quand il y a plus de 5 options. Entre 2 et 5 : contrôle segmenté ou cartes de choix. Rôle : cartes de choix.
- Filtre d'une liste (Offre dans Réservations) : s'applique **au choix**, sans bouton « Filtrer ».

### 2.9 Contrôle segmenté

Pour 2 à 5 choix exclusifs courts (À traiter / Traitées, Jour / Semaine / Mois, Français / Allemand / Anglais, Créneaux réguliers / Dates précises / Sur demande, mode de prix).

```css
.ec-seg{--n:3;--i:0;position:relative;display:inline-grid;grid-auto-flow:column;grid-auto-columns:1fr;padding:var(--space-1);border-radius:var(--radius-pill);background:var(--surface-muted)}
.ec-seg::before{content:"";position:absolute;inset:var(--space-1) auto var(--space-1) var(--space-1);width:calc((100% - 2 * var(--space-1)) / var(--n));border-radius:var(--radius-pill);
  background:var(--surface);box-shadow:0 0 0 var(--hair) var(--ring),var(--shadow-raised);translate:calc(var(--i) * 100%) 0;transition:translate var(--dur-move) var(--ease-spring)}
.ec-seg label{position:relative;display:grid;place-items:center;min-height:var(--control-sm);padding:0 var(--space-4);border-radius:var(--radius-pill);color:var(--ink-2);font:600 var(--fs-sm)/1 var(--font-ui);cursor:pointer;white-space:nowrap}
.ec-seg label:has(input:checked){color:var(--ink)}
.ec-seg input{position:absolute;opacity:0;pointer-events:none}
.ec-seg label:has(input:focus-visible){outline:2px solid var(--brand-text);outline-offset:2px}
.ec-seg:has(label:nth-child(2) input:checked){--i:1} .ec-seg:has(label:nth-child(3) input:checked){--i:2}
.ec-seg:has(label:nth-child(4) input:checked){--i:3} .ec-seg:has(label:nth-child(5) input:checked){--i:4}
```

- `--n` est posé en ligne par le composant (`style="--n:3"`). Les entrées sont des `radio` : la valeur part avec le formulaire, le clavier marche (flèches).
- La pastille active **glisse** (translation, ressort) : c'est le seul mouvement du composant. Seule `translate` est animée.
- Téléphone, plus de 3 libellés longs : la piste défile de côté avec un fondu à droite (déjà fait pour `.anchors`).
- Un compteur dans un libellé : `À traiter <span class="ec-count">2</span>`.
- Quand on peut en choisir **plusieurs** (langues parlées, jours de la semaine) : on n'utilise pas ce composant, mais des **puces à cocher** (`.ec-chip` avec un `check` à gauche quand c'est coché, `role=checkbox` sémantique par `<input type=checkbox>` caché). Raison : le segmenté dit « un seul », la puce avec coche dit « plusieurs ».

### 2.10 Cartes de choix (le rôle, le type d'offre)

Répond au retour de Sam sur l'équipe : un choix exclusif où chaque option **s'explique**.

```css
.ec-choices{display:grid;gap:var(--space-2);grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}
.ec-choice{position:relative;display:grid;grid-template-columns:var(--bubble) 1fr;gap:var(--space-1) var(--space-3);align-items:start;min-height:72px;padding:var(--space-3) var(--space-4) var(--space-3) var(--space-3);
  border-radius:var(--radius-lg);background:var(--surface);box-shadow:inset 0 0 0 var(--hair) var(--line-control);cursor:pointer;transition:box-shadow var(--dur-touch) var(--ease-spring),background var(--dur-touch) var(--ease-spring),transform var(--dur-touch) var(--ease-spring)}
.ec-choice:active{transform:scale(var(--press))}
.ec-choice .ec-bub{grid-row:1/3;background:var(--surface-muted);color:var(--ink-2)}
.ec-choice b{font:700 var(--fs-md)/1.2 var(--font-display);font-stretch:104%}
.ec-choice span{font-size:var(--fs-sm);color:var(--ink-2)}
.ec-choice:has(input:checked){background:var(--brand-tint);box-shadow:inset 0 0 0 2px var(--brand-text)}
.ec-choice:has(input:checked) .ec-bub{background:var(--brand);color:var(--on-brand)}
.ec-choice:has(input:checked)::after{content:"";position:absolute;top:var(--space-3);right:var(--space-3);width:20px;height:20px;border-radius:50%;background:var(--brand-text) center/12px no-repeat}  /* coche : icône via mask, voir 6 */
.ec-choice input{position:absolute;opacity:0}
.ec-choice:has(input:focus-visible){outline:2px solid var(--brand-text);outline-offset:3px}
```

- Une carte = une option : icône dans sa bulle, nom en Archivo, une phrase. L'option choisie : fond teinté cornalin, anneau de 2 px, bulle pleine, coche en coin. Jamais un rond de bouton radio visible.
- Une option est **toujours** présélectionnée (le rôle par défaut est « Accueil », le moins puissant) : pas d'état vide qui bloque.
- Dans un panneau étroit (340 px) ou un dialogue : une colonne.

### 2.11 Menu déroulant (le « … »)

Cause du bug : `details > .ec-menu` est positionné en `absolute` dans la ligne ; la ligne suivante (`.tr .lift{z-index:1}`) passe devant, et rien ne le garde dans l'écran.

Solution : l'**API Popover**. Le menu est un élément `popover="auto"` ouvert par `popovertarget` : il vit dans la couche supérieure du navigateur, au-dessus de toute ligne, sans `z-index`.

```css
.ec-menu{position:fixed;inset:auto;margin:0;border:0;width:var(--menu-w);padding:var(--space-2);border-radius:var(--radius-md);background:var(--surface);color:var(--ink);
  box-shadow:0 0 0 var(--hair) var(--ring),var(--shadow-overlay);opacity:0;transform:scale(.94);transform-origin:var(--ox,100%) var(--oy,0);
  transition:opacity var(--dur-pop) var(--ease-spring),transform var(--dur-pop) var(--ease-spring),overlay var(--dur-pop) allow-discrete,display var(--dur-pop) allow-discrete}
.ec-menu:popover-open{opacity:1;transform:none}
@starting-style{.ec-menu:popover-open{opacity:0;transform:scale(.94)}}
.ec-menu :is(a,button){display:flex;align-items:center;gap:var(--space-3);width:100%;min-height:var(--touch-min);padding:var(--space-2) var(--space-3);border-radius:var(--radius-sm);font:500 var(--fs-sm)/1.3 var(--font-ui);text-align:left}
.ec-menu :is(a,button):hover,.ec-menu :is(a,button):focus-visible{background:var(--surface-muted);outline:0}
.ec-menu .is-danger{color:var(--danger-text)}
```

- **Position** : un petit script (10 lignes) à l'ouverture (`toggle` event) : bord droit du menu = bord droit du bouton `…` ; dessous, sauf si l'espace manque (`innerHeight - bas du bouton < hauteur du menu + 12`), alors dessus (`--oy:100%`). Au défilement ou au redimensionnement : fermer.
- **Téléphone** : même menu, mais en feuille du bas si le menu a plus de 3 entrées.
- Bouton `…` : rond, 44 px, `--ink-3`, fond `--surface-muted` à l'ouverture (`aria-expanded`).
- Contenu du menu d'une offre : Modifier · Créneaux (sous-texte « Heures, dates, fermetures ») · Dupliquer · filet · Archiver (danger). Le sous-texte passe sous le libellé, aligné à gauche (aujourd'hui « Disponibilités » est centré par erreur, voir `menu-offre-ordi.png`).
- Remplacer `.menu-offre` (`details`) par ce composant dans `menu-offre.tsx`.

### 2.12 Dialogue

Élément `<dialog>` natif avec `showModal()` : focus piégé, Échap, `::backdrop`.

```css
dialog.ec-dialog{width:min(520px,calc(100% - var(--space-8)));max-height:calc(100dvh - var(--space-8));padding:var(--pad-shell);border:0;border-radius:var(--radius-shell);background:var(--surface-side);color:var(--ink);
  box-shadow:0 0 0 var(--hair) var(--ring),var(--shadow-overlay);opacity:0;transform:translateY(var(--space-3)) scale(.98);
  transition:opacity var(--dur-pop) var(--ease-spring),transform var(--dur-move) var(--ease-spring),overlay var(--dur-pop) allow-discrete,display var(--dur-pop) allow-discrete}
dialog.ec-dialog[open]{opacity:1;transform:none}
@starting-style{dialog.ec-dialog[open]{opacity:0;transform:translateY(var(--space-3)) scale(.98)}}
dialog.ec-dialog::backdrop{background:var(--scrim)}                    /* pas de flou : le contenu derrière défile */
dialog.ec-dialog>.ec-core{border-radius:var(--radius-core);background:var(--surface);padding:var(--space-6);overflow:auto;max-height:inherit}
@container app (max-width:899px){
  dialog.ec-dialog{width:100%;max-width:none;margin:auto 0 0;border-radius:var(--radius-shell) var(--radius-shell) 0 0;transform:translateY(100%)}
  dialog.ec-dialog>.ec-core{padding:var(--space-4) var(--space-4) max(var(--space-6),env(safe-area-inset-bottom,0px))}
}
```

- Titre Archivo 20 px, phrase d'explication, pied à droite : « Annuler » (discret) puis action. Téléphone : deux boutons pleine largeur.
- **Où l'utiliser** : confirmer ce qui ne se rattrape pas (retirer une personne, annuler une réservation payée), ajouter une personne à l'équipe, quitter une étape sans enregistrer. Pour le reste (valider, archiver), on agit et le toast propose « Annuler » (principe 5 du design system).
- Remplace `.ov` / `.ov-sheet` de `application.css`.

### 2.13 Toast

Reste un élément `popover="manual"` (couche supérieure). Remplace `.toast` + `.ec-toast`.

```css
.ec-toast{position:fixed;left:50%;translate:-50% 0;bottom:var(--space-6);margin:0;border:0;width:max-content;max-width:min(520px,calc(100vw - var(--space-8)));
  display:flex;align-items:center;gap:var(--space-3);padding:var(--space-1) var(--space-1) var(--space-1) var(--space-1);border-radius:var(--radius-pill);
  background:var(--toast-bg);color:var(--toast-ink);box-shadow:var(--shadow-overlay);font:500 var(--fs-sm)/1.3 var(--font-ui);
  opacity:0;transform:translateY(var(--space-3));transition:opacity var(--dur-pop) var(--ease-spring),transform var(--dur-move) var(--ease-spring),overlay var(--dur-pop) allow-discrete,display var(--dur-pop) allow-discrete}
.ec-toast:popover-open{opacity:1;transform:none}
@starting-style{.ec-toast:popover-open{opacity:0;transform:translateY(var(--space-3))}}
.ec-toast .ec-bub{background:var(--ok-mark);color:var(--toast-bg)}          /* bulle de réussite : coche */
.ec-toast--erreur .ec-bub{background:var(--danger-bubble);color:var(--on-danger)}
.ec-toast :is(button,a){min-height:var(--touch-min);padding:0 var(--space-3);font-weight:700;text-decoration:underline;text-underline-offset:4px;white-space:nowrap}
@container app (max-width:899px){.ec-toast{bottom:calc(var(--nav-h) + var(--nav-gap) * 2 + env(safe-area-inset-bottom,0px))}}
```

- Contenu : bulle ronde 36 px avec coche, **une phrase** qui dit ce qui s'est passé et pour qui (« Réservation confirmée. Famille Vouilloz est prévenue. »), action « Annuler » quand l'action se rattrape. Durée : 4,2 s, 7 s avec « Annuler » (valeurs existantes `DUREE_MESSAGE_MS`). Pause au survol et au focus. `role=status` (`role=alert` pour une erreur, qui reste 7 s).
- **Après une action** : le flux est « action serveur → `redirect` vers la page d'où l'on vient → toast ». La page d'origine voyage dans un paramètre `retour` (chemin relatif, contrôlé côté serveur : doit commencer par `/cave/<slug>/` ; sinon repli sur la liste parente). Les liens d'ouverture d'un détail ajoutent `?retour=…` (la page Disponibilités le fait déjà via `<input name="retour">`). Le message part dans `?fait=` comme aujourd'hui, `Toast` le retire de l'adresse (déjà fait).

### 2.14 Loader en filigrane (action qui n'est pas une navigation)

Pour : lire un message par l'IA, traduire, relire, dicter, créer l'offre depuis une dictée. Rien d'écrit en cas d'échec (règle de `performance.md`).

```css
.ec-veil{position:absolute;inset:0;z-index:var(--z-sticky);display:grid;place-items:center;align-content:center;gap:var(--space-2);border-radius:inherit;
  background:color-mix(in srgb,var(--surface) 78%,transparent);animation:ec-veil-in var(--dur-pop) var(--ease-spring) both}
.ec-veil .ec-loader{opacity:.9}
@keyframes ec-veil-in{from{opacity:0}}
```

- Le parent (la carte ou le formulaire en cours) porte `position:relative`. Le composant `<AttenteIA texte="L'assistant lit le message…">` rend le voile **dans** la zone concernée (pas toute la page, sauf pour une navigation) avec `<Loader taille="lg" texte={…}/>` (`src/composants/loader.tsx`, inchangé).
- **Fond désactivé** : la zone dessous reçoit `inert` (rien ne se clique, ni au clavier) et `aria-busy="true"` ; le voile porte `role=status`. Le voile arrive immédiatement (pas de délai de 300 ms : l'utilisateur vient de cliquer), en fondu de 220 ms.
- « Filigrane » = le nom EnCave en cornalin, 90 % d'opacité, sur un voile à 78 % de `--surface` : on devine encore le formulaire derrière, mais il est inactif. Le texte sous le loader est en `--ink-2` (7,9:1).
- Après 8 s : le texte devient « Ça prend plus longtemps que prévu. » et un bouton discret « Annuler » apparaît ; à 20 s, abandon, message d'erreur dans le toast, rien écrit.
- Navigation entre pages : **pas** de voile ni de `loading.tsx` (D-056). Un indicateur discret sur le lien touché (`useLinkStatus`) : la pilule du menu passe à `opacity:.6` et un point `--brand` palpite. À mesurer avant de garder.
- Dans l'assistant (conversation) : pas de voile, une bulle « EnCave écrit… » avec `Loader taille="sm"`, car on peut continuer à lire.

### 2.15 Messages d'erreur de champ (fin des bulles du navigateur)

- `<form noValidate>` partout : plus aucune bulle native. Les attributs `required`, `min`, `max`, `type=email` restent pour la sémantique et le clavier mobile, mais c'est **notre** validation qui parle.
- À l'envoi (et à la sortie du champ après une première erreur) : on valide côté client avec les mêmes règles que le serveur (zod, déjà utilisé côté serveur : exporter le schéma). Le serveur revalide toujours.
- Un champ en erreur :

```css
.ec-field.is-error .ec-input{box-shadow:inset 0 0 0 2px var(--danger-text)}
.ec-error{display:flex;gap:var(--space-2);align-items:flex-start;color:var(--danger-text);font:500 var(--fs-sm)/1.35 var(--font-ui);animation:ec-err var(--dur-pop) var(--ease-spring)}
.ec-error .ec-icon{width:16px;height:16px;margin-top:1px}      /* warning-circle */
@keyframes ec-err{from{opacity:0;transform:translateY(-4px)}}
```

- Attributs : `aria-invalid="true"`, `aria-describedby` vers le message, `role=alert` sur le message. Au premier envoi raté : focus sur le **premier** champ en erreur, `scrollIntoView({block:"center"})` (`scroll-margin-top` pour passer sous la barre).
- Résumé en haut **seulement si plus de deux erreurs** : bandeau `--warn-tint` « 3 choses à corriger » avec des liens vers les champs. Pas de « Rien n'est publié » seul, qui ne dit rien (voir `erreur-offre-ordi.png`).
- Texte : dit quoi faire, sans reproche, sans « invalide » : « Donne un titre en français. », « Entre un prix, par exemple 25. », « Ajoute au moins une heure. », « Cette adresse e-mail a l'air incomplète. »
- Dans le formulaire en étapes : « Continuer » valide **l'étape** ; l'étape en erreur porte un point `--danger-text` dans la liste des étapes.

### 2.16 Pastilles d'état

```css
.ec-pill{display:inline-flex;align-items:center;gap:6px;min-height:24px;padding:0 var(--space-2) 0 6px;border-radius:var(--radius-pill);font:600 var(--fs-xs)/1 var(--font-ui);white-space:nowrap}
.ec-pill::before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.7}
.ec-pill--attention{background:var(--attention-tint);color:var(--attention-ink);box-shadow:inset 0 0 0 var(--hair) var(--attention-line)}
.ec-pill--ok{background:var(--ok-tint);color:var(--ok-ink)} .ec-pill--info{background:var(--info-tint);color:var(--info-ink)}
.ec-pill--warn{background:var(--warn-tint);color:var(--warn-ink)} .ec-pill--cancel{background:var(--brand-tint);color:var(--brand-text)}
.ec-pill--neutral{background:var(--surface-muted);color:var(--ink-2)}
.ec-pill--draft{background:none;color:var(--ink-2);box-shadow:inset 0 0 0 var(--hair) var(--line-control)}
```

Un point de couleur plus **le mot** (l'état n'est jamais seulement une couleur). Correspondance : Demandée = attention, Confirmée = ok, À chiffrer = attention, Annulée = cancel, Passée = neutral, Brouillon = draft, Réponse à relire = attention, À traiter à la main = warn, Payée = ok, Remboursée = info. Langue : `.ec-tag` (FR, DE, EN) en pilule neutre 12 px, `letter-spacing:.04em` ; une langue à faire = anneau pointillé `--attention-mark`.

### 2.17 Autres petits composants

- **Switch** (alertes e-mail, options oui/non) : piste 44 × 26, pouce blanc, courbe de ressort, piste `--brand` quand actif ; ligne cliquable de 56 px (libellé, aide, switch à droite).
- **Stepper de nombre** : deux boutons ronds de 44 px (−, +) autour d'un chiffre `--fs-kpi`.
- **Barre de remplissage** (`.ec-meter`) : piste 6 px `--surface-muted`, remplissage `--ink-3` ; `--brand-text` au-dessus de 80 % ; animation en `transform:scaleX`.
- **Bandeau** (`.banner`) : coque pleine couleur sans filet gris, icône dans bulle 36 px, un seul bouton à droite.
- **Avatar** : rond 36 px, initiales Geist 600, `--surface-muted`.
- **Illustration vide / vignette d'offre sans photo** : remplacer l'icône barrée pointillée (`image-broken`) par une vignette dessinée à partir des `--il-*` (verre et grappe) : une offre sans photo ne doit pas avoir l'air cassée.

---

## 3. Écran par écran

Légende : **P1** = retour de Sam, **P2** = gros gain, **P3** = finition. Les noms de fichier renvoient aux captures `avant/` (`-ordi` = 1280, `-tel` = 390). La coquille (2.1) et les tokens s'appliquent à tous : les lignes ci-dessous ne répètent pas « nouvelle palette ».

### 3.01 Aujourd'hui (vigneron, tél d'abord) · `01-aujourdhui`
- **P2** Ordinateur : deux colonnes (`minmax(0,1fr) var(--aside-w)`). À gauche la **liste du jour** (un double bord par créneau : heure Archivo 20 px, nom de l'offre, jauge `2 / 12`, lignes de visiteurs, « Ajouter des visiteurs » en discret). À droite, collée en haut (`position:sticky`), la carte **À faire** (coque or) et trois chiffres (personnes attendues, créneaux, demandes). Aujourd'hui tout est dans une colonne de 980 px sans hiérarchie.
- **P2** Téléphone : ordre inchangé (À faire d'abord, c'est le principe du produit), mais « Nouvelle réservation » devient une pilule primaire avec bulle `plus`, **fixe en haut à droite du titre** à 44 px et non plus pleine largeur de 48 px.
- **P2** « Arrivé » / « Absent » : deux boutons d'une même paire segmentée (`Arrivé` avec bulle `check`) ; une fois touché, la ligne prend `--ok-tint` et le toast propose « Annuler ».
- **P3** Corriger le chevauchement du titre de groupe « À faire » avec le sous-titre (la capture montre les deux collés, `margin-top` manquant sur `.grp`).
- **P3** Le sous-titre « 6 personnes attendues sur 4 créneaux · il est 18:15 » : l'heure passe dans une pastille discrète à droite, pas dans la phrase.

### 3.02 Demandes, liste · `02-demandes`
- **P1** **La liste prend toute la place.** Sans demande ouverte : la liste occupe toute la largeur du contenu (1200 px max) sous forme de tableau dense : canal (icône ronde) · expéditeur · aperçu du message (une ligne, coupée proprement) · pastilles (État, Langue) · heure. Une ligne de 64 px.
- **P1** **Liste + détail côte à côte.** Quand on ouvre une demande (route `/demandes/[id]`, inchangée), la mise en page passe à `grid-template-columns:var(--list-w) minmax(0,1fr)` : la liste se resserre à gauche (400 px, lignes en deux lignes : nom + heure / aperçu + pastilles), le détail prend le reste. Le changement de largeur n'est **pas animé en CSS** (on n'anime pas une colonne) : on utilise la **View Transitions API** (`view-transition-name:liste` sur la liste, `detail` sur le détail, `@view-transition{navigation:auto}` ou `document.startViewTransition` autour du `router.push`), le navigateur interpole alors des instantanés avec le ressort `--ease-spring` (déjà prévu dans l'essai : `::view-transition-group(*)`). Sans support : bascule instantanée, sans casse.
- **P1** Le même composant de ligne se met en deux modes par `container-type:inline-size` sur la liste : large (> 640 px) = colonnes ; étroit = deux lignes. Pas de media query, pas de deuxième composant.
- **P2** La ligne choisie : fond `--surface-muted` avec une barre cornalin de 3 px à gauche. Navigation clavier : flèches haut et bas changent de demande.
- **P2** Le contrôle segmenté `À traiter 3 / Traitées` se place dans l'en-tête de la liste (pas de la page) pour que le détail ne le porte pas.
- **P2** Le pied « 1 message sans rapport… » : ligne `.ec-well` avec icône `shield-check`. « Coller un message reçu » : bouton secondaire (bulle `clipboard`) qui ouvre un dialogue avec zone de texte ; pendant la lecture, **loader en filigrane** sur le dialogue (« L'assistant lit le message… »).
- **P3** État vide « Rien à traiter » : creux avec coche.

### 3.03 Demande, détail · `03-demande`
- **P1** Le détail s'affiche dans la colonne de droite avec la liste à gauche (voir 3.02). Sur téléphone : plein écran, retour par `← Demandes` (le contrôle À traiter / Traitées **disparaît** du détail).
- **P1** « Ta réponse » : zone de saisie en double bord, avec en dessous « Classer sans répondre » (secondaire) et « Envoyer la réponse » (primaire, bulle `paper-plane-tilt`). **Après envoi ou classement : retour à la liste** et toast « Réponse envoyée à Luc. » (ou « Demande classée. [Annuler] »).
- **P1** « Lire par l'IA » / « Traduire » / « Relire » : loader en filigrane **sur la carte concernée** (« Ce que l'assistant a compris »), fond inactif.
- **P2** « Ce que l'assistant a compris » : tableau clé / valeur en deux colonnes ; chaque « Pas trouvé » devient un champ à compléter sur place (Selecteur d'offre, champ date, stepper personnes) plutôt qu'une pastille morte. Bouton principal « Créer la réservation » prérempli quand tout est trouvé.
- **P2** Message du visiteur : bulle `--surface-muted` à gauche, réponse de la cave : bulle `--brand-tint` à droite (déjà `bubble--out`).
- **P3** « Fiche du visiteur » : pilule discrète dans l'en-tête, pas un lien souligné dans une ligne de métadonnées.

### 3.04 Agenda, jour · `04-agenda` (vigneron : tél d'abord)
- **P2** Dessus : flèches précédent/suivant en boutons ronds de 44 px, date au centre, `Jour / Semaine / Mois` en segmenté à droite ; « Fermetures » reste un secondaire avec bulle `lock`.
- **P2** Ordinateur : la liste de créneaux (aujourd'hui 760 px) prend 1fr ; un créneau = un double bord, heure Archivo, nom, durée, jauge, pastille d'état (Passé, Complet, Ouvert) ; les réservations sont des lignes à filet, pas des petites cartes dans la carte (c'est une carte dans une carte aujourd'hui).
- **P2** Créneau vide : une ligne « Personne pour l'instant · 10 places libres » et le bouton « Inscrire » (secondaire, bulle `plus`) au lieu d'un grand vide.
- **P3** Texte d'aide en bas : passer dans un `.ec-well` replié sur ordinateur (`details`), visible sur téléphone au premier usage seulement.

### 3.05 Agenda, semaine et mois · `05-agenda-semaine` (extra : `agenda-semaine-ordi.png`, `agenda-mois-ordi.png`)
Note : la capture `05-agenda-semaine-*` de l'état actuel est identique au jour (le paramètre `?vue=semaine` n'est pas pris en compte) ; les bonnes vues sont dans `extra/`.
- **P2** Semaine : un seul double bord autour de la grille ; colonnes séparées par filet ; aujourd'hui = en-tête cornalin souligné + colonne `--brand-tint` à 40 %. Créneaux = pilules arrondies (`--radius-sm`) avec **barre de couleur à gauche** (type) plutôt qu'un fond rose pâle : lisible et plus calme. Les jours passés restent atténués (`opacity:.6`), mais le texte garde 4,5:1 (n'atténuer que le fond, pas le texte).
- **P2** Légende : sous la grille, en pastilles, pas en carrés colorés.
- **P3** Mois : cellule du jour = rond cornalin (déjà), jauge fine ; « Fermé » en motif hachuré discret. Sur 390 px : ne montrer que le nombre et un point, le détail s'ouvre au toucher dans un dialogue du bas.

### 3.06 Réservations, liste · `06-reservations`
- **P1** **Select « Offre » stylé** (2.8), qui filtre au choix : le bouton « Filtrer » disparaît. La recherche filtre à la frappe (délai 300 ms).
- **P1** Filtres d'état : segmenté `À traiter 2 · À venir · Passées · Annulées · Toutes` (au lieu de 5 puces roses).
- **P2** La recherche, le select et les filtres tiennent **sur une seule ligne** à 1280 px : recherche (flex), select (240 px), segmenté.
- **P2** Un seul double bord autour du tableau ; groupes par jour (`.grp-title` : « Demain · samedi 5 décembre · 10 pers. ») ; colonnes Heure · Visiteur (nom + ligne de détails) · Offre · Canal (icône + mot) · État (pastille) · Montant (droite, tabulaire). Les lignes à traiter portent une barre or de 3 px à gauche.
- **P2** Téléphone : une carte double bord par réservation (heure, nom, ligne de détails, offre, pastille, montant) ; le select d'offre et le segmenté sont **sous** la recherche, le segmenté défile de côté.
- **P3** « Montants en CHF, TVA incluse. » : en pied du tableau, dans la coque.

### 3.07 Réservation, détail · `07-reservation`
- **P1** Les actions **valider / refuser / modifier** : « Confirmer la réservation » primaire (bulle `check`), « Modifier » secondaire (bulle `pencil-simple`), « Refuser » secondaire danger. Après Confirmer ou Refuser : **retour à la liste d'où l'on vient** (`retour`) et toast « Réservation confirmée. Famille Vouilloz est prévenue. [Annuler] ». Refuser demande un dialogue (le visiteur est prévenu : ça ne se rattrape qu'en le recontactant) avec un champ « Un mot pour le visiteur (facultatif) ».
- **P2** Deux colonnes `minmax(0,1fr) var(--aside-w)` en double bord ; le bandeau « À valider : les places sont tenues encore 48 h » reste en coque or, avec un compteur d'heures qui bascule en `--warn-tint` sous 6 h.
- **P2** Tableau de détails (Offre, Quand, Personnes, Langue…) : valeurs en `--ink`, libellés `--ink-3`, liens (offre, visiteur) en cornalin non soulignés avec flèche ; pas de soulignement partout.
- **P3** Historique : ligne du temps avec points reliés par un filet (`--line`) ; le dernier événement en `--brand`.

### 3.08 Nouvelle réservation (vigneron : tél d'abord) · `08-nouvelle-resa`
- **P2** Une seule page, pensée pour 30 secondes : **Offre** en liste de choix compacts (nom + prix, une ligne de 52 px, un seul choix) au lieu de 5 pastilles qui s'empilent sur téléphone ; **Jour** en bande défilante de cartes jour (jour de la semaine + numéro, 56 × 64 px, aimantées avec `scroll-snap`), « Demain » préselectionné ; **Heure** en grille de pastilles 44 px avec « 12 libres » dessous en `--ink-3` ; **Personnes** : deux steppers (adultes, enfants) ; **Nom** et **Téléphone ou e-mail** ; « Options » (langue, canal, remarque) replié.
- **P2** Total fixe : barre d'actions fixe (2.4) « 50 CHF · [Enregistrer et confirmer] » (primaire, bulle `check`). Sur ordinateur : colonne de droite `Récapitulatif` (double bord, collée) avec offre, date, heure, personnes, total, bouton ; le formulaire à gauche reste à 640 px.
- **P1** Après enregistrement : retour à Aujourd'hui (ou à la page d'origine) + toast « Réservation enregistrée. [Annuler] ».
- **P3** Les chiffres libres du créneau choisi apparaissent en `--danger-text` sous 3 places.

### 3.09 Offres, liste · `09-offres` (essai `o1-backoffice.html` déjà validé comme direction)
- **P1** **Menu « … » en popover** (2.11) : plus de coupure, plus de passage derrière la liste ; ouvert vers le haut quand l'espace manque. Sous-textes alignés à gauche. Ajouter l'entrée **Créneaux**.
- **P1** « Nouvelle offre » mène au parcours en étapes (section 4). « Dicter » reste un secondaire (bulle `microphone`).
- **P2** Reprendre la mise en page de l'essai : groupe « À régler » en coque or, tableau des offres réservables dans un seul double bord, vignette 48 px (jamais l'icône pointillée barrée), pastilles de langue, jauge. La colonne « Prix » ne passe plus à la ligne (« 480 CHF le groupe » sur une ligne, « 25 CHF par personne · enfant gratuit » en deux niveaux).
- **P2** Le groupe « À régler » : aujourd'hui une offre « Publiée, sans créneau » cohabite avec un brouillon ; avec le nouveau parcours (créneaux dans la création), l'état « sans créneau » ne se fabrique plus pour les nouvelles offres. On le garde pour les anciennes, avec le bouton « Ajouter des créneaux » qui ouvre la nouvelle étape Créneaux (section 4.5), pas une autre page.
- **P2** Après archivage / restauration / duplication : toast avec « Annuler » (déjà prévu par `?fait=archivee&offre=`).
- **P3** « Archivées 1 » : groupe replié, titre en pilule de 44 px.

### 3.10 Offre, fiche (édition) · `10-offre`
- **P2** Ordinateur : deux colonnes. À gauche, les sections en double bord (L'essentiel, Textes, Prix, Paiement, Déroulement, Lieu et photos, **Créneaux**, Réservation). À droite, collés en haut : **sommaire des sections** (liste verticale avec point d'état) et **aperçu visiteur** de l'offre (la carte de la page `/r/…`). Les ancres horizontales (`.anchors`) disparaissent sur ordinateur, restent en haut défilantes sur téléphone.
- **P1** **Créneaux dans la fiche** : une section « Créneaux » (le même composant que l'étape 4 de la création, 4.5) ; le lien vers la page Disponibilités ne sert plus qu'aux **fermetures** et aux **incompatibilités**, ouverts depuis « Plus de réglages de créneaux ».
- **P1** Après « Enregistrer » : retour à la liste des offres + toast « Offre enregistrée. » (aujourd'hui on reste sur la fiche avec `?fait=enregistree`). Garder « Enregistrer et continuer » en menu secondaire du bouton pour qui veut rester.
- **P1** Les `select` (durée, délai minimum, annulation) : Selecteur (2.8). Le **type d'offre** et le **mode de prix / paiement / confirmation** : cartes de choix (2.10) ou segmenté (2.9), plus de pastilles roses ni de boutons radio nus.
- **P2** Textes : le segmenté de langue (Français / Allemand / Anglais) avec une pastille `à faire` ; bouton « Traduire avec l'IA » (bulle `translate`, primaire de la section) : loader en filigrane sur la section, résultat à relire (bandeau `--ai-tint` « Traduit par l'IA : à relire »).
- **P3** Barre d'enregistrement : îlot flottant (2.4).

### 3.11 Nouvelle offre · `11-nouvelle-offre`
Voir la section 4 (parcours en étapes). En résumé : 6 étapes, créneaux inclus, enregistrement puis retour à la liste, toast. **P1.**

### 3.12 Disponibilités · `12-dispos`
- **P1** Le contenu « Quand peut-on la réserver » devient le composant **Créneaux** (4.5), partagé avec la création et la fiche. Cette page ne garde que **Fermetures** (liste + « Ajouter une fermeture », dialogue) et **Incompatibilités** (puces à cocher).
- **P2** « Jours » : sept puces `Lun…Dim` à cocher (avec coche), au-dessus d'une liste d'heures ; « Ajouter cette heure » : champ heure + bouton discret `plus`. Aujourd'hui, l'ordre est flou (jours d'abord, heure ensuite, sans voir le résultat).
- **P2** À droite : « Prochains créneaux » avec les 5 prochaines dates calculées en direct (la capture montre « Aucun créneau à venir » sans lien avec ce qu'on tape).

### 3.13 Visiteurs · `13-visiteurs`
- **P2** Un seul double bord, lignes de 60 px : avatar initiales + nom, contact (icône e-mail ou téléphone), langue (`.ec-tag`), nombre de réservations, dernière ou prochaine, flèche. Ligne cliquable. Recherche en tête de tableau (champ de 44 px, icône `magnifying-glass`).
- **P3** Le pied de page sur les données (« Ses données restent chez la cave ») dans un `.ec-well` avec icône `shield-check`.

### 3.14 Paiements · `14-paiements`
- **P2** Trois chiffres clés en double bord (Encaissé, Remboursé, Net) : étiquette 12 px `--ink-3`, chiffre Archivo 28 px ; Net en `--brand-text`. Sélecteur de mois : `‹ décembre 2026 ›` en deux boutons ronds de 44 px.
- **P2** « Exporter pour la comptabilité » : secondaire à droite de l'en-tête (bulle `download-simple`), plus sous la description.
- **P2** Bandeau « Mode essai » : coque `--info-tint` avec icône ; état vide avec une phrase et le lien vers Réglages, Paiement. Tableau des paiements (date, visiteur, offre, montant, état) pour quand il y en aura : même composant que Réservations.

### 3.15 Assistant (vigneron : tél d'abord) · `15-assistant`
- **P2** Ordinateur : colonne centrale de 720 px dans un double bord, historique au-dessus, **zone de saisie en coque** (pilule de 52 px avec micro et envoi en bulles rondes) collée en bas de la colonne. Aujourd'hui la page est un grand vide blanc de 1280 × 860.
- **P2** Suggestions (« Qui vient demain ? ») : puces à une ligne qui défilent de côté ; une seule ligne sur téléphone.
- **P2** Bulles : utilisateur en `--brand` à droite, assistant en `--surface-muted` à gauche avec l'avatar `--ai-tint` ; une proposition d'action de l'assistant = carte double bord avec « Confirmer » (primaire) / « Modifier » (secondaire) : **l'IA propose, la cave décide**.
- **P2** Attente de la réponse : bulle « L'assistant écrit… » avec `Loader taille="sm"`, pas de voile.
- **P3** Micro : bouton rond de 52 px sur téléphone, onde animée `--danger-text` pendant l'enregistrement (existe : `wave`), à passer en `transform:scaleY`.

### 3.16 Réglages, Messages · `16-reglages-messages`
- **P2** Sous-navigation des réglages : segmenté à 5 entrées (Messages, Assistant, Module du site, Équipe, Paiement) ; sur téléphone il défile de côté avec fondu à droite.
- **P2** « Messages au visiteur » : un tableau dans un double bord ; chaque ligne = nom du message + phrase, puis trois boutons de langue `FR ›` `DE ›` `EN ›` (44 px, secondaires `--sm`) ; la langue qui n'a pas de texte porte un point `--attention-mark`.
- **P2** « Alertes et expéditeur » : les cinq alertes deviennent des **switches** en lignes (aujourd'hui, ce sont cinq pastilles roses où l'on ne sait pas laquelle est active). Le paragraphe WhatsApp : `.ec-well` ou `details` « Pourquoi pas WhatsApp pour l'instant ».
- **P3** Bandeau « Mode essai » : coque `--info-tint`, mot « 6 prêts à partir » en pastille.

### 3.17 Réglages, Équipe · `17-equipe` (extra : `equipe-tel.png`)
- **P1** **Le choix du rôle en cartes** (2.10), avec dans chaque carte le nom (Propriétaire, Bureau, Accueil), une phrase, et trois pastilles d'accès (« Règle tout », « Offres et réservations », « Agenda et arrivées »). Présélection : Accueil.
- **P1** Tableau des membres dans un double bord : avatar, nom + e-mail, **rôle** (Selecteur compact qui enregistre au choix, toast « Rôle changé. [Annuler] » ; plus de bouton « Changer le rôle »), « … » avec « Retirer » (dialogue de confirmation : « Retirer Léa ? Elle ne pourra plus entrer dans la cave. »). Le propriétaire connecté ne peut pas se retirer (menu sans cette entrée, texte « toi »).
- **P1** « Ajouter une personne » : bouton primaire dans l'en-tête (bulle `user-plus`) qui ouvre un **dialogue** : Nom, Adresse e-mail, Rôle (3 cartes en une colonne), « Ajouter » (primaire). Ensuite le dialogue se ferme, toast « Léa est ajoutée. Donne-lui l'adresse ci-dessous. ».
- **P2** « L'adresse à donner » : carte avec le lien et « Copier » (bouton secondaire, bulle `copy`, qui devient `check` 2 s).

### 3.18 Réglages, Module du site · `18-site`
- **P2** Les deux modes (« Un bouton Réserver » / « Le calendrier dans la page ») en **cartes de choix** avec un petit schéma de chacun. Bloc de code : `.ec-well` monospace avec « Copier » en haut à droite. Mon site est fait avec WordPress / Wix / Autre : segmenté, puis les étapes numérotées avec numéros ronds.
- **P2** « Couleurs de la cave » : champ couleur + aperçu en direct d'un bouton et d'un en-tête avec la couleur choisie (le contraste du texte posé dessus se calcule et s'affiche : « Texte clair »).
- **P3** « Protections » : liste avec coche `--ok-mark`, une phrase par ligne. QR : double bord avec « Télécharger » (secondaire).

### 3.19 Page visiteur `/r/trois-murets` (tél d'abord) · `19-visiteur-page` (ordi et tél)
Voir 3.22 plus bas : section dédiée « Page visiteur ».

### 3.20 Connexion · `20-connexion` (extra : `connexion-ordi.png`, `connexion-code-ordi.png`)
Note : la capture `20-connexion-*` de l'état actuel montre Aujourd'hui (la session était ouverte) : les vraies pages sont dans `extra/`.
- **P2** Carte centrée de 400 px en double bord sur le canvas : mot EnCave, titre Archivo « Se connecter », champ e-mail 52 px, pilule primaire « Recevoir un code » (bulle `arrow-right`). Aujourd'hui, le formulaire est collé en haut à gauche d'une colonne, sans cadre, sur gris.
- **P2** Écran du code : **six cases** de 52 px (saisie qui avance seule, collage du code complet), « Entrer » primaire, « Changer d'adresse ou recevoir un nouveau code » en discret. Le code de démonstration reste dans un bandeau `--info-tint`.
- **P2** Erreur de code : message de champ (2.15) « Ce code n'est pas bon. Il reste 2 essais. », cases en `--danger-text`, pas d'alerte du navigateur.
- **P3** À l'envoi : loader en filigrane très court ou état `aria-busy` sur le bouton ; la phrase « Tu restes connecté 60 jours… » en `--ink-3` sous la carte.

### 3.21 Plus (téléphone seulement) · pas de capture dédiée
- **P2** Grille de six cartes (Réservations, Offres, Visiteurs, Paiements, Assistant, Réglages) : icône dans bulle, nom, une ligne. 2 colonnes à 390 px, chaque carte à 96 px de haut minimum. Remplace la liste actuelle.

### 3.22 Page visiteur : proposition « moderne et sexy » (390 px d'abord)
Contexte : aujourd'hui, un gabarit gris et blanc en Inter (la police du reste de l'app), quatre ronds numérotés, quatre cartes de texte, un en-tête avec un « C » dans un rond. Le visiteur compare avec Airbnb ou GetYourGuide ; la page est la vitrine de la cave.

- **Palette et thème de la cave** : fond `--canvas` crème ; la **couleur principale de la cave** (réglage de 3.18) réécrit `--brand`, `--brand-press`, `--brand-text`, `--brand-tint`, `--brand-bubble` sur cette page seulement, et `--on-brand` est calculé (clair ou foncé) pour rester à 4,5:1. Tout le reste (crème, encre, états) ne bouge pas. Clair et sombre à égalité.
- **En-tête** : logo rond 44 px de la cave (initiale sur sa couleur à défaut de logo), nom en Archivo 800 `font-stretch:var(--stretch-display)` 26 px, adresse avec icône `map-pin` ; **sélecteur de langue** en segmenté `FR · DE · EN` (item 44 px) à droite du nom, qui devient une ligne à part en dessous de 360 px.
- **Progression** : plus de ronds numérotés. Une barre de **quatre segments** fins (`--surface-muted`, rempli en `--brand` en `scaleX`), et en dessous « Étape 1 sur 4 · Offre » avec le bouton retour rond de 44 px à gauche. Le segment de l'étape courante se remplit avec le ressort.
- **Étape 1, Offre** : une carte double bord par offre, en **format compact** (4 offres visibles dans le premier écran) : vignette 96 × 96 px à gauche (photo de l'offre, recadrée `object-fit:cover`, dimensions fixes ; sans photo, vignette dessinée avec les `--il-*` sur `--brand-tint`), à droite : nom en Archivo 17 px, deux lignes de description, et une ligne « 1 h · 2 à 12 pers. » avec icônes `clock` et `users` ; en bas à droite : prix en pilule (`25 CHF / pers.`) et la bulle `arrow-right` du bouton. Toute la carte se touche (≥ 96 px de haut). Au toucher : `scale(.97)` puis passage à l'étape 2 avec un glissement de côté (`translateX(12px)` + opacité, 250 ms).
- **Étape 2, Date et heure** : **bande de jours défilante** (carte de 56 × 72 px : « sam. » / « 5 » / mois en petit ; jour complet = rayé et grisé, pas masqué), puis **grille d'heures** (pastilles de 44 px, 3 par ligne, « 8 places » en sous-texte, « Complet » barré et non touchable). Pas de calendrier mensuel sur téléphone.
- **Étape 3, Personnes** : adultes et enfants en deux grands steppers (boutons ronds de 52 px, chiffre à 28 px), avec prix en direct qui se met à jour (« 2 × 25 CHF = 50 CHF »). Si l'offre a des options : cartes à cocher (cases de 44 px).
- **Étape 4, Coordonnées** : nom, téléphone ou e-mail, remarque (facultative), case d'accord jamais cochée d'avance (règle existante), erreurs de champ soignées (2.15).
- **Récapitulatif fixe** : un **îlot de verre au bas de l'écran** (comme l'îlot de navigation du bureau, même composant) : « Dégustation · sam. 5 déc., 15:00 · 2 pers. » à gauche, et le prix + pilule primaire « Continuer » (bulle `arrow-right`) à droite ; à la dernière étape : « Réserver · 50 CHF ». Sur ordinateur (≥ 900 px) : deux colonnes, étapes à gauche (max 560 px), carte « Votre réservation » collée à droite (300 px) ; l'îlot n'existe pas.
- **Confirmation** : grosse bulle ronde `--ok-mark` avec coche qui apparaît en `scale` (une seule fois, 450 ms, ressort), « C'est réservé » en Archivo 28, carte récapitulatif, boutons « Ajouter à mon agenda » (fichier de calendrier, existe déjà dans l'e-mail) et « Gérer ma réservation » ; l'adresse et le plan d'accès en lien (`map-pin`).
- **Mouvement** : ressort sur les pressions, glissement entre étapes, remplissage de la barre. Aucune entrée au défilement, aucun parallaxe, pas de flou hors de l'îlot du bas.
- **Poids** : deux polices (Archivo avec axe `wdth`, Geist), images en `loading="lazy"`, `width`/`height` fixes, réduites côté serveur à 192 px de large (2×), pas de bibliothèque ajoutée. Même budget que `performance.md`.
- **Pied de page** : « Réservation par EnCave » en `--ink-3`, avec icône `lock`, centré.

---

## 4. Nouvelle offre en étapes

### 4.1 Principes
- **Une seule saisie**, six étapes, **les créneaux compris** : à la fin, l'offre est prête à être réservée. Fin de l'état « Publiée, sans créneau » pour les nouvelles offres.
- Un seul formulaire, un seul état. Les étapes sont des sections du **même** `<form>` (celles non visibles sont `hidden`, leurs champs restent postés). Pas de brouillon à chaque pas : « Continuer » valide l'étape et avance ; « Enregistrer le brouillon » (discret, toujours visible) enregistre tout ce qui est rempli et sort.
- **À l'enregistrement** (brouillon ou publication) : une transaction (offre, traductions, tarifs, créneaux, incompatibilités), puis **retour à la liste des offres** avec toast : « Offre publiée. [Voir] » ou « Brouillon enregistré. [Reprendre] » (action `redirect(/offres?fait=publiee&offre=<id>)`, déjà le schéma de `archivee` et `restauree`).
- On peut sortir à tout moment : « Fermer » (croix) ouvre un dialogue « Garder un brouillon ? » : Enregistrer le brouillon / Quitter sans enregistrer / Continuer.
- La **dictée** reste : « Dicter plutôt » (secondaire, bulle `microphone`) en haut de l'étape 1 ; elle remplit les champs (titre, description, type, durée, prix) puis laisse relire.

### 4.2 Structure de l'écran
- **Ordinateur (1280)** : lien de retour `← Offres`, titre « Nouvelle offre », puis une **rangée d'étapes** horizontale (6 pilules : numéro rond + libellé, la courante en `--surface` avec anneau et ombre, les faites avec coche `--ok-mark`, les à faire en `--ink-3`) ; en dessous, deux colonnes : formulaire (`max-width:var(--form-max)`, double bord) et à droite **Aperçu visiteur** (`var(--aside-w)`, collé, la carte d'offre telle que la verra le visiteur, qui se remplit en direct). Pied : îlot d'actions (2.4) avec « Retour » (secondaire) à gauche, « Enregistrer le brouillon » (discret), « Continuer » (primaire, bulle `arrow-right`).
- **Téléphone (390)** : mode focus (îlot de navigation masqué). En haut : bouton fermer rond, « Étape 3 sur 6 · Prix » et une barre de 6 segments. Une seule colonne, pas d'aperçu (il se trouve à l'étape 6). Pied fixe : « Retour » + « Continuer » à 44 px, pleine largeur.
- Mouvement : à chaque pas, la section sortante glisse de 12 px et disparaît (`opacity`), l'entrante arrive en sens inverse, 250 ms, ressort ; `prefers-reduced-motion` : changement net.

### 4.3 Les six étapes

| # | Étape | Champs (dans l'ordre) | Règle |
|---|---|---|---|
| 1 | **L'offre** | **Type** en cartes de choix (Dégustation, Visite, Événement daté, Groupe sur mesure, Forfait : icône, nom, une phrase) · **Titre** en français · **Description** (2 ou 3 phrases, compteur de caractères discret) · **Photos** (zone de dépôt, réduction dans le navigateur, facultatif) | Titre obligatoire. Le type pilote les étapes suivantes (4.4). |
| 2 | **Le déroulement** | **Durée** (Selecteur : 30 min, 45 min, 1 h … journée, à préciser) · **Personnes au minimum** et **au maximum** (deux steppers ; aide : « Le maximum est la capacité de chaque créneau ») · **Langues parlées pendant la visite** (puces à cocher FR / DE / EN) · **Lieu de rendez-vous** · **Informations pratiques** (accès, parking, accessibilité) | Min ≤ max. Durée non demandée pour « Groupe sur mesure ». |
| 3 | **Le prix** | **Comment se calcule le prix** (segmenté : Par personne · Par groupe · Sur devis) · **Prix** (champ avec unité CHF, aide « TVA incluse ») · **Tarif enfant** (facultatif, aide « Jusqu'à 12 ans. 0 pour gratuit ») · **Options payantes** (liste : nom + prix + `plus`) · **Comment le visiteur paie** (3 cartes de choix : Sur place · Acompte en ligne · Tout en ligne) · **Acompte** (stepper %) seulement si Acompte | Prix obligatoire sauf « Sur devis » ; acompte dans la plage de `REGLES_PAIEMENT`. |
| 4 | **Les créneaux** | Composant Créneaux (4.5) | Pour publier : au moins un créneau, sauf « Sur demande ». |
| 5 | **Les règles de réservation** | **Confirmation** (2 cartes : « Immédiate : la place est prise tout de suite » / « Je valide chaque demande ») · **Délai minimum avant la visite** (Selecteur) · **Annulation gratuite jusqu'à** (Selecteur) | Valeurs par défaut posées (immédiate, 12 h, 24 h) : on peut passer l'étape. |
| 6 | **Relire et publier** | **Textes en allemand et en anglais** (segmenté de langue, « Traduire avec l'IA » : loader en filigrane, résultat à relire, bandeau `--ai-tint`) · **Récapitulatif** en cartes cliquables (Offre, Déroulement, Prix, **Créneaux** avec « 12 créneaux par semaine, prochain : sam. 5 déc., 10:00 », Règles), chacune avec « Modifier » qui renvoie à l'étape · **Aperçu visiteur** (sur téléphone) | « Publier » (primaire, bulle `check`) ; « Enregistrer le brouillon » (secondaire). Si une étape est en erreur : « Publier » reste actif, il valide tout et amène à la première étape fautive. |

Les 7 sections actuelles (L'essentiel, Textes, Prix, Paiement, Déroulement, Lieu et photos, Réservation) sont toutes reprises, dans un ordre plus naturel : on décrit, on dimensionne, on tarife, on ouvre le calendrier, on règle les règles, on relit. Les traductions passent en fin de parcours (le plus rapide pour une cave qui parle en général une langue).

### 4.4 Ce que le type fait changer
- **Dégustation, Visite** : étape 4 = Créneaux réguliers (par défaut), durée demandée.
- **Événement daté** : étape 4 = Dates précises (liste de dates avec heure, « Ajouter une date »).
- **Groupe sur mesure** : étape 3 = « Sur devis » présélectionné et prix masqué ; étape 4 = « Sur demande » (une phrase : « Pas de créneau fixe : tu chiffres chaque demande ») ; durée facultative.
- **Forfait** : étape 3 = « Par groupe » présélectionné ; étape 4 = Créneaux réguliers.

### 4.5 Le composant Créneaux (étape 4, aussi dans la fiche d'offre)
- Segmenté : **Créneaux réguliers · Dates précises · Sur demande** (valeur par défaut tirée du type).
- **Créneaux réguliers** : liste d'heures, chaque heure en ligne : l'heure (Archivo 20 px) puis **sept jours** à cocher (puces de 44 px ; sur téléphone, l'heure est au-dessus, les 7 jours dessous : 7 × 44 = 308 px, qui tient dans 334 px). Au-dessus de la liste : raccourcis « Tous les jours », « Semaine », « Week-end ». Dessous : champ heure + « Ajouter une heure » (secondaire, bulle `plus`) ; chaque heure a un bouton `trash` (44 px). Capacité par créneau rappelée : « Chaque créneau accueille jusqu'à 12 personnes » (valeur de l'étape 2).
- **Dates précises** : liste de lignes (date, heure, bouton supprimer) + « Ajouter une date ».
- **Sur demande** : une phrase et rien d'autre.
- **Résumé vivant** sous le composant, dans un `.ec-well` : « 8 créneaux par semaine · prochain : sam. 5 déc., 10:00 » (calculé côté client avec le même code que la page Disponibilités).
- **Avancé** (replié) : « Ne peut pas avoir lieu en même temps que… » en puces à cocher.
- Horizon des créneaux et fermetures : on garde la règle actuelle (non modifiée par cette refonte) ; la ligne d'aide dit « Ouverts à la réservation jusqu'au 4 décembre 2027 » si c'est la valeur du serveur.

### 4.6 Validation et erreurs
- « Continuer » exécute le schéma de l'étape ; en erreur : messages de champ (2.15), focus sur le premier, l'étape reste ; **aucune bulle du navigateur**.
- Étape 6, « Publier » avec une étape incomplète : retour à la première étape fautive avec un bandeau « 2 choses à corriger avant de publier ».

---

## 5. Points de contrôle

À faire passer par Playwright à 390 et 1280 px (et 1920 px, pour vérifier que la page se centre à 1200 px), en clair et en sombre, avant de livrer chaque écran.

**Toucher (44 px)**
- Tout élément interactif a une boîte de 44 × 44 px au moins en dessous de 900 px ou avec `pointer:coarse` ; seuls `.ec-btn--sm`, puces, segmenté à la souris peuvent descendre à 36 px (`--control-sm`).
- Script : pour chaque `button, a, input, select, [role=button], summary`, mesurer `getBoundingClientRect()`, signaler < 44 à 390 px (ignorer les liens dans un paragraphe).
- Le lien étiré d'une ligne de tableau (`.cover::after`) couvre la ligne ; les boutons de ligne restent au-dessus (`z-index:var(--z-link)`).

**Contraste**
- Texte courant et petit : 4,5:1 au moins. Mesuré dans 1.1 pour les paires principales ; rejouer le calcul pour toute nouvelle paire (texte sur `--brand-tint`, sur `--attention-tint`, sur vignette).
- Composants (bord de champ, coche, anneau de focus) : 3:1 au moins. `--line-control` : 3,73 (clair) et 4,06 (sombre).
- Le texte qui s'atténue (jours passés, archivées) ne descend jamais sous 4,5:1 : on atténue le fond, pas le texte.
- Focus visible : anneau de 2 px `--brand-text` partout.

**Largeur et débordement**
- À 390 px : `document.documentElement.scrollWidth <= 390` sur les 22 écrans ; aucun texte coupé sans `…` voulu ; aucun défilement de côté **sauf** les bandes voulues (jours, puces d'assistant, segmenté de réglages) qui montrent le fondu.
- À 1280 px : pas de colonne de moins de 280 px sans raison ; le contenu ne dépasse pas `--content-max`.
- Vérifier aussi 900 px et 899 px (le bascule barre latérale / îlot).

**Mouvement et performance**
- Seuls `transform` et `opacity` (et `translate`) sont animés ; la recherche `grep -n "transition:.*\(width\|height\|top\|left\)"` ne trouve rien.
- `prefers-reduced-motion` : tout passe à `1ms`.
- Budgets de `performance.md` : changer de page < 300 ms, action < 500 ms. Mesurer avant et après avec `node scripts/mesurer-navigation.mjs`. Les View Transitions ne doivent pas rallonger le changement de page.
- Un seul `backdrop-filter` (îlot du bas, téléphone) ; le mesurer sur un appareil moyen ; sinon fond opaque.
- Polices : 2 familles, mêmes fichiers qu'aujourd'hui (Geist remplace Inter).

**Règles du repo**
- Aucune valeur en dur : chercher `#[0-9a-f]{3,8}`, `rgb(` et les `px` de couleurs ou de rayons dans les CSS d'application (hors `tokens.css`) ; chercher les `style={{ maxWidth: 130 }}` des champs (`type=time` dans Disponibilités) à remplacer par un token.
- Clair et sombre : les 22 écrans capturés dans les deux.
- Textes visibles en français simple, passés au skill `humanizer`.
- Tableau de bord : cave fictive uniquement (Trois Murets).

**Comportement (tests e2e à ajouter, `tests/e2e/`)**
- Menu « … » en bas de page : visible entièrement, ouvert vers le haut, devant la ligne suivante.
- Nouvelle offre : parcours complet jusqu'à « Publier », créneau créé, retour à la liste, toast.
- Validation d'une demande : retour à la page d'origine, toast, « Annuler » rétablit.
- Aucune bulle de validation du navigateur : `page.on("dialog")` et `:invalid` sans message natif (`noValidate`).
- Selecteur au clavier (flèches, Échap) et au toucher (feuille du bas).
- Loader en filigrane : la zone est `inert` pendant l'attente.

---

## 6. Ordre de travail et points pour Sam

### 6.1 Ordre de travail proposé (un thread = une PR)
1. **Fondations** : `tokens.json` → `tokens.css`, polices, coquille (barre latérale, îlot), boutons, cartes, champs, pastilles. Toute l'application change d'allure sans changer de mise en page.
2. **Briques de retour de Sam** : Selecteur, menu popover, dialogue, toast, loader en filigrane, messages de champ, cartes de choix, segmenté.
3. **Offres** : liste, menu, fiche, puis **parcours en étapes avec créneaux** (le plus gros gain, retour central de Sam).
4. **Demandes** (liste + détail, View Transitions), **Réservations** (liste, détail, retour + toast).
5. **Équipe** (cartes de rôle, dialogue d'ajout), Réglages.
6. **Vigneron** : Aujourd'hui, Agenda, Nouvelle réservation, Assistant, Plus (téléphone).
7. **Page visiteur** et **Connexion**.
8. Mise à jour de `docs/design-system/` et de `docs/DESIGN.md` après validation de Sam.

### 6.2 À valider par Sam (ce qui sort de mon périmètre)
- **Le style remplace celui du design system** (sobriété, pas d'animation d'entrée) : accord de principe donné par D-085, validation écran par écran à faire sur les captures « après ».
- **44 px** : je propose que les contrôles de ligne de tableau puissent descendre à **36 px à la souris, sur ordinateur seulement** (jamais sur téléphone ni écran tactile). Si Sam veut 44 px partout, il suffit de supprimer l'exception dans `--control-sm`.
- **Geist remplace Inter** pour tout le texte de l'application (Inter est interdite par le skill ; Geist est libre).
- **Le parcours en étapes** change la création d'offre (6 étapes au lieu d'une page) et supprime la page « publiée sans créneau » pour les nouvelles offres : c'est un changement de parcours, pas seulement de forme.

### 6.3 Défauts observés à corriger au passage
- `/connexion` : la page de saisie du code s'affiche sans cadre, la première capture non connectée est restée vide (timing du premier rendu) ; à revérifier après la refonte.
- Agenda : `?vue=semaine` n'est pas prise en compte à l'ouverture directe (le script de capture revient au jour).
- Téléphone : la rubrique « Plus » reste allumée sur Réservations, Offres, etc. (normal) mais n'a pas de page d'accueil lisible.
- Disponibilités : `style={{ maxWidth: 130 }}` en dur sur les champs d'heure.
- Aujourd'hui : le titre de groupe « À faire » touche le sous-titre.

### 6.4 Icônes
Phosphor Light (trait 1,5, 20 px, libre), à la place de `lucide-react` à trait épais : `@phosphor-icons/react` en import par icône (pas la bibliothèque entière, budget de poids). Liste : `sun`, `tray`, `calendar-blank`, `list-bullets`, `wine`, `users`, `wallet`, `sparkle`, `gear`, `plus`, `check`, `x`, `arrow-right`, `arrow-left`, `caret-down`, `dots-three`, `pencil-simple`, `copy`, `download-simple`, `microphone`, `paper-plane-tilt`, `translate`, `lock`, `shield-check`, `map-pin`, `clock`, `trash`, `warning-circle`, `user-plus`, `magnifying-glass`, `envelope-simple`, `chat-circle`, `clipboard`. Le composant `Icone` (`src/composants/icones.tsx`) en garde l'interface ; seule la source change.
