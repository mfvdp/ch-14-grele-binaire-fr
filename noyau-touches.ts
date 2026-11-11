// Modèle commun : les touches. Chaque vrai appui sur une touche compte exactement une fois.
// Utilisation : Touches.preparer() une fois au démarrage, Touches.lire() une fois par image (donne un EtatTouches),
// Touches.oublier() efface les appuis pas encore distribués (le déroulement l'appelle à chaque changement d'état).
// Un jeu lit les touches SEULEMENT dans l'EtatTouches que le déroulement lui passe. N'appelle jamais
// controller.X.isPressed() ou onEvent() dans un jeu : sinon le comptage et la pause ne marchent plus.
//
// Pourquoi c'est compliqué : la machine voit d'abord qu'une touche est enfoncée (isPressed) et prévient notre fonction
// d'appui un peu plus tard (0 à quelques images). Un appui peut donc se voir comme un « front » (la touche vient
// d'être enfoncée), comme un « événement », ou les deux, à des images différentes.
// Pour chaque touche (bit 1 << i), on compte :
//   evenements = événements d'appui depuis la dernière image,
//   dette = appuis déjà comptés par leur front, dont l'événement doit encore arriver (on l'avalera),
//   attendu = appuis connus seulement par leur événement, pas encore distribués.
// Un front visible compte tout de suite. Au plus un appui par touche et par image ; les autres attendent les images
// suivantes. Ainsi rien n'est compté deux fois, et quand tous les événements sont arrivés, chaque appui a compté une
// fois. Un appui plus court qu'une image (sans front visible) compte à l'image où son événement arrive.
// On suppose qu'aucun événement ne se perd. Mesuré : 60 appuis rapides = 60 pas, même sous forte charge.
// Rebond des contacts : si un bouton rebondit, la machine voit deux vrais appuis et nous en comptons deux. Il n'y a pas
// de filtre ici ; à vérifier sur l'appareil (menus et initiales avec des appuis rapides).
// relache est un simple front (jamais double) ; un appui sans front visible n'a pas non plus de relâchement visible.
//
// Fenêtre calme : un front peut être « payé » par l'événement d'un appui PRÉCÉDENT de la même touche, trop court pour
// avoir eu un front. L'événement du front arrive alors 0 à 2 images plus tard, comme un nouvel appui. Si cet appui
// avait changé d'état (par exemple ouvert un menu), l'événement en retard serait un appui fantôme dans le nouvel écran.
// C'est pourquoi oublier() ouvre une fenêtre de IMAGES_CALMES images par touche : un événement restant peut encore
// payer un front visible de la même image, tout autre événement restant est jeté. Les fronts visibles comptent
// toujours. Le prix : un appui sans front visible dont l'événement arrive dans la fenêtre est perdu. Hors de la
// fenêtre, rien ne change.
// - Si un événement restant paie le front visible dans la fenêtre, l'événement du front doit encore venir :
//   la fenêtre de cette touche est rechargée (IMAGES_CALMES - 1) et le jette. Sans cela, le nouvel appui
//   compterait deux fois.
// - Limite de retard : après une image, au plus ATTENDU_MAX (2) appuis attendent par touche, les plus vieux
//   sont oubliés ; dette reste au plus DETTE_MAX (3). Sans surcharge, rien ne change ; si on martèle une
//   touche, elle s'arrête au plus deux images après son dernier événement au lieu de continuer pendant des
//   secondes.
// - Touche tenue pendant un changement d'état : une touche enfoncée au moment de oublier() n'est plus annoncée
//   comme tenue (ni relâchée) avant d'avoir été lâchée une fois (bit dans bloque). Après « Reprendre » avec A,
//   il faut donc appuyer de nouveau sur A pour accélérer à fond.

namespace Touches {
    export const GAUCHE = 1, DROITE = 2, HAUT = 4, BAS = 8, A = 16, B = 32, MENU = 64
    export const NOMBRE = 7
    export interface EtatTouches { tenu: number; appuye: number; relache: number }

    const evenements = [0, 0, 0, 0, 0, 0, 0], dette = [0, 0, 0, 0, 0, 0, 0], attendu = [0, 0, 0, 0, 0, 0, 0]
    const calme = [0, 0, 0, 0, 0, 0, 0]                      // images qui restent dans la fenêtre calme après oublier()
    const IMAGES_CALMES = 3                                  // un événement arrive au plus 2 images après son front
    const ATTENDU_MAX = 2, DETTE_MAX = 3                     // limites de retard par touche (surcharge, voir en haut)
    let dernierTenu = 0
    // touches tenues au dernier oublier(), cachées jusqu'au lâcher
    let bloque = 0
    let pret = false
    // un seul objet, rempli de nouveau à chaque image
    const etatCourant: EtatTouches = { tenu: 0, appuye: 0, relache: 0 }

    // Bits des touches enfoncées en ce moment (GAUCHE 1, DROITE 2, HAUT 4, BAS 8, A 16, B 32, MENU 64).
    export function interroger(): number {
        let b = 0
        if (controller.left.isPressed()) b |= GAUCHE
        if (controller.right.isPressed()) b |= DROITE
        if (controller.up.isPressed()) b |= HAUT
        if (controller.down.isPressed()) b |= BAS
        if (controller.A.isPressed()) b |= A
        if (controller.B.isPressed()) b |= B
        if (controller.menu.isPressed()) b |= MENU
        return b
    }

    // Enregistre les sept fonctions d'appui (cela remplace aussi le menu système de la machine sur la touche Menu)
    // et note les touches déjà enfoncées à l'allumage : une touche tenue à l'allumage n'est pas un appui. Sur le
    // GameKit, une telle touche arrive comme un événement au premier instant ; cela donne au plus un appui.
    export function preparer(): void {
        if (pret) return
        pret = true
        controller.left.onEvent(ControllerButtonEvent.Pressed, () => { evenements[0]++ })
        controller.right.onEvent(ControllerButtonEvent.Pressed, () => { evenements[1]++ })
        controller.up.onEvent(ControllerButtonEvent.Pressed, () => { evenements[2]++ })
        controller.down.onEvent(ControllerButtonEvent.Pressed, () => { evenements[3]++ })
        controller.A.onEvent(ControllerButtonEvent.Pressed, () => { evenements[4]++ })
        controller.B.onEvent(ControllerButtonEvent.Pressed, () => { evenements[5]++ })
        controller.menu.onEvent(ControllerButtonEvent.Pressed, () => { evenements[6]++ })
        dernierTenu = interroger() // après les fonctions d'appui
    }

    // Une fois par image (appelé par le déroulement). Rend l'objet commun EtatTouches (ne le garde pas, il change
    // à chaque image).
    export function lire(): EtatTouches {
        const tenu = interroger()
        const front = tenu & ~dernierTenu
        let appuye = 0
        for (let i = 0; i < NOMBRE; i++) {
            const e = evenements[i], frontIci = (front >> i) & 1
            let o = dette[i], d = attendu[i], q = calme[i]
            // événements en retard d'appuis déjà comptés par leur front
            const paye = Math.min(e, o)
            o -= paye; d += e - paye
            // fenêtre calme : un événement restant peut seulement payer
            if (q > 0) {
                q--                                            // le front visible de cette image, le reste est jeté
                d = Math.min(d, frontIci)
                if (d > 0) q = IMAGES_CALMES - 1               // l'événement du front lui-même doit encore venir
            }
            if (frontIci || d > 0) {
                appuye |= 1 << i
                // ce front (ou cet appui) est payé par un événement déjà là
                if (d > 0) d--
                else if (o < DETTE_MAX) o++                    // le front d'abord : son événement viendra plus tard
            }
            evenements[i] = 0; dette[i] = o; calme[i] = q
            // limite de retard : les plus vieux appuis en attente sont oubliés
            attendu[i] = Math.min(d, ATTENDU_MAX)
        }
        const relache = dernierTenu & ~tenu & ~bloque          // simple front, calculé AVANT d'écraser dernierTenu
        // lâchée une fois : de nouveau annoncée dès le prochain appui
        bloque &= tenu
        dernierTenu = tenu
        etatCourant.tenu = tenu & ~bloque; etatCourant.appuye = appuye; etatCourant.relache = relache
        if (Noyau.JOURNAL_TOUCHES && appuye) console.log("PR " + appuye + " ms=" + control.millis())
        return etatCourant
    }

    // Remise à zéro à chaque changement d'état : les appuis connus (attendu) mais pas encore distribués sont jetés.
    // Ainsi une touche martelée ne passe pas dans l'écran suivant. dette est gardée exprès : les événements en retard
    // des appuis déjà comptés doivent encore être avalés, sinon ils compteraient une deuxième fois. La fenêtre calme
    // (voir en haut) jette aussi les événements en retard d'avant le changement. Les touches tenues en ce moment
    // restent cachées dans tenu (et relache) jusqu'à ce qu'on les lâche une fois.
    export function oublier(): void {
        for (let i = 0; i < NOMBRE; i++) { attendu[i] = 0; calme[i] = IMAGES_CALMES }
        bloque = dernierTenu
    }

    // Petite aide pour le code du jeu : ce bit a-t-il été appuyé dans cette image ?
    export function estAppuye(i: EtatTouches, bit: number): boolean { return (i.appuye & bit) != 0 }
}
