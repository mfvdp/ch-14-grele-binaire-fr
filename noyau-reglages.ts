// Modèle commun des jeux Calliope Hacker : valeurs de base et interrupteurs de test que tous les jeux partagent.
// Les valeurs propres à ce jeu (nom, taille de la sauvegarde, couleurs, palette) sont dans le fichier des réglages du
// jeu. Ce fichier-là vient AVANT celui-ci dans pxt.json. Ici, il n'y a que des définitions : aucune commande ne
// s'exécute tout de suite. Les durées sont en millisecondes (ms), les couleurs sont des numéros dans la palette. Ne
// change pas ce fichier dans un seul jeu : il est le même dans tous les jeux. Pour essayer autre chose, fais une copie
// avec d'autres interrupteurs.

namespace Noyau {
    // ---- Interrupteurs de test. Pour un jeu publié, les valeurs entre parenthèses sont obligatoires. ----
    export const INTRO = true            // false : sans intro ni carte du studio (publié : true)
    export const DIAGNOSTIC = false      // ligne de test en bas à gauche (publié : false)
    export const TEST_ETAT_DEPART = -1   // numéro d'un état : y sauter juste après le démarrage (publié : -1)
    export const INTRO_DEPART_MS = 0     // l'intro commence à ce moment, pour tester une scène (publié : 0)
    export const JOURNAL_TOUCHES = false // écrit chaque appui compté dans la console (publié : false)
    export const JOURNAL_ETAT = false    // écrit chaque changement d'état dans la console (publié : false)

    // ---- Écran ----
    export const LARGEUR_ECRAN = 160, HAUTEUR_ECRAN = 120
    // polices font8 et font5 : 6 pixels par caractère, 26 caractères par ligne
    export const LARGEUR_LETTRE = 6

    // ---- Boucle principale ----
    export const MAX_DUREE_IMAGE_MS = 50             // la durée d'une image est limitée à 0 à 50 ms
    export const PAS_MS = 10                         // pas de calcul fixe conseillé pour un jeu
    export const MAX_PAS_PAR_IMAGE = 5               // avec PAS_MS : au plus 50 ms de jeu calculées par image

    // ---- Intro, carte du studio, titre ----
    export const PASSER_APRES_MS = 500               // A ou B passe l'intro à partir de 500 ms
    export const INTRO_MAX_PAS_MS = 250              // plus grand saut de temps que l'intro accepte par image
    export const STUDIO_MS = 6000                    // carte du studio « Calliope Hacker présente »
    export const STUDIO_PASSER_MS = 1500             // on peut quitter la carte avec A ou B 1,5 s après son début
    export const TITRE_APPARITION_MS = 1500          // animation du nom du jeu ; le menu et les touches viennent après
    export const FRAPPE_MS_PAR_CARACTERE = 40        // sous-titres qui s'écrivent comme à la machine à écrire
    export const SOUS_TITRE_GLISSE_MS = 120          // la bande des sous-titres glisse vers le haut

    // ---- Menus, fin de partie, initiales ----
    // A et B sont ignorés pendant ce temps à la fin de partie et aux initiales
    export const FIN_PARTIE_BLOCAGE_MS = 600
    export const INITIALES_REPETER_APRES_MS = 400, INITIALES_REPETER_MS = 150
    export const PLACES_CLASSEMENT = 5

    // ---- Bandeaux et bulles ----
    export const BANDEAU_FILE = 3, BANDEAU_MS = 1500, BANDEAU_OUVERTURE_MS = 120
    export const BULLE_MS = 400, BULLE_MONTEE = 10

    // ---- Cadre du tutoriel ----
    // une étape compte comme réussie après 40 s (on ne reste jamais bloqué)
    export const TUTO_ETAPE_MAX_MS = 40000
    export const TUTO_QUITTER_MAINTIEN_MS = 1500     // maintenir BAS aussi longtemps pour quitter le tutoriel
    export const TUTO_MESSAGE_MS = 800               // bandeau « Super ! », « Encore ! » ou « Trop tôt ! »
    export const TUTO_ETAPE_PAUSE_MS = 1500          // pause après une étape réussie
    export const TUTO_ASTUCE_CLIGNOTE_MS = 900
    export const TUTO_TOUCHE_CLIGNOTE_MS = 333       // le symbole de la touche clignote 3 fois par seconde

    // ---- Son ----
    export const VOLUME_CRANS = [0, 64, 128, 192, 255]
    export const VOLUME_CRAN_DEPART = 3              // 192
    export const MUSIQUE_TROP_TARD_MS = 100          // les notes de musique plus en retard que ça sont sautées

    // ---- Protection des yeux sensibles à la lumière ----
    export const FLASH_ECART_MIN_MS = 1000           // un flash sur tout l'écran au plus une fois par seconde
}
