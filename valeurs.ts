// Toutes les valeurs fixes du jeu et les trois énumérations Paquet, ModeJeu et Phase.
// Ici, seulement des définitions : aucune commande de MakeCode et aucune image. Ainsi, les programmes de test sur
// l'ordinateur peuvent lire ce fichier avec noyau-hasard.ts, vagues.ts et regles.ts.
//
// Les valeurs du modèle commun ne sont PAS répétées ici : Noyau.PAS_MS, MAX_PAS_PAR_IMAGE, BANDEAU_*, BULLE_*, TUTO_*,
// VOLUME_* et les bits des touches Touches.GAUCHE, DROITE, HAUT, BAS, A, B et MENU. Attention : Noyau.… (avec une
// majuscule) est le modèle commun ; le noyau du jeu, celui que tu protèges, s'écrit en minuscules dans les noms
// (ANNEAUX_MAX, LIGNE_NOYAU_Y …).
//
// Unités : ms, pixels, pixels par seconde, numéros de couleur (leurs noms sont dans dessins.ts). Dans les règles, une
// position compte en 1/10 000 de pixel (Regles.Q).

namespace Valeurs {
    // ---- interrupteurs de test. Le jeu publié garde la valeur écrite ici ; change-la seulement dans une copie
    // pour tes essais.
    // Plus grand que 0 : le choix « Infini » lance la campagne dans ce secteur au lieu du mode infini
    export const TEST_SECTEUR: number = 0
    // Plus grand que 0 : la partie commence à cette vague (1 à 6) du secteur de départ ; 7 = tout de suite le pare-feu
    export const TEST_VAGUE: number = 0
    export const SANS_PERTE_ANNEAU: boolean = false // true : un paquet qui touche le noyau ne coûte pas d'anneau
    export const ECHANGE_PALETTE: boolean = true // false : toujours la palette S1
    // true : montre les bords des couloirs et, au-dessus de chaque paquet, le motif attendu en binaire
    export const MONTRER_COULOIRS: boolean = false
    // true : chaque événement des règles est noté dans la console de MakeCode, avec le numéro du pas
    export const JOURNAL_REGLES: boolean = false
    // page des secteurs : tous les secteurs ouverts (seulement à l'écran, jamais enregistré)
    export const TOUT_OUVERT: boolean = false
    // Allègement pour un appareil trop lent : 0 = normal ; 1 = moins d'étincelles, ligne d'alerte pleine, noyau et
    // ligne du noyau sans pulsation ; 2 ou 3 = en plus, la pluie du titre avec moitié moins de colonnes et les flammes
    // du pare-feu sans dents.
    export const ALLEGEMENT: number = 0

    // ---- écran (160 x 120 pixels)
    export const PANNEAU_H = 10, TERRAIN_Y0 = 10, TERRAIN_Y1 = 92, LIGNE_NOYAU_Y = 92, CONSOLE_Y = 94
    export const COULOIRS = 6, COULOIR_L = 24, COULOIR_X0 = 8, PAQUET_L = 22, PAQUET_H = 12
    export const PAQUET_X0 = 9 // paquet dans le couloir L à x = PAQUET_X0 + COULOIR_L * L
    export const APPARITION_Y = -2, FUITE_Y = 80, ALERTE_Y = 58,
        TUTO_DECALAGE = 8, TUTO_FUITE_Y = 72, TUTO_ALERTE_Y = 50
    export const VISIBLE_Y = 8   // un paquet compte comme visible quand son chiffre est sous la bande du panneau
    export const PORT_X = 80, PORT_Y = 91, RAYON_MS = 80
    export const CASE4_X0 = 38, CASE4_DX = 20, CASE4_L = 16, CASE8_X0 = 36
    export const CASE8_DX = 13, CASE8_ECART = 4, CASE8_L = 12
    export const CASE_Y = 95, CASE_H = 12, FLECHE_Y = 109,
        NOYAU_CX = 18, NOYAU_CY = 106, ANNEAUX_R = [10, 7, 4]
    export const CASE4_CHIFFRE_DX = 5, CASE8_CHIFFRE_DX = 3, CASE_CHIFFRE_DY = 2 // chiffre dans une case
    export const FLECHE4_DX = 4, FLECHE8_DX = 2                // flèche sous une case
    // barre de 1 pixel au-dessus du nibble actif (mode 8 bits)
    export const BARRE_NIBBLE_Y = 94
    export const STATUT_X = 146, STATUT_Y = 96
    // lignes de données dans le terrain et ligne d'alerte en tirets
    export const LIGNE_DONNEES_Y1 = 25, LIGNE_DONNEES_Y2 = 41, LIGNE_ALERTE_Y = 70, TIRET_ALERTE = 8, TIRETS_ALERTE = 10
    // pulsation de la ligne du noyau : deux traits de 8 pixels filent vers les bords en 300 ms
    export const PULSATION_TRAIT = 8, PULSATION_COURSE_MS = 300
    // port bloqué : ligne du noyau en tirets, 4 pixels pleins, 2 vides
    export const TIRET_BLOCAGE_PLEIN = 4, TIRET_BLOCAGE_VIDE = 2

    // ---- règles et points
    export const BLOCAGE_MS = 500, FENETRE_COMBO_MS = 3500, PALIERS_COMBO = [3, 6, 10, 15], BONUS_BIT = 15
    export const POINTS_NORMAL = 10, POINTS_HEX = 15, POINTS_MIROIR = 20, POINTS_DOUBLE = 15
    export const POINTS_XOR = 25, POINTS_COUPE = 20, POINTS_ENFANT = 10
    export const POINTS_ATOUT = 10, POINTS_BRIQUE = 50, POINTS_IEM_CHACUN = 10, POINTS_MAX = 999999
    export const POINTS_SONDE = 10                              // sonde touchée
    export const NICKEL_PAR_SECTEUR = 100, PARFAIT_PAR_SECTEUR = 50
    export const PAREFEU_PAR_SECTEUR = 500, BONUS_SYSTEME = 1000
    export const INFINI_VAGUE_BASE = 100, INFINI_VAGUE_PAR = 10
    export const INFINI_PAREFEU_BASE = 500, INFINI_PAREFEU_PAR = 50
    export const INFINI_PARFAIT = 50                            // bonus « PARFAIT ! » du mode infini
    export const ANNEAUX_MAX = 3, PREMIERE_APPARITION_MS = 600, PAQUETS_MAX = 12, MAX_ETINCELLES = 24
    export const BASCULES_EFFACER_4BITS = 4 // tout éteindre avec B compte pour 4 bascules
    export const BASCULES_NIBBLE = 0    // changer de nibble compte pour 0 bascule
    export const BASCULES_AUTOBIT = 0   // les bits changés par l'autobit comptent pour 0 bascule
    // valeurs d'un paquet qui se coupe : 3, 5, 6, 7, 9 à 15 (au moins 2 bits allumés) ; la liste est
    // dans vagues.ts (Vagues.VALEURS_COUPE)
    export const HEX_MIN = 10, HEX_MAX = 15, MIROIR_MAX = 15, N8_MIN = 16, N8_MAX = 255

    // ---- phases et minuteurs
    export const COMPTE_A_REBOURS_MS = 1500, VAGUE_FINIE_MS = 1500, ARRIVEE_PAREFEU_MS = 1500, PAREFEU_TOMBE_MS = 1500
    // noyau perdu dure 1700 ms : le bandeau « NOYAU PERDU ! » (1500 ms) remplit presque tout ce temps
    export const SECTEUR_SAUVE_MS = 2500, SYSTEME_SAUVE_MS = 3000, NOYAU_PERDU_MS = 1700, CARTE_PASSER_MS = 600
    export const SYSTEME_PASSER_MS = 1000 // carte de fin : A ou B la passent à partir de 1000 ms
    // la bulle « PARFAIT ! » et le son qui va avec arrivent 300 ms après le bandeau « NICKEL ! »
    export const PARFAIT_RETARD_MS = 300
    export const FREIN_ASTUCE_MS = 1500, FREIN_ASTUCE_PCT = 30
    export const RALENTI_MS = 6000, RALENTI_PCT = 50, AUTOBIT_MS = 10000
    export const PAREFEU_Y0 = 10, BRIQUE_L = 24, BRIQUE_ECART = 2, PAREFEU_RECUL_PX = 12, PAREFEU_DESCENTE_PX = 6
    // le mur (son haut à y, 12 pixels de haut) touche la ligne du noyau quand y + 12 >= 92, donc à y 80
    export const BRIQUE_H = 12, PAREFEU_ENTREE_Y = -14, BRIQUES_MAX = 6, PAREFEU_FUITE_Y = 80
    // dents des flammes au-dessus du mur
    export const FLAMMES_DY = 3, FLAMMES_PAS = 6, FLAMMES_DENT = 2
    export const SONDE_MS = 4000, SONDES_MAX = 2, ALERTE_CLIGNOTE_MS = 250
    export const PAREFEU_CLIGNOTE_MS = 250, PULSATION_MS = 1000
    export const SONDES_MAX_INFINI = 3   // pare-feu du mode infini à partir du 3e (j >= 3)
    export const FUITE_EFFET_MS = 300, FUITE_FONTE_MS = 200, GEL_FUITE_MS = 0
    export const GEL_BRIQUE_MS = 60, GEL_NOYAU_PERDU_MS = 300
    export const SECOUSSE_FUITE = [200, 2], SECOUSSE_PAREFEU_FUITE = [300, 3]
    export const SECOUSSE_PAREFEU_TOMBE = [300, 3], SECOUSSE_NOYAU_PERDU = [400, 3], SECOUSSE_IEM = [150, 1]

    // ---- effets (E_ = étincelles)
    export const E_IMPACT = 6, E_IMPACT_MS = 250,
        E_VITESSE_MIN = 40, E_VITESSE_MAX = 80, E_GRAVITE = 120
    export const E_BRIQUE = 8, E_BRIQUE_MS = 300, E_FUITE = 10, E_FUITE_MS = 300
    export const E_PAREFEU = 24, E_PAREFEU_MS = 500
    export const E_NOYAU = 12, E_NOYAU_MS = 600, E_COUPE = 4
    // cercles de l'IEM : rayon 10, 20 et 30, plus 90 pixels pendant qu'ils grandissent
    export const CERCLE_IEM_MS = 400, CERCLE_IEM_R0 = 10, CERCLE_IEM_DR = 10, CERCLE_IEM_PLUS = 90
    export const BULLE_COMBO_X = 50, BULLE_COMBO_Y = 22,
        BULLE_PARFAIT_X = 62, BULLE_PARFAIT_Y = 50
    export const BULLE_X_MIN = 4, BULLE_Y_MIN = 12, BULLE_X_MAX = 156   // la bulle reste dans le terrain
    // La bulle du palier (« x2 » …) part de y 22 et finit à y 12 après sa montée de 10 pixels : jamais dans la bande du
    // panneau (y 0 à 9). Paquet qui se coupe : la bulle des points s'affiche BULLE_COUPE_DY pixels au-dessus de lui
    // (ses deux enfants apparaissent à côté, à la même hauteur).
    export const BULLE_COUPE_DY = 12

    // ---- vagues et tables
    export const V_MAX_4BITS = 34, V_MAX_8BITS = 21,
        NOMBRE_MAX = 24, INTERVALLE_MIN = 1000, ECART_COULOIR_MIN_PX = 20
    // mode infini, vague w : nombre = min(12 + w div 4, 24), v = min(14 + w div 3, 21)
    export const INFINI_NOMBRE_BASE = 12, INFINI_V_BASE = 14
    // diviseurs des deux formules
    export const INFINI_NOMBRE_DIV = 4, INFINI_V_DIV = 3
    // intervalle = max(2000 - 14 w, 1000)
    export const INFINI_INTERVALLE_BASE = 2000, INFINI_INTERVALLE_PAS = 14
    // de la vague 20 à la vague 40, le mélange des types de paquets change peu à peu
    export const INFINI_MELANGE_DEBUT = 20, INFINI_MELANGE_FIN = 40
    export const INFINI_BRIQUES_0 = 4                                               // k = min(4 + j, 6) briques
    // vitesse du pare-feu j du mode infini : 2,5 + 0,25 j pixels par seconde (fois 100 dans le code)
    export const INFINI_PAREFEU_V100_BASE = 250, INFINI_PAREFEU_V100_PAR = 25
    // à partir de j = 3 : 4,0 pixels par seconde
    export const INFINI_PAREFEU_V100_VITE = 400, INFINI_PAREFEU_VITE_J = 3
    // largeur à l'écran : au plus trois caractères par paquet
    export const XOR_MAX = 9, DOUBLE_MAX = 9, ATOUT_MIN = 1, ATOUT_MAX = 15
    // règle : au plus 10 % de zéros parmi les paquets normaux (vérifiée par un programme de test ; le jeu ne lit
    // pas cette valeur)
    export const ZEROS_MAX_PCT = 10
    // règle : sans impact, un pare-feu met au moins 17,5 s pour arriver au noyau (70 pixels divisés par sa vitesse ;
    // vérifiée par un programme de test, le jeu ne lit pas cette valeur)
    export const PAREFEU_MIN_MS = 17500
    // Paires : chaque PAIRE_CHAQUE-ième apparition amène un deuxième paquet normal (4 ou 8 bits selon le mode) à la
    // même hauteur, au moins PAIRE_ECART_COULOIRS couloirs plus loin. Il compte dans le nombre de paquets de la vague ;
    // s'il n'y a plus de place libre, il est laissé de côté. Seulement dans la campagne, de la vague PAIRE_VAGUE_MIN à
    // PAIRE_VAGUE_MAX (numéro (secteur - 1) * 6 + vague, donc de 1.4 à 3.6 : les secteurs à 4 bits). Pas de paires dans
    // les secteurs 4 et 5 ni en mode infini (PAIRE_INFINI_MIN = 9999 = jamais).
    export const PAIRE_CHAQUE = 3, PAIRE_VAGUE_MIN = 4, PAIRE_VAGUE_MAX = 18
    export const PAIRE_INFINI_MIN = 9999, PAIRE_ECART_COULOIRS = 2
    // première vague à 8 bits de la campagne (4.1) : ses N8_RONDS_DEBUT premiers paquets N8 sont des multiples de 16
    export const N8_RONDS_DEBUT = 2

    // ---- joueurs imaginaires du programme de test de l'équilibre (sur l'ordinateur) ; le jeu ne lit pas ces valeurs
    export const ROBOT_REACTION_MS = 390, ROBOT_DEBUTANT_MS = 260
    export const ROBOT_ENTRAINE_MS = 160, ROBOT_EXPERT_MS = 100, ROBOT_RAYON_MS = 150
    export const MARGE_25IPS_MS = 500  // marge pour un appareil à 25 images par seconde
    export const ALERTE_MIN_MS = 900   // règle : un paquet reste au moins 0,9 s dans la zone d'alerte avant le noyau

    // ---- panneau (la bande du haut)
    export const PANNEAU_TEXTE_Y = 1, PANNEAU_SECTEUR_X = 2, PASTILLES_X = 16
    export const PASTILLES_DX = 5, PASTILLES_Y = 3, PASTILLE = 3
    export const PASTILLE_CLIGNOTE_MS = 500
    export const PANNEAU_FLAMME_X = 16, PANNEAU_FLAMME_Y = 1, PANNEAU_BRIQUES_X = 25
    export const PANNEAU_BRIQUES_Y = 3, PANNEAU_BRIQUES_L = 18, PANNEAU_BRIQUES_H = 3
    export const PANNEAU_FLAMME_X_INFINI = 28, PANNEAU_BRIQUES_INFINI = [37, 3, 12, 3]
    export const PANNEAU_COMBO_X = 50, FENETRE_X = 64,
        FENETRE_Y = 3, FENETRE_L = 24, FENETRE_H = 2
    // à partir de x5 : le nombre du combo (font5) à y 1, la barre de la fenêtre à y 7 et 8
    export const FENETRE_Y_X5 = 7
    export const PANNEAU_SOMME_X = 92, PANNEAU_POINTS_DROITE = 157
    // dans le tutoriel : somme et combo à droite des cases
    export const TUTO_SOMME_X = 118, TUTO_SOMME_Y = 89, TUTO_COMBO_Y = 100

    // ---- cartes (secteur sauvé, système sauvé)
    export const CARTE_X0 = 12, CARTE_Y0 = 24, CARTE_X1 = 148, CARTE_Y1 = 100
    export const CARTE_TITRE_Y = 32, CARTE_POINTS_Y = 48, CARTE_ANNEAUX_Y = 62, CARTE_SUIVANT_Y = 78
    export const CARTE_LIGNE_Y = 52, CARTE_FIN_POINTS_Y = 66, CARTE_ANNEAU_R = 3
    // carte après le pare-feu 3 : coche + « Infini »
    export const CARTE_INFINI_Y = 89, CARTE_ICONE_L = 7, CARTE_ICONE_ECART = 3
    // Calliope Hacker (32 x 20, Dessins.dessinerHackerCarte). Carte de secteur : à gauche des anneaux, entre la ligne
    // des points (y 48 à 55) et la ligne « Suivant : » (y 78). Carte de fin : à gauche des anneaux qui pulsent, sous la
    // ligne des points (y 66 à 73). Noyau perdu : à partir de FIGURE_ALARME_MS (après le gel de 300 ms et la secousse
    // de 400 ms), un cadre couvre le terrain (y 10 à 91), la figure est sous le bandeau « NOYAU PERDU ! » (y 44 à 60),
    // l'écran de l'ordinateur est rouge. HACKER_CURSEUR_MS : le curseur sur l'écran change une fois par seconde, pas
    // plus vite (pas de clignotement rapide).
    export const CARTE_FIGURE_X = 16, CARTE_FIGURE_Y = 57, CARTE_FIN_FIGURE_Y = 77, HACKER_CURSEUR_MS = 1000
    export const FIGURE_ALARME_MS = 400, FIGURE_ALARME_X = 64, FIGURE_ALARME_Y = 66

    // ---- modes, valeurs de départ, graines du hasard
    export const VAGUES_PAR_SECTEUR = 6, SECTEURS = 5, INFINI_PAREFEU_CHAQUE = 5
    export const VALEUR_INFINI = 100, DETAIL_INFINI_BASE = 100, DETAIL_CAMPAGNE_FINIE = 6
    export const GRAINE_VAGUE_BASE = 0x1B57, GRAINE_VAGUE_SECTEUR = 101
    export const GRAINE_VAGUE_NUMERO = 7, GRAINE_PAREFEU_BASE = 0x2F00, GRAINE_PAREFEU_SECTEUR = 31
    export const GRAINE_INFINI_MELANGE = 0x9E37, TUTO_GRAINE = 1, TITRE_GRAINE = 42

    // ---- titre et page des secteurs
    export const TITRE_PLUIE_COLONNES = 12, TITRE_PLUIE_X0 = 6
    export const TITRE_PLUIE_DX = 13, PLUIE_QUEUE = 5, TITRE_PLUIE_VITESSE = 30
    export const PLUIE_CHIFFRE_MS = 300
    export const TITRE_CADRE_X0 = 24, TITRE_CADRE_Y0 = 6, TITRE_CADRE_X1 = 136, TITRE_CADRE_Y1 = 42
    export const TITRE_LETTRES_Y = 8, TITRE_BANDE_Y0 = 52, TITRE_BANDE_Y1 = 104
    export const TITRE_LIGNE_DROITE = 152, TITRE_LIGNE_Y = 108, TITRE_BAS_Y0 = 105, TITRE_BAS_Y1 = 116
    // quand le menu est visible, le fond ENCRE commence à y 42 : la ligne du record du modèle commun est à y 45
    export const TITRE_RECORD_Y0 = 42
    export const CHOIX_TITRE_Y = 6, CHOIX_LIGNE_Y0 = 20, CHOIX_LIGNE_DY = 15
    export const CHOIX_ICONE_X = 10, CHOIX_CODE_X = 22, CHOIX_NOM_X = 42
    export const CHOIX_DROITE_X = 150, CHOIX_FERME_Y = 99,
        CHOIX_TOUCHES_Y = 108, CHOIX_CADRE_X0 = 6, CHOIX_CADRE_X1 = 154
    export const CHOIX_ATTENTE_MS = 400, CHOIX_REPETE_MS = 150
    export const VAGUE_PAREFEU = 7    // meilleure vague d'un secteur : 7 = pare-feu atteint
    // le mode infini s'ouvre quand le secteur 4 est atteint (le mode 8 bits est alors connu)
    export const INFINI_SECTEUR = 4
    // page du mode infini encore fermé (pages[1])
    export const INFINI_TITRE_Y = 52, INFINI_ICONE_Y = 64, INFINI_FERME_Y = 76, INFINI_RETOUR_Y = 92

    // ---- tutoriel
    export const TUTO_TOUCHE_X = 149, TUTO_TOUCHE_Y = 97, TUTO_ARRET_Y = 50, TUTO_CLIGNOTE_MS = 15000
    export const TUTO_V_ARRET = 5, TUTO_VAGUE_V = 10, TUTO_VAGUE_ECART_MS = 2500, TUTO_FLECHE_MS = 300
    // Les paquets arrêtés du tutoriel partent de y 16 : leurs 5 pixels du bas sont déjà sous la bande de texte (de y 0
    // à y 22). Ils comptent comme visibles à partir de y 21 (le chiffre est sous la bande). À 5 pixels par seconde, on
    // peut donc les viser une seconde après le début de l'étape.
    export const TUTO_DEPART_Y = 16, TUTO_VISIBLE_Y = 21
    export const TUTO_ETAPES = 6

    // ---- intro (les tables sont dans cinema.ts)
    export const INTRO_SCENES_MS = 58000                        // 8000 + 10000 + 10000 + 12000 + 11000 + 7000
    export const INTRO_LIGNE_NOYAU_Y = 84, INTRO_FUITE_Y4 = 72
    export const INTRO_ALERTE_Y4 = 50, INTRO_FUITE_Y5 = 46, INTRO_ALERTE_Y5 = 24
    export const INTRO_CONSOLE_Y = 60

    // ---- bits des astuces dans la sauvegarde (un bit par astuce déjà vue)
    export const ASTUCE_HEX = 0, ASTUCE_MIROIR = 1, ASTUCE_DOUBLE = 2,
        ASTUCE_XOR = 3, ASTUCE_8BITS = 4, ASTUCE_COUPE = 5, ASTUCE_IEM = 6
    export const ASTUCE_RALENTI = 7, ASTUCE_AUTOBIT = 8, ASTUCE_PAREFEU = 9, ASTUCE_BLOCAGE = 10, ASTUCE_FUITE = 11

    export const AUCUNE_TOUCHE: Touches.EtatTouches = { tenu: 0, appuye: 0, relache: 0 }
}

// Types de paquets ; lettres N H M D X S E O A B dans les données des vagues (Vagues.typeDuCode(lettre) les traduit).
enum Paquet {
    Aucun = 0, Normal = 1, Hex = 2, Miroir = 3, Double = 4, Xor = 5,
    Coupe = 6, Iem = 7, Ralenti = 8, Autobit = 9, Brique = 10, Sonde = 11
}
// Modes de Jeu.lancer (FondTitre = fond de l'écran titre, sans partie).
enum ModeJeu { Campagne = 0, Infini = 1, Tutoriel = 2, FondTitre = 3 }
// Phases d'une partie.
enum Phase {
    CompteARebours = 0, Vague = 1, VagueFinie = 2, ArriveePareFeu = 3, PareFeu = 4,
    PareFeuTombe = 5, SecteurSauve = 6, SystemeSauve = 7, NoyauPerdu = 8, Fin = 9
}
