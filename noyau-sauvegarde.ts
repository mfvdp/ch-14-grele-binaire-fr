// Modèle commun : la sauvegarde avec numéro de version et somme de contrôle, le classement des 5 meilleurs avec
// initiales, et le volume.
// Un tampon de ReglagesJeu.TAILLE_SAUVEGARDE octets sous « <ReglagesJeu.ID>-save-v<ReglagesJeu.VERSION_SAUVEGARDE> »,
// plus le record sous forme de nombre sous « <ReglagesJeu.ID>-best-v1 ».
// Quand écrire : seulement avec enregistrer(), qui n'écrit que si les octets ont changé. Jamais à chaque image, jamais
// dans une boucle : la mémoire de l'appareil s'use et n'aime pas qu'on y écrive trop souvent.
// « #volume » est écrit par le déroulement quand le menu de pause se ferme (enregistrerVolume).
//
// Plan du tampon (octet de poids faible d'abord), partie du noyau (TAILLE_NOYAU = 56 octets) :
//   0  1  version = ReglagesJeu.VERSION_SAUVEGARDE
//   1  1  somme de contrôle : somme des octets 2 à la fin, modulo 256
//   2  4  record
//   6  2  nombre de parties terminées (inscrirePoints)
//   8 45  les 5 meilleurs : 5 fois (3 octets d'initiales, 4 octets de points, 2 octets de détail du jeu)
//  53  3  dernières initiales tapées, lettres A à Z (0 = pas encore ; préremplit l'écran des initiales)
//  56 ..  données du jeu : ReglagesJeu.TAILLE_SAUVEGARDE - 56 octets, comptés depuis DEBUT_JEU (lireU8(0) = octet 56)
// Clé absente, mauvaise longueur, mauvaise version ou mauvaise somme : tout repart de zéro. Si les données du jeu
// changent de plan, il faut une nouvelle VERSION_SAUVEGARDE (nouvelle clé, l'ancienne sauvegarde est ignorée).

namespace Sauvegarde {
    export const TAILLE_NOYAU = 56
    export const DEBUT_JEU = 56
    const POS_RECORD = 2, POS_PARTIES = 6, POS_LISTE = 8, TAILLE_LIGNE = 9, POS_DERNIERES_INITIALES = 53
    export const CLE_VOLUME = "#volume"          // clé du système, partagée par tous les programmes de l'appareil

    export interface LigneClassement { initiales: string; points: number; detail: number }
    export interface Issue {
        nouveauRecord: boolean         // points > ancien record
        rang: number                   // place 0 à 4 dans le classement, ou -1
        points: number
        detail: number
    }

    export let record = 0
    export let parties = 0
    export let liste: LigneClassement[] = [] // triées par points, au plus Noyau.PLACES_CLASSEMENT
    export let dernieresInitiales = "" // "" = aucune

    // copie de travail : les données du jeu sont ici, enregistrer() y range celles du noyau
    let tampon: Buffer = null
    let octetsEnregistres: Buffer = null // les octets tels qu'ils sont enregistrés (null = rien d'enregistré)
    let recordEnregistre = -1          // valeur sous la clé du record, -1 = aucune
    let volumeEnregistre = -2          // valeur sous « #volume », -1 = aucune, -2 = pas encore lue

    export function cleSauvegarde(): string { return ReglagesJeu.ID + "-save-v" + ReglagesJeu.VERSION_SAUVEGARDE }
    export function cleRecord(): string { return ReglagesJeu.ID + "-best-v1" }
    function taille(): number { return Math.max(TAILLE_NOYAU, ReglagesJeu.TAILLE_SAUVEGARDE) }

    function somme(b: Buffer): number {
        let total = 0
        for (let i = 2; i < b.length; i++) total = (total + b[i]) & 0xff
        return total
    }

    function borner(v: number, max: number): number {
        if (!(v > 0)) return 0
        v = Math.floor(v)
        return v > max ? max : v
    }

    function remettreAZero(): void {
        record = 0; parties = 0; liste = []; dernieresInitiales = ""
        tampon = control.createBuffer(taille())
    }

    // Lit le tampon et le record. Rend true si une sauvegarde valide a été trouvée.
    export function charger(): boolean {
        remettreAZero()
        octetsEnregistres = null
        const b = settings.readBuffer(cleSauvegarde())
        const valeurRecord = settings.readNumber(cleRecord())
        recordEnregistre = (valeurRecord === undefined || valeurRecord === null) ? -1 : Math.floor(valeurRecord)
        let valide = false
        if (b && b.length == taille() && b[0] == (ReglagesJeu.VERSION_SAUVEGARDE & 0xff) && b[1] == somme(b)) {
            valide = true
            tampon.write(0, b)
            octetsEnregistres = b
            record = b.getNumber(NumberFormat.Int32LE, POS_RECORD)
            parties = b.getNumber(NumberFormat.UInt16LE, POS_PARTIES)
            for (let i = 0; i < Noyau.PLACES_CLASSEMENT; i++) {
                const o = POS_LISTE + i * TAILLE_LIGNE
                const points = b.getNumber(NumberFormat.Int32LE, o + 3)
                if (points <= 0) break
                let initiales = ""
                for (let k = 0; k < 3; k++) {
                    let c = b[o + k]
                    if (c < 65 || c > 90) c = 65
                    initiales += String.fromCharCode(c)
                }
                liste.push({ initiales: initiales, points: points, detail: b.getNumber(NumberFormat.UInt16LE, o + 7) })
            }
            let texteInitiales = ""
            for (let k = 0; k < 3; k++) {
                const c = b[POS_DERNIERES_INITIALES + k]
                if (c >= 65 && c <= 90) texteInitiales += String.fromCharCode(c)
            }
            dernieresInitiales = texteInitiales.length == 3 ? texteInitiales : ""
        }
        if (recordEnregistre > record) record = recordEnregistre
        return valide
    }

    // Range les valeurs du noyau dans le tampon de travail et l'écrit, mais seulement si les octets ont changé.
    // Rend true si quelque chose a été écrit.
    export function enregistrer(): boolean {
        if (!tampon) remettreAZero()
        tampon[0] = ReglagesJeu.VERSION_SAUVEGARDE & 0xff
        tampon.setNumber(NumberFormat.Int32LE, POS_RECORD, borner(record, 0x7fffffff))
        tampon.setNumber(NumberFormat.UInt16LE, POS_PARTIES, borner(parties, 65535))
        for (let i = 0; i < Noyau.PLACES_CLASSEMENT; i++) {
            const o = POS_LISTE + i * TAILLE_LIGNE
            if (i < liste.length) {
                const e = liste[i]
                for (let k = 0; k < 3; k++) tampon[o + k] = k < e.initiales.length ? e.initiales.charCodeAt(k) : 65
                tampon.setNumber(NumberFormat.Int32LE, o + 3, borner(e.points, 0x7fffffff))
                tampon.setNumber(NumberFormat.UInt16LE, o + 7, borner(e.detail, 65535))
            } else {
                for (let k = 0; k < TAILLE_LIGNE; k++) tampon[o + k] = 0
            }
        }
        for (let k = 0; k < 3; k++)
            tampon[POS_DERNIERES_INITIALES + k] = dernieresInitiales.length == 3 ? dernieresInitiales.charCodeAt(k) : 0
        tampon[1] = somme(tampon)
        let ecrit = false
        if (!sontPareils(tampon, octetsEnregistres)) {
            settings.writeBuffer(cleSauvegarde(), tampon)
            octetsEnregistres = tampon.slice(0, tampon.length)
            ecrit = true
        }
        if (record > 0 && record != recordEnregistre) {
            settings.writeNumber(cleRecord(), record)      // seulement si c'est mieux
            recordEnregistre = record
            ecrit = true
        }
        return ecrit
    }

    function sontPareils(a: Buffer, b: Buffer): boolean {
        if (!a || !b || a.length != b.length) return false
        for (let i = 0; i < a.length; i++) if (a[i] != b[i]) return false
        return true
    }

    // Compte une partie terminée, met à jour le record et les 5 meilleurs, puis enregistre une seule fois.
    // Remplis tes propres données du jeu AVANT cet appel : elles partent alors dans la même écriture.
    // Des points classés sont d'abord inscrits avec les dernières initiales (ou « AAA ») ; noterInitiales les remplace.
    // Les parties du tutoriel ne passent jamais par ici.
    export function inscrirePoints(points: number, detail: number): Issue {
        points = Math.max(0, Math.floor(points))
        detail = borner(detail, 65535)
        const o: Issue = { nouveauRecord: false, rang: -1, points: points, detail: detail }
        parties = borner(parties + 1, 65535)
        if (points > record) { record = points; o.nouveauRecord = true }
        if (points >= ReglagesJeu.CLASSEMENT_MIN_POINTS && points > 0) {
            let rang = 0
            while (rang < liste.length && liste[rang].points >= points) rang++
            if (rang < Noyau.PLACES_CLASSEMENT) {
                liste.insertAt(rang, {
                    initiales: dernieresInitiales.length == 3 ? dernieresInitiales : "AAA",
                    points: points, detail: detail
                })
                while (liste.length > Noyau.PLACES_CLASSEMENT) liste.pop()
                o.rang = rang
            }
        }
        enregistrer()
        return o
    }

    // Remplace les initiales d'une ligne provisoire du classement, les retient et enregistre.
    export function noterInitiales(rang: number, initiales: string): void {
        if (rang < 0 || rang >= liste.length) return
        liste[rang].initiales = initiales
        dernieresInitiales = initiales
        enregistrer()
    }

    // ---- données du jeu (position comptée depuis DEBUT_JEU ; lire hors limites donne 0, écrire hors limites ne
    // fait rien) ----
    function estBon(position: number, n: number): boolean {
        return !!tampon && position >= 0 && DEBUT_JEU + position + n <= tampon.length
    }
    export function lireU8(position: number): number {
        return estBon(position, 1) ? tampon[DEBUT_JEU + position] : 0
    }
    export function mettreU8(position: number, v: number): void {
        if (estBon(position, 1)) tampon[DEBUT_JEU + position] = borner(v, 255)
    }
    export function lireU16(position: number): number {
        return estBon(position, 2) ? tampon.getNumber(NumberFormat.UInt16LE, DEBUT_JEU + position) : 0
    }
    export function mettreU16(position: number, v: number): void {
        if (estBon(position, 2)) tampon.setNumber(NumberFormat.UInt16LE, DEBUT_JEU + position, borner(v, 65535))
    }
    export function lireI32(position: number): number {
        return estBon(position, 4) ? tampon.getNumber(NumberFormat.Int32LE, DEBUT_JEU + position) : 0
    }
    export function mettreI32(position: number, v: number): void {
        if (estBon(position, 4)) tampon.setNumber(NumberFormat.Int32LE, DEBUT_JEU + position, Math.floor(v) | 0)
    }
    export function octetsJeu(): number { return tampon ? tampon.length - DEBUT_JEU : 0 }

    // ---- volume (« #volume », de 0 à 255, partagé par tous les programmes) ----
    // Rend la valeur enregistrée, ou -1 s'il n'y en a pas.
    export function lireVolume(): number {
        const v = settings.readNumber(CLE_VOLUME)
        volumeEnregistre = (v === undefined || v === null) ? -1 : Math.floor(v)
        return volumeEnregistre
    }

    // Écrit « #volume » seulement si la valeur est différente de celle enregistrée.
    export function enregistrerVolume(v: number): void {
        if (volumeEnregistre == -2) lireVolume()
        if (v == volumeEnregistre) return
        settings.writeNumber(CLE_VOLUME, v)
        volumeEnregistre = v
    }
}
