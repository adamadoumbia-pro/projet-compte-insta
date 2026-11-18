# 02 — Créer ton avatar (gratuit)

Outil conseillé : **le générateur d'images de ChatGPT** (version gratuite, quelques images par jour).
Alternatives gratuites : Canva « Magic Media », Microsoft Designer / Bing Image Creator.

L'idée : générer **une image de référence**, puis toujours repartir d'elle pour garder le même personnage.

## Étape 1 — Ton personnage de base

Remplace les éléments entre [crochets] pour qu'il te ressemble (sans te montrer). Joins une photo de toi si tu veux qu'il te ressemble davantage.

```
Crée un personnage mascotte en style 3D cartoon (proportions chibi, grosse tête, petit corps),
rendu propre et brillant, type figurine.
Jeune homme [noir / métis / ...], [coupe de cheveux : ex. dégradé court avec petites twists],
[barbe légère ou non], expression confiante et sympa, petit sourire en coin.
Tenue : sweat à capuche bleu nuit avec un petit logo robot orange néon sur la poitrine,
casquette noire portée à l'envers, baskets blanches.
Accessoire signature : écouteurs sans fil autour du cou.
Pose : debout, de face, bras le long du corps.
Fond blanc uni, personnage entier, aucun texte.
```

Ce qui le différencie de l'avatar de Johan : **casquette + sweat à capuche + écouteurs + logo robot orange**. Garde au moins ces 3 détails à chaque génération.

## Étape 2 — La planche de poses

Dans la **même conversation** (pour garder le personnage), demande :

```
Garde exactement le même personnage, même tenue, même visage.
Génère-le dans cette pose : [POSE], fond blanc uni, personnage entier, aucun texte.
```

Poses à générer (une par message) :
1. Il pointe vers le haut à gauche avec l'index (pour montrer le titre)
2. Il tient un ordinateur portable ouvert et sourit
3. Il tient un téléphone et a l'air choqué / impressionné
4. Bras croisés, sûr de lui
5. Il tient une manette de jeu, excité (pour les vidéos gaming)
6. Il fait un clin d'œil et un pouce levé (pour la fin des vidéos)

## Étape 3 — La version « néon / jaquette » pour les vidéos gaming

```
Garde exactement le même personnage.
Version illustration peinte style jaquette de jeu vidéo d'action des années 2020,
ambiance Floride néon au coucher de soleil, palmiers, lumière rose et orange,
il porte des lunettes de soleil, pose décontractée appuyé sur une voiture de sport.
Aucun texte, aucun logo.
```

⚠️ N'écris pas « style GTA » ni « Rockstar » dans le prompt : beaucoup de générateurs refusent les noms de marques, et ça évite tout souci de droits. Décris l'ambiance à la place.

## Étape 4 — Détourer et ranger

1. Détourage gratuit : remove.bg (gratuit en basse définition) ou l'outil « supprimer l'arrière-plan » de Canva (selon ton offre) ou de l'app Photos de l'iPhone (appui long sur le sujet → Copier).
2. Enregistre en **PNG transparent** dans `template/avatar/` :
   - `pointe.png`, `ordi.png`, `choque.png`, `bras-croises.png`, `manette.png`, `pouce.png`, `neon.png`
3. Préviens-moi : je régénère toutes les couvertures avec ton vrai avatar en une commande.
