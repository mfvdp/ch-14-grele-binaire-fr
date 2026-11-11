// Modèle commun : outils pour le texte, cadres, grande police, bandeaux, bulles et ligne de diagnostic.
// Règles : toujours donner la police (sans police, certains caractères prennent font12 et la mise en page se casse) ;
// les textes du catalogue en font5 seulement avec ecrireMalin (font5 n'a pas d'accents) ;
// les couleurs de l'interface seulement par leurs rôles dans ReglagesJeu (COULEUR_FOND pour le cadre, COULEUR_CADRE
// pour le bord, COULEUR_TEXTE pour le texte, COULEUR_ACCENT pour ce qui est mis en avant, COULEUR_PALE pour le reste) ;
// ne fabrique pas de nouveaux textes à chaque image (garde-les de côté).

namespace Ecran {
    // L'image « screen » de la machine, l'écran sur lequel tout est dessiné. noyau-deroulement.ts dessine en passant
    // par cette fonction.
    export function surface(): Image { return screen }

    // ---- réglages des bandeaux ----
    export const BANDEAU_PRIORITE = 1 // passe avant les bandeaux normaux ; file pleine : chasse le dernier normal
    export const BANDEAU_INTERROMPRE = 2 // remplace tout de suite le bandeau visible (celui-ci revient ensuite)
    export const BANDEAU_REPETER = 4 // peut entrer deux fois de suite dans la file

    // ---- texte ----
    export function estAscii(s: string): boolean {
        for (let i = 0; i < s.length; i++) {
            const c = s.charCodeAt(i)
            if (c < 32 || c > 126) return false
        }
        return true
    }

    // font5 seulement si chaque caractère est un caractère ASCII de 32 à 126 ; sinon font8 (même
    // largeur, 3 pixels de plus).
    export function ecrireMalin(s: string, x: number, y: number, couleur: number): void {
        screen.print(s, x, y, couleur, estAscii(s) ? image.font5 : image.font8)
    }

    export function milieuX(s: string): number { return (Noyau.LARGEUR_ECRAN - s.length * Noyau.LARGEUR_LETTRE) >> 1 }

    // Texte centré en font8 ; petit = avec ecrireMalin (font5 si tout est en ASCII).
    export function ecrireAuMilieu(s: string, y: number, couleur: number, petit?: boolean): void {
        const x = milieuX(s)
        if (petit) ecrireMalin(s, x, y, couleur)
        else screen.print(s, x, y, couleur, image.font8)
    }

    // Texte avec une ombre d'un pixel en COULEUR_FOND (lisible sur un fond qui bouge).
    export function ecrireAvecOmbre(s: string, x: number, y: number, couleur: number): void {
        screen.print(s, x + 1, y + 1, ReglagesJeu.COULEUR_FOND, image.font8)
        screen.print(s, x, y, couleur, image.font8)
    }

    export function ecrireMalinAvecOmbre(s: string, x: number, y: number, couleur: number): void {
        ecrireMalin(s, x + 1, y + 1, ReglagesJeu.COULEUR_FOND)
        ecrireMalin(s, x, y, couleur)
    }

    // Cadre en COULEUR_FOND avec un bord d'un pixel en COULEUR_CADRE. (x1, y1) est le coin en bas à droite,
    // juste à l'extérieur.
    export function dessinerCadre(x0: number, y0: number, x1: number, y1: number): void {
        screen.fillRect(x0, y0, x1 - x0, y1 - y0, ReglagesJeu.COULEUR_FOND)
        screen.drawRect(x0, y0, x1 - x0, y1 - y0, ReglagesJeu.COULEUR_CADRE)
    }

    // Étiquette à gauche, valeur alignée à droite (lignes de la fin de partie).
    export function ecrireLigne(etiquette: string, valeur: string, y: number, x0: number, x1: number): void {
        screen.print(etiquette, x0, y, ReglagesJeu.COULEUR_TEXTE, image.font8)
        screen.print(valeur, x1 - valeur.length * Noyau.LARGEUR_LETTRE, y, ReglagesJeu.COULEUR_TEXTE, image.font8)
    }

    // ---- grande police : lettres de 5 sur 7 points, A à Z et 0 à 9, à toute échelle à partir de 1 ----
    // En plus, les majuscules accentuées À Á È É Ê Í Ó Ú Ç Ñ Ä Ö Ü pour les noms des jeux dans chaque langue (la lettre
    // est tassée sur 5 lignes sous l'accent, comme sur les petits écrans à caractères). Chaque caractère avance de 6
    // fois l'échelle ; les autres caractères sont dessinés en font8 agrandie.
    // Lignes des motifs : 7 octets par lettre, le bit 4 est la colonne de gauche, dans l'ordre de GRANDS_CARACTERES,
    // puis de GRANDS_ACCENTS.
    const GRANDS_CARACTERES = "ACEHIKLNOPRSUBDFGJMQTVWXYZ0123456789"
    // numéros des majuscules accentuées (Latin-1, un octet chacune ; des nombres et pas un texte, pour que leurs
    // petites lettres font8 ne soient pas ajoutées au programme)
    const GRANDS_ACCENTS = hex`c0c1c8c9cacdd3dac7d1c4d6dc`
    const GRANDS_MOTIFS = hex`0e11111f1111110f10101010100f1f10101e10101f1111111f1111111f04040404041f111214181412111010101010101f111915131111110e11111111110e1e11111e1010101e11111e1412110f10100e01011e1111111111110e1e11111e11111e1e11111111111e1f10101e1010100f10101711110f0101010101110e111b15151111110e11111115120d1f04040404040411111111110a041111111515150a11110a040a111111110a040404041f01020408101f0e11131519110e040c040404040e0e11010204081f1f02040201110e02060a121f02021f101e0101110e0608101e11110e1f0102040808080e11110e11110e0e11110f01020c08040e111f111102040e111f111108041f101e101f02041f101e101f040a1f101e101f02041f0404041f02040e1111110e0204111111110e0f1010100f040c0d1211191513110a000e111f11110a000e1111110e0a00111111110e`
    let grandePolice2: image.Font = null
    let grandePolice3: image.Font = null

    export function ecrireGrand(s: string, x: number, y: number, echelle: number,
        couleur: number, ombre: number): void {
        if (!s) return
        if (ombre >= 0) {
            const d = Math.max(1, echelle >> 1)
            ecrireLigneGrande(s, x + d, y + d, echelle, ombre)
        }
        ecrireLigneGrande(s, x, y, echelle, couleur)
    }

    // Largeur exacte sans l'espace à la fin : (6 * n - 1) * echelle.
    export function largeurGrand(s: string, echelle: number): number {
        if (!s || s.length == 0) return 0
        return (s.length * 6 - 1) * echelle
    }

    function ecrireLigneGrande(s: string, x: number, y: number, echelle: number, couleur: number): void {
        for (let i = 0; i < s.length; i++) {
            const codeCaractere = s.charCodeAt(i)      // pas de nouveau texte d'un caractère par lettre et par image
            const cx = x + i * 6 * echelle
            if (codeCaractere == 32) continue
            let g = -1
            for (let j = 0; j < GRANDS_CARACTERES.length && g < 0; j++)
                if (GRANDS_CARACTERES.charCodeAt(j) == codeCaractere) g = j
            for (let j = 0; j < GRANDS_ACCENTS.length && g < 0; j++)
                if (GRANDS_ACCENTS[j] == codeCaractere) g = GRANDS_CARACTERES.length + j
            if (g < 0) {
                screen.print(s.charAt(i), cx, y, couleur, grandePolice(echelle))
                continue
            }
            for (let ligne = 0; ligne < 7; ligne++) {
                const bits = GRANDS_MOTIFS[g * 7 + ligne]
                let colonne0 = -1
                for (let c = 0; c <= 5; c++) {
                    const allume = c < 5 && (bits & (0x10 >> c)) != 0
                    if (allume && colonne0 < 0) colonne0 = c
                    else if (!allume && colonne0 >= 0) {
                        screen.fillRect(cx + colonne0 * echelle, y + ligne * echelle,
                            (c - colonne0) * echelle, echelle, couleur)
                        colonne0 = -1
                    }
                }
            }
        }
    }

    function grandePolice(echelle: number): image.Font {
        if (echelle >= 3) {
            if (!grandePolice3) grandePolice3 = image.scaledFont(image.font8, 3)
            return grandePolice3
        }
        if (!grandePolice2) grandePolice2 = image.scaledFont(image.font8, 2)
        return grandePolice2
    }

    // ---- file des bandeaux : un visible, au plus Noyau.BANDEAU_FILE en tout ----
    const clesBandeau: string[] = []
    const couleursBandeau: number[] = []
    const reglagesBandeau: number[] = []
    let bandeauMs = 0
    // ---- bulle ----
    let texteBulle = ""
    let bulleX = 0, bulleY = 0, bulleMs = 0

    function estPrioritaire(k: number): boolean {
        return (reglagesBandeau[k] & (BANDEAU_PRIORITE | BANDEAU_INTERROMPRE)) != 0
    }

    // Met un bandeau dans la file (clé du catalogue). La même clé n'est jamais mise deux fois de suite, sauf avec
    // BANDEAU_REPETER. Un bandeau BANDEAU_PRIORITE se place juste derrière le bandeau visible et les autres bandeaux
    // prioritaires ; si la file est pleine, il chasse le dernier bandeau normal. Un bandeau BANDEAU_INTERROMPRE
    // remplace tout de suite celui qu'on voit. Rend false si le bandeau a été jeté (ne joue le son qui va avec que pour
    // un bandeau montré).
    export function afficherBandeau(cle: string, reglages?: number, couleur?: number): boolean {
        const f = reglages === undefined ? 0 : reglages
        const c = couleur === undefined ? ReglagesJeu.COULEUR_TEXTE : couleur
        const n = clesBandeau.length
        if (n > 0 && clesBandeau[n - 1] == cle && !(f & BANDEAU_REPETER)) return false
        if (n > 0 && (f & BANDEAU_INTERROMPRE)) {
            if (n >= Noyau.BANDEAU_FILE) {
                // jeter le dernier bandeau normal, sinon le dernier tout court
                let d = n - 1
                while (d > 0 && estPrioritaire(d)) d--
                if (d == 0) d = n - 1
                clesBandeau.removeAt(d); couleursBandeau.removeAt(d); reglagesBandeau.removeAt(d)
            }
            clesBandeau.insertAt(0, cle); couleursBandeau.insertAt(0, c); reglagesBandeau.insertAt(0, f)
            bandeauMs = 0
            return true
        }
        if (!(f & (BANDEAU_PRIORITE | BANDEAU_INTERROMPRE)) || n == 0) {
            if (n >= Noyau.BANDEAU_FILE) return false
            clesBandeau.push(cle); couleursBandeau.push(c); reglagesBandeau.push(f)
            if (n == 0) bandeauMs = 0
            return true
        }
        let position = 1
        while (position < n && estPrioritaire(position)) position++
        if (n >= Noyau.BANDEAU_FILE) {
            if (position >= n) return false            // la file ne contient que des bandeaux prioritaires
            clesBandeau.pop(); couleursBandeau.pop(); reglagesBandeau.pop() // le dernier est un bandeau normal
        }
        clesBandeau.insertAt(position, cle); couleursBandeau.insertAt(position, c)
        reglagesBandeau.insertAt(position, f)
        return true
    }

    // Petit texte qui monte (par exemple PARFAIT) : il monte de Noyau.BULLE_MONTEE pixels en Noyau.BULLE_MS. Un texte,
    // pas une clé.
    export function afficherBulle(texte: string, x: number, y: number): void {
        texteBulle = texte; bulleX = x; bulleY = y; bulleMs = 0
    }

    // Le déroulement l'appelle à chaque image, sauf pendant la pause.
    export function actualiser(dt: number): void {
        if (clesBandeau.length > 0) {
            bandeauMs += dt
            if (bandeauMs >= Noyau.BANDEAU_MS) {
                clesBandeau.shift(); couleursBandeau.shift(); reglagesBandeau.shift(); bandeauMs = 0
            }
        }
        if (texteBulle.length > 0) {
            bulleMs += dt
            if (bulleMs >= Noyau.BULLE_MS) texteBulle = ""
        }
    }

    // Enlève tous les bandeaux et toutes les bulles (nouvelle partie, partie quittée, titre).
    export function effacer(): void {
        while (clesBandeau.length > 0) { clesBandeau.pop(); couleursBandeau.pop(); reglagesBandeau.pop() }
        bandeauMs = 0
        texteBulle = ""
    }

    export function nombreBandeaux(): number { return clesBandeau.length }

    // Bulle et bandeau actuel ; un jeu l'appelle à la fin de son dessin de la partie ou du tutoriel.
    export function dessinerParDessus(): void {
        if (texteBulle.length > 0) {
            const montee = Math.idiv(Noyau.BULLE_MONTEE * bulleMs, Noyau.BULLE_MS)
            // ombre d'un pixel en COULEUR_FOND
            ecrireMalinAvecOmbre(texteBulle, bulleX, bulleY - montee, ReglagesJeu.COULEUR_TEXTE)
        }
        if (clesBandeau.length > 0) dessinerBandeau(Textes.texte(clesBandeau[0]), couleursBandeau[0], bandeauMs)
    }

    // Cadre du bandeau (COULEUR_FOND, bord en COULEUR_CADRE, centré, y de 44 à 60, font8). ageMs ouvre le cadre depuis
    // la ligne du milieu en Noyau.BANDEAU_OUVERTURE_MS ; le texte apparaît quand le cadre est ouvert.
    export function dessinerBandeau(t: string, couleur: number, ageMs: number): void {
        const w = t.length * Noyau.LARGEUR_LETTRE + 14
        const x0 = (Noyau.LARGEUR_ECRAN - w) >> 1
        if (ageMs < Noyau.BANDEAU_OUVERTURE_MS) {
            const h = 2 + Math.idiv(14 * ageMs, Noyau.BANDEAU_OUVERTURE_MS)
            const y0 = 52 - (h >> 1)
            dessinerCadre(x0, y0, x0 + w, y0 + h)
            return
        }
        dessinerCadre(x0, 44, x0 + w, 60)
        ecrireAuMilieu(t, 48, couleur)
    }

    // Ligne de diagnostic (seulement avec Noyau.DIAGNOSTIC) : images par seconde, durée d'une image, état, objets du
    // jeu, lutins de la machine (normalement 0).
    export function dessinerDiagnostic(ips: number, dt: number, etatEnCours: number, objets: number): void {
        screen.fillRect(0, 113, 130, 7, ReglagesJeu.COULEUR_FOND)
        screen.print("F" + ips + " D" + dt + " M" + etatEnCours + " O" + objets
            + " S" + game.currentScene().allSprites.length, 1, 114, ReglagesJeu.COULEUR_TEXTE, image.font5)
    }
}
