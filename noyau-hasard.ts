// Modèle commun : générateur de nombres au hasard avec une graine (méthode « xorshift32 »).
// Le même départ (la même graine) donne toujours la même suite de nombres. C'est pratique : les niveaux, les défis et
// le tutoriel se rejouent à l'identique. Pour une partie normale, nouvelleGraine() donne un départ neuf.
// Exemple : const h = new Hasard.Generateur(graine) ; h.suivant(), h.entre(min, max), h.chance(pourMille).

namespace Hasard {
    export class Generateur {
        private s: number
        constructor(graine: number) { this.s = (graine | 0) == 0 ? 0x9e3779b9 : (graine | 0) }
        suivant(): number {         // de 0 à 2^31 - 1
            let x = this.s
            x ^= x << 13; x ^= x >>> 17; x ^= x << 5
            this.s = x | 0
            return this.s & 0x7fffffff
        }
        entre(min: number, max: number): number { return min + this.suivant() % (max - min + 1) }
        chance(pourMille: number): boolean { return this.suivant() % 1000 < pourMille }
    }
    export function nouvelleGraine(): number { return randint(1, 0x7ffffffe) } // le hasard de la machine elle-même
}
