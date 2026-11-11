// Catalogue des textes du jeu : 67 clés, un texte par clé. Chaque ligne a « // max N » (la longueur permise, vérifiée
// avec le catalogue de base par un programme de test). Les 36 clés de base de noyau-textes.ts (PRESENTS, SKIP,
// MENU_TUTORIAL, GO_TITLE …) servent aussi, mais ne sont pas répétées ici. Seulement les caractères de font8 (ASCII et
// Latin-1) ; pas de guillemets typographiques, de tirets longs ni de « … ». Un trou {0} compte pour 3 caractères.
// Partout, on lit les textes avec Textes.texte(cle) ou Textes.remplir(cle, valeur).

namespace TextesJeu {
    // Jeu.remplirLigne ajoute deux lignes pendant la partie : « #S » (SECTOR_N avec le numéro du secteur) et « #W »
    // (WAVE_CLEAN avec les points). Le bandeau lit sa ligne sous cette clé ; ce ne sont pas des clés du catalogue.
    export const catalogue: { [cle: string]: string } = {
        // sous-titres de l'intro, scènes 1 à 6 : ligne et ligne2 de Cinema.scenesIntro
        "I1A": "Nuit calme au terminal.", // max 26
        "I1B": "Puis le scanner s'affole.", // max 26
        "I2A": "Le hacker ne dort jamais.", // max 26
        "I2B": "Alerte. Noyau attaqué.", // max 26
        "I3A": "Flux de données. Calme.", // max 26
        "I3B": "Puis tout devient rouge.", // max 26
        "I4A": "Des nombres sur le noyau.", // max 26
        "I4B": "Deux anneaux en moins.", // max 26
        "I5A": "Quatre bits. Un clic.", // max 22
        "I5B": "Lire. Basculer. Tirer.", // max 24
        "I6A": "5 secteurs, 5 pare-feu.", // max 26
        "I6B": "Sauve le noyau.", // max 18
        // choix du menu du titre (11 caractères au plus ; avec cinq choix, le menu tient sur une colonne)
        "MENU_SECTORS": "Secteurs", // max 11
        "MENU_ENDLESS": "Infini", // max 11
        // bandeau du compte à rebours avant le mode infini, en majuscules comme tous les bandeaux
        "ENDLESS_IN": "INFINI", // max 16
        // noms des secteurs : page des secteurs et carte de secteur (SC_NEXT) ; le panneau montre seulement S1 à S5
        "SEC_1": "CONNEXION", // max 11
        "SEC_2": "ARCHIVES", // max 11
        "SEC_3": "RÉSEAU", // max 11
        "SEC_4": "SYSTÈME", // max 11
        "SEC_5": "ZONE NOYAU", // max 11
        // panneau et bandeaux (24 caractères au plus pour un bandeau)
        "HUD_WAVE": "V{0}", // max 5
        "SECTOR_N": "SECTEUR {0}", // max 16
        "WAVE_CLEAN": "NICKEL ! +{0}", // max 18
        "PERFECT": "PARFAIT !", // max 10
        "BOSS_IN": "PARE-FEU !", // max 14
        "BOSS_LAYER": "DEUXIÈME COUCHE !", // max 18
        "BOSS_DOWN": "PARE-FEU DÉTRUIT !", // max 18
        "GO_CORE": "NOYAU PERDU !", // max 18
        // carte de secteur et carte de fin
        "SC_DONE": "SECTEUR {0} SAUVÉ !", // max 20
        "SC_NEXT": "Suivant :", // max 10
        "END_TITLE": "SYSTÈME SAUVÉ !", // max 16
        "END_LINE": "Noyau intact. Merci !", // max 22
        // astuces de la première rencontre : bandeau, et le jeu ralentit 1,5 s
        "HINT_HEX": "HEX : A-F = 10-15 !", // max 24
        "HINT_MIRROR": "MIROIR : 15 - NOMBRE !", // max 24
        "HINT_DOUBLE": "DOUBLE : TOUR À TOUR !", // max 24
        "HINT_XOR": "XOR : BITS DIFFÉRENTS !", // max 24
        "HINT_8BIT": "B : AUTRE NIBBLE ! x16", // max 24
        "HINT_SPLIT": "SPLIT : SE COUPE EN 2 !", // max 24
        "HINT_EMP": "IEM : EFFACE TOUT !", // max 24
        "HINT_OVER": "OVERCLOCK : RALENTI !", // max 24
        "HINT_AUTO": "AUTOBIT : GAUCHE AUTO !", // max 24
        "HINT_BOSS": "DE GAUCHE À DROITE !", // max 24
        "HINT_JAM": "RATÉ : PORT BLOQUÉ !", // max 24
        "HINT_LEAK": "NOYAU TOUCHÉ ! -1 ANNEAU", // max 24
        // tutoriel : titres des étapes (20 caractères au plus), astuces (26), messages (18)
        "TUT_1": "Un bit", // max 20
        "TUT_1H": "GAUCHE : allume le bit 8.", // max 26
        "TUT_2": "Feu", // max 20
        "TUT_2H": "A tire sur le paquet 8.", // max 26
        "TUT_3": "Composer un nombre", // max 20
        "TUT_3H": "5 = 4+1 : HAUT, DROITE, A", // max 26
        "TUT_4": "Un seul bit", // max 20
        "TUT_4H": "7 = 5 + 2 : juste BAS, A !", // max 26
        "TUT_5": "Le plus proche", // max 20
        "TUT_5H": "B efface. Le 12 d'abord !", // max 26
        "TUT_6": "Vague", // max 20
        "TUT_6H": "6 paquets. Tiens bon !", // max 26
        "TUT_WRONG": "Mauvais motif !", // max 18
        "TUT_MOREBITS": "Plus d'un bit !", // max 18
        "TUT_LOWEST": "Le plus proche !", // max 18
        // page des secteurs ; SEL_LOCKED sert aussi dans le cadre du mode infini fermé (144 pixels à l'intérieur : 24
        // caractères au plus, {0} = un chiffre)
        "SEL_TITLE": "Secteurs", // max 12
        "SEL_LOCKED": "Termine le secteur {0}", // max 24
        "SEL_KEYS": "A : Jouer   B : Retour", // max 24
        // lignes de fin de partie (étiquettes : 14 caractères au plus)
        "GO_SECTOR": "Secteur", // max 9
        "GO_WAVE": "Vague", // max 9
        "GO_NEXT": "Objectif", // max 14
        "GO_FIREWALL": "Pare-feu", // max 9
        "GO_COMBO": "Combo", // max 9
    }
}
