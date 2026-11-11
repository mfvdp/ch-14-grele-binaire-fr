// Réglages de ce jeu pour le modèle commun (premier fichier de pxt.json, avant les fichiers du noyau).
// Les fichiers du noyau les lisent ; leurs noms sont donc fixes.

namespace ReglagesJeu {
    export const ID = "grele-binaire"       // = « name » dans pxt.json ; la sauvegarde et les réglages en dépendent
    export const TITRE = "GRÊLE|BINAIRE"   // nom du jeu au titre dans cette version, « | » = retour à la ligne
    export const VERSION_SAUVEGARDE = 1 // à augmenter seulement si l'ordre des données du jeu dans la sauvegarde change
    export const TAILLE_SAUVEGARDE = 88 // 56 octets du noyau + 32 octets de données du jeu
    export const CLASSEMENT_MIN_POINTS = 500 // en dessous de 500 points, on n'entre jamais dans les 5 meilleurs

    // Rôles des couleurs de l'interface = numéros dans la palette ; chaque palette de secteur garde ces rôles
    // aux mêmes numéros
    export const COULEUR_FOND = 15     // ENCRE : panneau, console, cadres, bandes noires (#06080f)
    export const COULEUR_TEXTE = 1     // BLANC (#ffffff)
    export const COULEUR_ACCENT = 2    // ACCENT : la couleur du secteur
    export const COULEUR_ACCENT_TEXTE = 15 // texte sombre sur l'accent clair du secteur
    export const COULEUR_PALE = 8      // PALE : texte moins important (#9aa3b5)
    export const COULEUR_CADRE = 9     // CADRE : bord des cadres (#4a5570)
    // le modèle commun ne le lit plus (la carte du studio montre la figure) ; gardé parce que le modèle attend ce nom
    export const COULEUR_EMBLEME = 4

    // Palette S1 « CONNEXION » (vert de terminal), 48 octets (16 couleurs RVB) = « palette » dans pxt.json
    export const PALETTE = hex`
        000000 ffffff 35e07a 148a46 f5e04b 0f2a1c 7df0a8 ff3b4a
        9aa3b5 4a5570 06160e 0d3321 9dffc8 b8ff5c 2a1440 06080f`
}
