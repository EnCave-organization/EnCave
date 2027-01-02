# Humanizer : le français

À lire en entier dès que le texte est en français, après la méthode de `SKILL.md`. Les renvois « §1 », « §8 »… désignent les règles de `SKILL.md`. Là où les deux se contredisent, ce fichier gagne.

Le but reste le même : le texte dit exactement la même chose, écrit par quelqu'un qui parle français. On corrige en français, on ne traduit pas une tournure anglaise.

## Ce qui change par rapport aux règles anglaises

- **Tirets (§8).** Le tiret cadratin ou demi-cadratin en incise se remplace par une virgule, un deux-points, des parenthèses ou un point. Le tiret qui ouvre une réplique de dialogue reste, comme celui d'une plage dans un tableau (« 10–12 »). Dans une phrase, écris « de 10 à 12 ».
- **Traits d'union (§10).** La règle ne s'applique pas. En français, le trait d'union est de l'orthographe : « rendez-vous », « peut-être », « a-t-il », « vingt-deux », « Saint-Pierre-de-Clages ».
- **Guillemets (§21).** Les guillemets français « » sont corrects, garde-les. Remplace les "..." d'un texte français par « ». Jamais dans du code.
- **Majuscules (§20).** Majuscule au premier mot du titre et aux noms propres seulement. « Nos Offres De Dégustation » devient « Nos offres de dégustation ». Les majuscules gardent leurs accents : « État », « À la cave ».
- **Voix passive (§11).** « On » est naturel en français parlé : « on vous rappelle ». Préfère quand même le nom de celui qui agit s'il compte pour le lecteur.
- **Typographie.** Garde la convention du texte reçu pour les espaces avant `: ; ! ?`, les espaces insécables et la forme des apostrophes. Aucune des deux formes n'est un tic, et l'uniformiser crée des différences inutiles dans le code.

## Les tics, en français

### Mise en scène (une seule occurrence suffit)

| Tic | Quoi faire |
|---|---|
| « Ce n'est pas X, c'est Y », « Non pas X, mais Y », « Pas seulement X, mais aussi Y », « Bien plus qu'un X » (§1) | Dire Y. Garder l'opposition si le lecteur croit vraiment X, ou si X est une information. |
| « Et c'est là que tout change. », « Tout simplement. », « Le résultat ? », « Le meilleur ? » (§2) | Supprimer, ou donner le résultat dans la phrase. |
| « Pas d'abonnement. Pas de papier. Juste votre vin. » (§2) | Une vraie phrase qui dit ce que la personne obtient. Garder les faits niés s'ils comptent (« sans commission »). |
| « Au fond », « la vraie question, c'est », « au cœur de », « X est la clé de Y » (§3) | Dire le fait précis. |
| « Plongeons dans », « Découvrons ensemble », « Voici ce qu'il faut savoir », « Sans plus attendre », « Soyons honnêtes », « Imaginez : » (§4) | Supprimer et commencer par l'information. |
| « Il est important de noter que », « Il convient de souligner que », « Force est de constater que », « À noter que » (§4) | Supprimer, garder la suite. |
| « Dans un monde où », « À l'heure où », « À l'ère du numérique » (§4) | Supprimer toute la proposition : une généralité sur l'époque n'est pas une information à garder. |
| « Vous l'aurez compris », « En somme », « En conclusion », « En définitive » (§2) | Supprimer si la phrase répète ce qui précède. |

### Mots gonflés

Un mot de cette liste employé dans son sens ordinaire peut rester : une réservation est vraiment « indispensable » si on refuse les gens sans elle.

| Tic | Plutôt |
|---|---|
| crucial, primordial, essentiel, fondamental, incontournable | important, dire pourquoi, ou supprimer |
| véritable, réel (« un véritable atout ») | supprimer |
| optimiser, booster, décupler, propulser, maximiser | améliorer, augmenter, ou le chiffre s'il est connu |
| révolutionner, transformer, réinventer | dire ce qui change |
| faciliter, fluidifier, simplifier (sans dire quoi) | dire le geste en moins |
| solution, écosystème, levier, synergie | nommer la chose |
| tirer parti de, exploiter, s'appuyer sur | utiliser, se servir de |
| fluide, intuitif, clé en main, sans couture | dire ce que la personne fait, ou supprimer |
| niché, au cœur de, écrin, havre, joyau | l'endroit exact |
| riche, authentique, unique, d'exception, passionné, savoir-faire ancestral | le détail qui le montre, ou supprimer |
| voyage, expérience, aventure (« une expérience sensorielle unique ») | visite, dégustation, repas |

Ne remplace jamais un adjectif par un détail inventé. Si le texte ne contient pas le détail, supprime l'adjectif ou demande-le.

### Grammaire

- **« Permettre de » à chaque phrase.** « Le module permet de réserver en ligne » devient « On réserve en ligne ». Un « permet » isolé reste.
- **Participe présent collé en fin de phrase (§15) :** « …, offrant ainsi une expérience fluide », « …, garantissant », « …, tout en préservant ». Couper, ou faire une seconde phrase si elle apporte un fait.
- **Verbes qui évitent « être » et « avoir » (§18) :** « constitue », « représente », « se veut », « s'impose comme », « dispose de », « bénéficie de ». Écrire « est », « a ».
- **Noms à la place des verbes :** « procéder à la confirmation de la réservation » devient « confirmer la réservation » ; « la mise en place d'un suivi » devient « suivre ».
- **Liaisons à la chaîne :** « De plus », « Par ailleurs », « En outre », « Ainsi », « En effet » en tête de phrase. Supprimer, ou « et », « aussi ». Garder un « donc » ou un « mais » qui porte le raisonnement.
- **Trois éléments partout (§6) :** « simple, rapide et efficace ». Garder ce qui compte. Une liste de trois faits réels reste entière.
- **Précautions empilées (§9) :** « il se pourrait éventuellement que ». Garder une seule nuance si elle est vraie.

### Calques de l'anglais

| Calque | Français |
|---|---|
| adresser un problème | traiter, régler |
| délivrer de la valeur | servir à, rapporter |
| faire du sens | avoir du sens |
| basé à, basé sur (partout) | à, installé à ; d'après, à partir de |
| en termes de | pour, côté, ou reformuler |
| définitivement (pour *definitely*) | vraiment, sans doute |
| supporter (une langue, un format) | accepter, gérer |
| impacter | toucher, changer |
| digital | numérique, en ligne |
| initier | commencer, lancer |

### Restes de conversation (§22)

« Bien sûr ! », « Excellente question », « J'espère que cela vous aide », « N'hésitez pas à me dire si… », « Souhaitez-vous que je… ». À supprimer dans un texte qui doit vivre seul.

« N'hésitez pas à nous appeler » devient « Appelez-nous ». Dans la réponse d'une cave à un visiteur, une formule de politesse simple (« Au plaisir de vous accueillir ») est normale : garde-la.

## Les règles d'EnCave

- **Tu ou vous.** On tutoie la cave dans l'application (`docs/design-system/project/README.md`). Sur la page d'accueil aussi (D-185). On la vouvoie dans la vidéo de démo. Sur les réseaux, on tutoie (D-196). On vouvoie toujours le visiteur. Dans les autres textes, garde l'adresse de l'auteur. Ne mélange jamais les deux dans un même texte.
- **Les mots de la cave :** offre, créneau, réservation, visiteur, cave, carnotzet, dégustation, vendange, cépage. Jamais « caveau » (D-201). Pas de « client final », « utilisateur », « back-office » dans un texte que lit une cave.
- **Le français de Suisse romande n'est pas une faute :** « septante », « nonante », « natel », « carnotzet », « apéro », « Alémaniques ». Garde-les.
- **Les noms ne changent pas :** cépages (Petite Arvine, Cornalin, Humagne Rouge), caves, communes, AOC, noms d'offres.
- **Les formats :** heures en `15:00` et dates en `sam. 12 déc.` dans l'application, prix en `25 CHF`. Ailleurs, garde le format du texte.
- **Dans l'application :** un bouton est un verbe (« Enregistrer et confirmer »). Une erreur dit ce qui s'est passé et quoi faire, sans excuse, sans point d'exclamation, sans émoji. Ailleurs (offre, post, message), un point d'exclamation peut rester s'il est seul ; au-delà d'un par texte, supprime les autres.
- **Les textes légaux et les conditions** (annulation, paiement, âge minimum, confidentialité) : corrige la lourdeur, jamais la portée. « Peut » ne devient pas « doit ». En cas de doute, laisse la phrase.

## Exemples

**Offre d'une cave, avant :**
> Nichée au cœur du vignoble valaisan, notre cave vous invite à vivre une expérience sensorielle unique. Plongez dans l'univers de nos cépages, du Fendant au Cornalin, en passant par la Petite Arvine. Bien plus qu'une dégustation : un véritable voyage. Durée : 1 h 30, dès 25 CHF par personne.

**Après :**
> Venez déguster nos vins à la cave, dans le vignoble valaisan, dont le Fendant, la Petite Arvine et le Cornalin. Comptez 1 h 30, dès 25 CHF par personne.

**Message dans l'application, avant :**
> Oups ! Une erreur est survenue lors de la procédure d'enregistrement de votre créneau. N'hésitez pas à réessayer ultérieurement.

**Après :**
> Le créneau n'est pas enregistré. Réessaie plus tard.

**Réponse à un visiteur, avant :**
> Nous vous remercions chaleureusement pour votre précieux intérêt. Nous avons le plaisir de vous informer que nous sommes en mesure de vous accueillir le samedi 14 juin à 15:00, garantissant ainsi à votre groupe de 18 personnes un moment privilégié. N'hésitez pas à revenir vers nous pour toute question.

**Après :**
> Merci pour votre message. Nous pouvons accueillir votre groupe de 18 personnes le samedi 14 juin à 15:00. Si vous avez une question, écrivez-nous.

**À ne pas toucher :**
> À 21 h, personne ne décroche, et c'est normal. Le couple réserve ailleurs.

La seconde phrase est courte, mais elle apporte une conséquence nouvelle : ce n'est pas une chute décorative (§2).

## Contrôle final

1. Compare avec l'original : noms, chiffres, prix, dates, heures, conditions et nuances sont tous là, et rien n'a été ajouté.
2. Vérifie que « tu » ou « vous » est tenu du début à la fin, impératifs compris.
3. Lis à voix haute : est-ce qu'un vigneron de Fully le dirait à un visiteur ? Sinon, simplifie encore.
4. Si le texte d'origine n'avait pas de tic, rends-le tel quel.
