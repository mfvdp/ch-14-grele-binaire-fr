// Modèle commun : les textes du jeu. Chaque version du jeu a une seule langue.
// Deux catalogues, un seul accès : le catalogue de base plus bas (textes des écrans du modèle) et le catalogue du jeu,
// donné une fois avec Textes.reglerCatalogueJeu(...) (Deroulement.lancer le fait à partir de jeu.catalogue).
// Textes.texte(cle) cherche d'abord dans le catalogue de base, puis dans celui du jeu. Une clé ne doit exister qu'une
// fois dans les deux. Si une clé manque, on obtient la clé elle-même : on voit tout de suite ce qui manque.
// Le commentaire « // max N » au bout d'une ligne donne la longueur permise en caractères ; un programme de test le lit
// et vérifie chaque texte (longueur, caractères, marques à remplir).
// Seulement les caractères de la police font8 : ASCII et Latin-1. Pas de guillemets typographiques, de tirets longs ni
// de « … ». La police font5 n'a pas d'accents : montre les textes en font8, ou en font5 seulement avec
// Ecran.ecrireMalin. Ce fichier ne dessine rien à l'écran.

namespace Textes {
    // Nom du studio sur la carte du studio (fixe, jamais traduit ; « présente » est la clé PRESENTS du catalogue).
    export const NOM_STUDIO_1 = "CALLIOPE"
    export const NOM_STUDIO_2 = "HACKER"

    let catalogueJeu: { [cle: string]: string } = null

    // Catalogue de base des écrans du modèle commun.
    const catalogueBase: { [cle: string]: string } = {
        "PRESENTS": "PRÉSENTE", // max 11
        "SKIP": "A/B : PASSER", // max 18
        "MENU_START": "Jouer", // max 11
        "MENU_TUTORIAL": "Tutoriel", // max 11
        "MENU_SCORES": "Classement", // max 11
        "MENU_INTRO": "Intro", // max 11
        "BEST": "RECORD", // max 7
        "TUT_Q": "Faire le tutoriel ?", // max 20
        "TUT_YES": "A : Oui, montre-moi", // max 20
        "TUT_NO": "B : Passer", // max 22
        "TUT_DONE": "Prêt !", // max 12
        "TUT_DONE_H": "A : Jouer   B : Menu", // max 24
        "TUT_RETRY": "Encore !", // max 12
        "TUT_EARLY": "Trop tôt !", // max 12
        "TUT_GOOD": "Super !", // max 12
        "TUT_ABORT": "Maintiens BAS : quitter", // max 24
        "TUT_ABORT_B": "Maintiens B : quitter", // max 24
        "NEW_BEST": "NOUVEAU RECORD !", // max 16
        "GO_TITLE": "FINI !", // max 10
        "GO_SCORE": "Score", // max 9
        "GO_BEST": "Record", // max 9
        "GO_RANK": "Rang", // max 9
        "GO_KEYS": "A : Encore   B : Menu", // max 24
        "INI_TITLE": "Tes initiales :", // max 16
        "INI_KEYS": "HAUT/BAS  A : OK", // max 20
        "SC_TITLE": "Classement", // max 12
        "SC_EMPTY": "Il faut {0} points.", // max 20
        "BACK": "B : Retour", // max 12
        "PA_TITLE": "Pause", // max 8
        "PA_RESUME": "Reprendre", // max 12
        "PA_RESTART": "Recommencer", // max 12
        "PA_TUT_QUIT": "Quitter tutoriel", // max 18
        "PA_VOLUME": "Volume", // max 12
        "PA_QUIT": "Menu principal", // max 14
        "PA_KEYS": "A : OK   B : Retour", // max 20
    }

    // Le catalogue du jeu. Appelé une fois, avant le premier texte (par Deroulement.lancer).
    export function reglerCatalogueJeu(c: { [cle: string]: string }): void {
        catalogueJeu = c
    }

    // Texte d'une clé du catalogue ; si la clé manque, on obtient la clé elle-même.
    export function texte(cle: string): string {
        let s = catalogueBase[cle]
        if (!s && catalogueJeu) s = catalogueJeu[cle]
        return s ? s : cle
    }

    // true si la clé existe dans l'un des deux catalogues.
    export function existe(cle: string): boolean {
        return !!catalogueBase[cle] || (!!catalogueJeu && !!catalogueJeu[cle])
    }

    // Remplace {0} et {1} dans le texte de la clé (par des nombres ou des textes).
    export function remplir(cle: string, a: number | string, b?: number | string): string {
        let s = texte(cle)
        s = remplacerUneFois(s, "{0}", "" + a)
        if (b !== undefined) s = remplacerUneFois(s, "{1}", "" + b)
        return s
    }

    function remplacerUneFois(s: string, repere: string, valeur: string): string {
        const i = s.indexOf(repere)
        if (i < 0) return s
        return s.substr(0, i) + valeur + s.substr(i + repere.length)
    }
}
