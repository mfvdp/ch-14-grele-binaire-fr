// Données des vagues et des pare-feu. Seulement des données et des calculs avec des nombres entiers ; aucune commande
// de MakeCode à part les tables hex : les programmes de test sur l'ordinateur peuvent donc lire ce fichier. Si tu
// changes un nombre ici, joue ensuite quelques vagues : un paquet doit toujours rester assez longtemps visible pour
// qu'on ait le temps de régler son motif.
//
// Table de la campagne : une seule table hex, 16 octets par vague, les vagues 1.1 à 5.6 dans l'ordre :
//   octet 0       nombre de paquets
//   octet 1       v, vitesse en pixels par seconde
//   octet 2       intervalle / 50 (chaque intervalle est un multiple de 50 ms, il tient dans un octet)
//   octets 3, 4   vmin, vmax
//   octets 5-11   parts N4 N8 H M D X S en %
//   octets 12-15  type d'atout 1, position 1, type d'atout 2, position 2
//                 (Paquet.Iem 7, Ralenti 8, Autobit 9, 0 = aucun ; la position va de 1 au nombre de paquets)
// Table des pare-feu, 10 octets par secteur :
//   k, couches, vitesse10 de la couche 1, vitesse10 de la couche 2, sondes, parts N4 N8 H M X en %
// Codes des types : N4 normal à 4 bits, N8 normal à 8 bits, H hex, M miroir, D double, X XOR, S se coupe.

namespace Vagues {
    export class DonneesVague {
        nombre: number; v: number; intervalle: number
        vmin: number; vmax: number          // valeurs permises des paquets normaux
        parts: number[]                     // N4, N8, H, M, D, X, S en %
        atouts: number[]                    // [type, position, type, position], 0 = aucun
        constructor() {
            this.nombre = 0; this.v = 0; this.intervalle = 0; this.vmin = 0; this.vmax = 0
            this.parts = [0, 0, 0, 0, 0, 0, 0]; this.atouts = [0, 0, 0, 0]
        }
    }
    export class DonneesPareFeu {
        k: number; couches: number
        vitesse10: number   // pixels par seconde x 10 (couche 1)
        vitesse10C2: number // pixels par seconde x 10 de la couche 2 (secteur 5 : 3,5)
        sondes: boolean
        partsTypes: number[] // N4, N8, H, M, X en %
        constructor() {
            this.k = 0; this.couches = 1; this.vitesse10 = 0; this.vitesse10C2 = 0
            this.sondes = false; this.partsTypes = [0, 0, 0, 0, 0]
        }
    }

    const CAMPAGNE = hex`
        06093401076400000000000000000000 080a30010f6400000000000000000000 0a0b2c010f6400000000000000000000
        0a0c28000f6400000000000007050000 0c0d26000f6400000000000000000000 0c0e24000f6400000000000007080000
        080c28000f3c00280000000000000000 0a0d26000f3c00280000000000000000 0a0d26000f32001e1400000008060000
        0c0e24000f2d001e1900000000000000 0c0f22000f28001e1e00000007070000 0e1020000f28001e1e000000080a0000
        0a0f24000f2d000f0f19000000000000 0c1022000f28000f1419000007060000 0c1022000f23000f0f0f140000000000
        0e1120000f1e000f0f14140009070000 0e121f000f1e000a1414140008090000 10121e000f1e000a14141400070b0000
        0a0c34003f3c28000000000000000000 0c0d30007f3232000000000008060000 0c0e2e00ff282d000000000f00000000
        0e0f2c00ff1e2d000000001909080000 0e102a00ff1e2d000000001908090000 10112800ff19320000000019070b0000
        0e102800ff141e0a0a0a0a0a08070000 0e112600ff141e0a0a0a0a0a07080000 10112400ff0f1e0a0a0a0f0a09090000
        10132200ff0f1e0a0a0a0f0a070a0000 12142000ff0f1e0a0a0a0f0a080c0000 14151e00ff0f1e0a0a0a0f0a070e0907`
    const PAREFEUX = hex`
        04011e1e006400000000 05012323013200320000 06012828012800001e1e 06011919011e46000000 06021e23010f280f0f0f`
    // parts des types en mode infini : jusqu'à la vague 19 comme la vague 5.3, puis de la vague 20 à 40 elles glissent
    // vers le but ; N8 = 100 - le reste
    const INFINI_A = hex`0f1e0a0a0a0f0a`
    const INFINI_B = hex`0032050f051405`
    // première apparition de chaque type en paires [secteur, vague], numéro = valeur du type Paquet ; la vague 7 veut
    // dire le pare-feu
    const PREMIERES = hex`0000 0101 0201 0203 0301 0303 0403 0104 0203 0304 0107 0207`

    // valeurs d'un paquet qui se coupe : au moins deux bits allumés ; le numéro est tiré avec generateur.entre(0, 10)
    export const VALEURS_COUPE = hex`03050607090a0b0c0d0e0f`

    const donneesV = new DonneesVague()
    const donneesPF = new DonneesPareFeu()

    function remplirVague(o: number): DonneesVague {
        donneesV.nombre = CAMPAGNE[o]; donneesV.v = CAMPAGNE[o + 1]; donneesV.intervalle = CAMPAGNE[o + 2] * 50
        donneesV.vmin = CAMPAGNE[o + 3]; donneesV.vmax = CAMPAGNE[o + 4]
        for (let k = 0; k < 7; k++) donneesV.parts[k] = CAMPAGNE[o + 5 + k]
        for (let k = 0; k < 4; k++) donneesV.atouts[k] = CAMPAGNE[o + 12 + k]
        return donneesV
    }

    // secteur 1 à 5, vague 1 à 6 ; remplit et rend toujours le même objet (rien de nouveau n'est créé à chaque appel)
    export function vagueCampagne(secteur: number, vague: number): DonneesVague {
        const s = Math.max(1, Math.min(Valeurs.SECTEURS, secteur))
        const w = Math.max(1, Math.min(Valeurs.VAGUES_PAR_SECTEUR, vague))
        return remplirVague(((s - 1) * Valeurs.VAGUES_PAR_SECTEUR + w - 1) * 16)
    }

    // secteur 1 à 5
    export function pareFeu(secteur: number): DonneesPareFeu {
        const o = (Math.max(1, Math.min(Valeurs.SECTEURS, secteur)) - 1) * 10
        donneesPF.k = PAREFEUX[o]; donneesPF.couches = PAREFEUX[o + 1]; donneesPF.vitesse10 = PAREFEUX[o + 2]
        donneesPF.vitesse10C2 = PAREFEUX[o + 3]; donneesPF.sondes = PAREFEUX[o + 4] != 0
        for (let k = 0; k < 5; k++) donneesPF.partsTypes[k] = PAREFEUX[o + 5 + k]
        return donneesPF
    }

    // vague w du mode infini, w >= 1 (formules : voir valeurs.ts, INFINI_*)
    export function vagueInfinie(w: number): DonneesVague {
        donneesV.nombre = Math.min(Valeurs.INFINI_NOMBRE_BASE + ((w / Valeurs.INFINI_NOMBRE_DIV) | 0),
            Valeurs.NOMBRE_MAX)
        donneesV.v = Math.min(Valeurs.INFINI_V_BASE + ((w / Valeurs.INFINI_V_DIV) | 0), Valeurs.V_MAX_8BITS)
        donneesV.intervalle = Math.max(Valeurs.INFINI_INTERVALLE_BASE - Valeurs.INFINI_INTERVALLE_PAS * w,
            Valeurs.INTERVALLE_MIN)
        donneesV.vmin = 0; donneesV.vmax = Valeurs.N8_MAX
        const f = Math.min(Math.max(w - Valeurs.INFINI_MELANGE_DEBUT, 0),
            Valeurs.INFINI_MELANGE_FIN - Valeurs.INFINI_MELANGE_DEBUT)
        let total = 0
        for (let k = 0; k < 7; k++) {
            if (k == 1) continue
            const a = INFINI_A[k], b = INFINI_B[k]
            donneesV.parts[k] = a + (((b - a) * f / (Valeurs.INFINI_MELANGE_FIN - Valeurs.INFINI_MELANGE_DEBUT)) | 0)
            total += donneesV.parts[k]
        }
        donneesV.parts[1] = 100 - total
        const m = w % 3
        // pas d'IEM dans la vague 1 (1 mod 3 = 1 donne le ralenti)
        donneesV.atouts[0] = m == 1 ? Paquet.Ralenti : m == 2 ? Paquet.Autobit : Paquet.Iem
        donneesV.atouts[1] = donneesV.nombre >> 1
        donneesV.atouts[2] = 0; donneesV.atouts[3] = 0
        return donneesV
    }

    // pare-feu j du mode infini (après la vague 5 j). Pour j = 1, vitesse10 ne peut pas garder 2,75 pixels par seconde,
    // on arrondit donc à 28.
    export function pareFeuInfini(j: number): DonneesPareFeu {
        donneesPF.k = Math.min(Valeurs.INFINI_BRIQUES_0 + j, Valeurs.BRIQUES_MAX)
        donneesPF.couches = j >= 2 ? 2 : 1
        const vitesse100 = j >= Valeurs.INFINI_PAREFEU_VITE_J ? Valeurs.INFINI_PAREFEU_V100_VITE
            : Math.min(Valeurs.INFINI_PAREFEU_V100_BASE + Valeurs.INFINI_PAREFEU_V100_PAR * j,
                Valeurs.INFINI_PAREFEU_V100_VITE)
        donneesPF.vitesse10 = ((vitesse100 + 5) / 10) | 0
        donneesPF.vitesse10C2 = donneesPF.vitesse10
        donneesPF.sondes = j >= 2
        const o = 4 * 10                                                    // parts des types comme au secteur 5
        for (let k = 0; k < 5; k++) donneesPF.partsTypes[k] = PAREFEUX[o + 5 + k]
        return donneesPF
    }

    // vrai dans les secteurs 4 et 5 de la campagne et en mode infini
    export function huitBits(modeJeu: ModeJeu, secteur: number): boolean {
        return modeJeu == ModeJeu.Infini || ((modeJeu == ModeJeu.Campagne) && secteur >= 4)
    }

    export function graineVague(secteur: number, vague: number): number {
        return Valeurs.GRAINE_VAGUE_BASE + Valeurs.GRAINE_VAGUE_SECTEUR * secteur
            + Valeurs.GRAINE_VAGUE_NUMERO * vague
    }
    export function grainePareFeu(secteur: number, couche: number): number {
        return Valeurs.GRAINE_PAREFEU_BASE + Valeurs.GRAINE_PAREFEU_SECTEUR * secteur + couche
    }
    export function graineVagueInfinie(grainePartie: number, w: number): number {
        const s = (grainePartie ^ (Valeurs.GRAINE_INFINI_MELANGE * w)) | 0
        return s == 0 ? 1 : s
    }

    // graine du pare-feu j du mode infini (vague 5 j), couche 1 ou 2, jamais 0 : elle vient de la graine de la partie,
    // comme les vagues
    export function grainePareFeuInfini(grainePartie: number, j: number, couche: number): number {
        const s = graineVagueInfinie(grainePartie, Valeurs.INFINI_PAREFEU_CHAQUE * j) ^ grainePareFeu(0, couche)
        return s == 0 ? 1 : s
    }

    // « N » -> Paquet.Normal … (lettres des types : N H M D X S E O A B) ; lettre inconnue -> Paquet.Aucun
    export function typeDuCode(lettre: string): number {
        const i = "NHMDXSEOAB".indexOf(lettre)
        return i < 0 ? Paquet.Aucun : i + 1
    }

    // [secteur, vague] de la première apparition d'un type (pour un programme de test) ; vague 7 = pare-feu
    export function premiereApparition(type: number): number[] {
        const t = type >= 0 && type <= Paquet.Sonde ? type : 0
        return [PREMIERES[2 * t], PREMIERES[2 * t + 1]]
    }
}
