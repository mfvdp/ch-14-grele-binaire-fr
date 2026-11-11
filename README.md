# Grêle binaire

Bonjour ! Voici **Grêle binaire**, un jeu de **Calliope Hacker** pour le **Calliope mini 3 avec le GameKit**.

Des paquets de données tombent vers le noyau. Chaque paquet porte un nombre. En bas, quatre bits valent 8, 4, 2 et 1 :
allume les bons bits pour former le nombre du paquet le plus bas, puis envoie le rayon. Protège le noyau dans cinq
secteurs, chacun avec son pare-feu. À partir du secteur 4, tu peux aussi jouer en mode infini.

## Comment jouer

- **Croix :** gauche, haut, bas et droite basculent les bits 8, 4, 2 et 1
- **A :** envoyer le rayon sur le paquet le plus bas qui a ce nombre
- **B :** éteindre tous les bits (plus tard, avec 8 bits : passer à l'autre moitié)
- **Menu :** pause

## Change le jeu toi-même

Tout le code est dans ce fichier du jeu. Ouvre-le dans MakeCode Arcade (arcade.makecode.com, « Importer »).
Commence par le fichier `valeurs.ts` : il contient tous les nombres du jeu. Trois idées à essayer :

- `BONUS_BIT = 15` : les points en plus quand tu n'as basculé qu'un seul bit depuis ton dernier impact. Mets 50 : à
  l'étape 4 du tutoriel (« Un seul bit »), la bulle montre « +60 BIT » au lieu de « +25 BIT ».
- `BLOCAGE_MS = 500` : combien de millisecondes le port reste bloqué quand ton rayon ne trouve aucun paquet. Essaie
  2000 : tu vas vite réfléchir avant d'appuyer sur A.
- `SANS_PERTE_ANNEAU = false` est un interrupteur de test. Mets `true` : un paquet qui touche le noyau ne coûte plus
  d'anneau, et tu peux regarder tranquillement tous les secteurs.

Change un nombre, lance le simulateur et regarde ce qui se passe. Si quelque chose ne marche plus, remets
l'ancien nombre.

L'explication du code pour les enfants, les parents et les enseignants est sur calliope-hacker.de.
