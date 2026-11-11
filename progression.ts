// Données du jeu dans la sauvegarde, après celles du modèle commun (noyau-sauvegarde.ts, Sauvegarde).
// Le jeu a 32 octets après les 56 octets du noyau (ReglagesJeu.TAILLE_SAUVEGARDE = 88). Les positions comptent à partir
// de Sauvegarde.DEBUT_JEU ; dans un nombre, l'octet faible vient d'abord. Les fonctions noter… changent seulement la
// copie en mémoire. Le modèle commun l'écrit à la fin d'une partie (Deroulement.finirPartie), quand on quitte par la
// pause et avec les initiales. Le jeu lui-même écrit seulement dans enregistrerSecteur (secteur sauvé). Pendant une
// partie, on change seulement des données qu'on peut aussi enregistrer quand la partie est interrompue : bits des
// astuces, meilleure vague par secteur, meilleur combo, nombre de paquets, palette du titre.
//
//  pos taille donnée
//    0  1   plus haut secteur ouvert, 1 à 5 (0 dans une sauvegarde vide = 1)
//    1  1   secteurs sauvés : bit k-1 pour le secteur k, bit 5 = campagne finie (secteur 5 sauvé)
//    2  2   bits des astuces 0 à 11 (Valeurs.ASTUCE_*), U16
//    4  4   record de la campagne (I32)
//    8  4   record du mode infini (I32)
//   12  2   meilleure vague du mode infini (U16)
//   14  1   meilleur combo des anciennes sauvegardes (U8, jusqu'à 255 ; on le lit seulement pour elles)
//   15  1   réservé (0)
//   16  4   nombre total de paquets touchés (I32)
//   20  5   meilleure vague par secteur 1 à 5 (U8 : 0 aucune, 1 à 6 vagues, 7 = pare-feu atteint)
//   25  1   palette du titre (secteur 1 à 5 de la dernière partie ; 0 = 1)
//   26  4   réservé (0)
//   30  2   meilleur combo (U16 : le combo continue à travers les vagues et les pare-feu ; une campagne sans faute
//           donne environ 480)

namespace Progression {
    const POS_OUVERT = 0, POS_SAUVES = 1, POS_ASTUCES = 2, POS_RECORD_CAMPAGNE = 4, POS_RECORD_INFINI = 8
    const POS_RECORD_VAGUE = 12, POS_RECORD_COMBO_U8 = 14, POS_PAQUETS = 16
    const POS_VAGUE_SECTEUR = 20, POS_PALETTE_TITRE = 25, POS_RECORD_COMBO = 30
    const BIT_CAMPAGNE_FINIE = 5

    // 1 à 5 (0 dans le tampon -> 1)
    export function dernierSecteurOuvert(): number {
        return Math.max(1, Math.min(Valeurs.SECTEURS, Sauvegarde.lireU8(POS_OUVERT)))
    }
    // le bit secteur - 1 à la position 1
    export function estSauve(secteur: number): boolean {
        return (Sauvegarde.lireU8(POS_SAUVES) & (1 << (secteur - 1))) != 0
    }
    // bit 5 (mis en même temps que le secteur 5)
    export function estCampagneFinie(): boolean {
        return (Sauvegarde.lireU8(POS_SAUVES) & (1 << BIT_CAMPAGNE_FINIE)) != 0
    }
    // met le bit du secteur sauvé et ouvre le secteur suivant (au plus 5) ; le secteur 5 met aussi « campagne finie ».
    // Rien n'est encore écrit sur l'appareil.
    export function noterSauve(secteur: number): void {
        if (secteur < 1 || secteur > Valeurs.SECTEURS) return
        let c = Sauvegarde.lireU8(POS_SAUVES) | (1 << (secteur - 1))
        if (secteur == Valeurs.SECTEURS) c |= 1 << BIT_CAMPAGNE_FINIE
        Sauvegarde.mettreU8(POS_SAUVES, c)
        const u = Math.min(Valeurs.SECTEURS, secteur + 1)
        if (u > dernierSecteurOuvert()) Sauvegarde.mettreU8(POS_OUVERT, u)
    }

    export function astuceVue(bit: number): boolean { return (Sauvegarde.lireU16(POS_ASTUCES) & (1 << bit)) != 0 }
    // seulement dans la copie en mémoire ; écrit avec le prochain enregistrement (fin de partie, sortie, secteur sauvé)
    export function noterAstuce(bit: number): void {
        Sauvegarde.mettreU16(POS_ASTUCES, Sauvegarde.lireU16(POS_ASTUCES) | (1 << bit))
    }

    // Lire et noter, sans plus : c'est celui qui appelle qui compare (il note seulement un vrai nouveau record).
    export function recordCampagne(): number { return Sauvegarde.lireI32(POS_RECORD_CAMPAGNE) }
    export function noterRecordCampagne(v: number): void { Sauvegarde.mettreI32(POS_RECORD_CAMPAGNE, v) }
    export function recordInfini(): number { return Sauvegarde.lireI32(POS_RECORD_INFINI) }
    export function noterRecordInfini(v: number): void { Sauvegarde.mettreI32(POS_RECORD_INFINI, v) }
    export function recordVague(): number { return Sauvegarde.lireU16(POS_RECORD_VAGUE) }
    export function noterRecordVague(v: number): void { Sauvegarde.mettreU16(POS_RECORD_VAGUE, v) }
    // U16 aux octets 30 et 31 ; une ancienne sauvegarde a encore son record dans l'U8 à la position 14
    export function recordCombo(): number {
        return Math.max(Sauvegarde.lireU16(POS_RECORD_COMBO), Sauvegarde.lireU8(POS_RECORD_COMBO_U8))
    }
    export function noterRecordCombo(v: number): void { Sauvegarde.mettreU16(POS_RECORD_COMBO, Math.min(0xffff, v)) }
    export function paquets(): number { return Sauvegarde.lireI32(POS_PAQUETS) }
    export function ajouterPaquets(n: number): void {
        Sauvegarde.mettreI32(POS_PAQUETS, Math.min(0x7fffffff, paquets() + n))
    }

    // 0 à 7 (0 aucune, 1 à 6 vagues, 7 = pare-feu atteint), secteur 1 à 5
    export function meilleureVague(secteur: number): number {
        return secteur >= 1 && secteur <= Valeurs.SECTEURS ? Sauvegarde.lireU8(POS_VAGUE_SECTEUR + secteur - 1) : 0
    }
    export function noterMeilleureVague(secteur: number, w: number): void {
        if (secteur >= 1 && secteur <= Valeurs.SECTEURS) {
            Sauvegarde.mettreU8(POS_VAGUE_SECTEUR + secteur - 1, Math.max(0, Math.min(Valeurs.VAGUE_PAREFEU, w)))
        }
    }

    // secteur 1 à 5 dont l'écran titre montre la palette (0 dans le tampon -> 1)
    export function paletteTitre(): number {
        return Math.max(1, Math.min(Valeurs.SECTEURS, Sauvegarde.lireU8(POS_PALETTE_TITRE)))
    }
    export function noterPaletteTitre(secteur: number): void {
        Sauvegarde.mettreU8(POS_PALETTE_TITRE, Math.max(1, Math.min(Valeurs.SECTEURS, secteur)))
    }

    // Secteur sauvé : noterSauve, puis la palette du titre du secteur suivant, puis un seul Sauvegarde.enregistrer()
    // (qui écrit seulement si des octets ont changé). Les bits des astuces, les meilleures vagues et le reste notés
    // pendant la partie sont écrits en même temps.
    export function enregistrerSecteur(secteur: number): void {
        noterSauve(secteur)
        noterPaletteTitre(Math.min(Valeurs.SECTEURS, secteur + 1))
        Sauvegarde.enregistrer()
    }
}
