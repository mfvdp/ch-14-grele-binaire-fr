# Côté technique : Grêle binaire

Ici, tu trouves en bref comment le code est organisé et comment le construire. Le mot de bienvenue et les premières
idées pour changer le jeu sont dans `README.md`.

## Organisation

C'est un projet pour MakeCode Arcade, écrit en TypeScript. `pxt.json` donne le nom du projet `grele-binaire` et la
liste de tous les fichiers, dans l'ordre où MakeCode les lit. `mkc.json` dit pour quel appareil on construit : le
Calliope mini 3 avec le GameKit (variante « n3 »).

Les fichiers du jeu :

- `reglages-jeu.ts` : réglages de ce jeu pour le modèle commun (premier fichier de pxt.json, avant les fichiers du
  noyau).
- `textes.ts` : catalogue des textes du jeu : 67 clés, un texte par clé.
- `valeurs.ts` : toutes les valeurs fixes du jeu et les trois énumérations Paquet, ModeJeu et Phase.
- `dessins.ts` : les dessins du jeu : couleurs, palettes et tout ce que le jeu dessine lui-même.
- `bruitages.ts` : bruitages, musique de l'intro et motif du titre.
- `progression.ts` : données du jeu dans la sauvegarde, après celles du modèle commun (noyau-sauvegarde.ts, Sauvegarde).
- `vagues.ts` : données des vagues et des pare-feu.
- `regles.ts` : les règles du jeu, sans image ni son : paquets, motif, rayon, combo, points, noyau, pare-feu, atouts,
  suite des paquets d'une vague, événements.
- `jeu.ts` : une partie : les phases, le pas fixe de 10 ms et ce que le jeu fait des événements des règles.
- `panneau.ts` : le panneau (la bande du haut), les cartes de secteur et de fin, les lignes de fin de partie, le détail
  du classement et la ligne du titre.
- `cinema.ts` : les scènes de l'intro et le fond de l'écran titre.
- `pages.ts` : les pages du jeu, par-dessus le fond du titre : le choix du secteur (pages[0]) et le mode infini
  (pages[1]).
- `tutoriel.ts` : le plan du tutoriel pour le cadre du modèle commun : TutorielJeu.plan (un Tutoriel.Plan).
- `main.ts` : le point de départ : ce fichier donne les fonctions du jeu au modèle commun.

Les fichiers dont le nom commence par `noyau-` forment le modèle commun. Plusieurs jeux de Calliope Hacker
utilisent les mêmes fichiers : démarrage, menus, touches, textes, sauvegarde, son et tutoriel. Attention : dans ce jeu,
le mot « noyau » a deux sens. Les valeurs de base du modèle commun sont dans l'espace de noms `Noyau` (avec une
majuscule, par exemple `Noyau.PAS_MS`), ses autres briques dans des espaces de noms comme `Deroulement`, `Ecran` et
`Son`. Le noyau en minuscules (`ANNEAUX_MAX`, `dessinerNoyau` …) est le noyau du jeu, celui que le joueur protège.

- `noyau-reglages.ts` : valeurs de base et interrupteurs de test que tous les jeux partagent.
- `noyau-hasard.ts` : générateur de nombres au hasard avec une graine (méthode « xorshift32 »).
- `noyau-touches.ts` : les touches.
- `noyau-textes.ts` : les textes du jeu.
- `noyau-sauvegarde.ts` : la sauvegarde avec numéro de version et somme de contrôle, le classement des 5 meilleurs avec
  initiales, et le volume.
- `noyau-son.ts` : bruitages, lecteur de la musique de l'intro, jingles et volume.
- `noyau-ecran.ts` : outils pour le texte, cadres, grande police, bandeaux, bulles et ligne de diagnostic.
- `noyau-tutoriel.ts` : le cadre du tutoriel, séparé du jeu.
- `noyau-deroulement.ts` : le déroulement du programme (démarrage, menus, boucle principale) sous forme d'une seule
  machine à états.

Les règles du jeu sont dans `regles.ts`, sans image ni son : paquets, motif, rayon, combo, points et pare-feu. Elles
avancent par pas fixes de 10 ms et signalent ce qui s'est passé par des événements ; `jeu.ts` mène une partie entière
et change ces événements en sons et en images. Les vagues et les pare-feu sont des tableaux dans `vagues.ts`. Tout ce
qu'on voit est dessiné par `dessins.ts`, `jeu.ts`, `panneau.ts` et `cinema.ts`.

## Construire le jeu

- **Dans le navigateur :** ouvre arcade.makecode.com, choisis « Importer » et ouvre le fichier du jeu
  `grele-binaire.hex`. Tout le code est dans le fichier du jeu. Le simulateur montre le jeu tout de suite.
- **Sur l'ordinateur :** avec l'outil en ligne de commande de MakeCode (paquet npm `makecode`), lance `makecode build`
  dans ce dossier. Le fichier du jeu pour l'appareil se trouve ensuite dans `built/n3/binary.hex`.

## Sur l'appareil

Branche le Calliope mini 3 à l'ordinateur avec le câble USB. Il apparaît comme un lecteur. Fais glisser le fichier du
jeu (`.hex`) sur ce lecteur ; le jeu démarre ensuite tout seul. L'écran du GameKit a 160 × 120 pixels et 16 couleurs.
Si tu charges un autre programme, MakeCode efface la sauvegarde au démarrage suivant.

Ce jeu existe aussi en allemand, en anglais et en espagnol. Les quatre versions viennent du même projet de départ.
