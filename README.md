# Pokémon-like Chunk Starter — Thistle Town tileset

Starter fonctionnel pour un jeu Pokémon-like avec :

- Phaser 3
- TypeScript
- Vite
- tiles en 32 x 32 px
- chunks de 16 x 16 cases
- monde de 200 x 200 chunks
- chargement dynamique d'un carré de 5 x 5 chunks autour du joueur
- chunks définis en JSON
- collisions simples par layer `collision`
- sprite sheet du joueur intégrée
- tileset `Thistle Town` fourni intégré

## Lancer le projet

```bash
npm install
npm run dev
```

Puis ouvrir l'URL affichée par Vite, généralement :

```txt
http://localhost:5173
```

## Commandes en jeu

```txt
Flèches directionnelles
ZQSD
WASD
```

Le joueur se déplace case par case, façon Pokémon.

## Dimensions utilisées

```txt
1 case = 32 x 32 px
1 chunk = 16 x 16 cases
1 chunk = 512 x 512 px
map = 200 x 200 chunks
map = 3200 x 3200 cases
map = 102 400 x 102 400 px
```

## Assets importants

```txt
public/assets/tilesets/thistle-town-32.png
public/assets/tilesets/source-thistle-town-original.png
public/assets/tilesets/thistle-town-gid-preview.png
public/assets/player/sun-boy-walk-32x48.png
```

Le fichier original du tileset fait `199 x 2048 px`. Pour Phaser, il est recadré en :

```txt
192 x 2048 px
6 colonnes x 64 lignes
384 frames de 32 x 32 px
```

Dans les chunks :

```txt
GID = frameIndex + 1
0 = aucune tile
```

Par exemple :

```txt
GID 1   = frame 0  = herbe
GID 2   = frame 1  = variation herbe
GID 8   = frame 7  = chemin sable
GID 23  = frame 22 = fleurs
GID 29  = frame 28 = rocher
GID 31-33 / 37-39 = arbre 3x2
GID 89-90 / 95-96 = eau
```

Le preview numéroté `thistle-town-gid-preview.png` affiche directement les GID à utiliser dans tes JSON.

## Organisation importante

```txt
public/
  assets/
    tilesets/
      thistle-town-32.png
      thistle-town-gid-preview.png
    player/
      sun-boy-walk-32x48.png
  maps/
    overworld/
      world.json
      chunks/
        98_98.json
        98_99.json
        ...

src/
  game/
    map/
      ChunkManager.ts
      ChunkRepository.ts
      chunkUtils.ts
      constants.ts
      types.ts
    player/
      PlayerController.ts
    scenes/
      PreloadScene.ts
      OverworldScene.ts
```

## Générer les chunks

Le ZIP contient déjà 25 chunks autour du spawn.

Pour régénérer uniquement les 25 chunks de démo :

```bash
npm run generate:chunks
```

Pour générer toute la map 200 x 200, donc 40 000 fichiers JSON :

```bash
npm run generate:chunks:all
```

Attention : 40 000 fichiers, c'est volontairement lourd. Pour un vrai jeu, tu peux garder un système de chunks générés à la demande, ou regrouper les chunks par région.

## Fichiers centraux

```txt
src/game/map/ChunkManager.ts
src/game/player/PlayerController.ts
src/game/scenes/PreloadScene.ts
scripts/generate-overworld-chunks.mjs
```

`ChunkManager.ts` fait 3 choses :

1. calcule les chunks nécessaires autour du joueur ;
2. charge les chunks JSON manquants ;
3. détruit les chunks trop loin.

Le générateur `scripts/generate-overworld-chunks.mjs` montre comment mapper les frames du tileset vers des GID propres.

## Note sur le tileset Thistle Town

Cette version utilise uniquement des tiles 32x32 vérifiées du tileset Thistle Town.
Les éléments complexes comme l’eau, les bâtiments, les falaises et certains autotiles ne sont pas générés automatiquement pour éviter les découpages incohérents.

Dans les chunks JSON :

```txt
0 = vide
GID = frameIndex + 1
```

Les GID utilisés par le générateur stable sont principalement :

```txt
1, 2   = herbe
14     = chemin sable
23     = fleurs / herbe spéciale
25-26, 31-32, 37-38 = grand arbre composé
33-34, 39-40, 45-46 = petit arbre composé
28, 29 = souches / obstacles simples
```

Pour ajouter l’eau ou les bâtiments, il faudra les définir comme objets composés, pas comme une simple tile répétée.


## Debugger intégré

Le starter contient un debugger de map activable au clavier :

- `F1` : afficher / masquer tout le debug
- `F2` : afficher / masquer la grille des chunks
- `F3` : afficher / masquer la grille des tiles
- `F4` : afficher / masquer les numéros de chunks
- `F5` : afficher / masquer les collisions

Le panneau debug affiche aussi :

- FPS
- position du joueur en pixels
- position du joueur en tiles
- chunk courant
- tile locale dans le chunk
- nombre de chunks chargés


## Tilesets intégrés dans cette version

Cette version utilise les 3 tilesets fournis :

```txt
public/assets/tilesets/tree-transparent-32.png
public/assets/tilesets/dirt-32.png
public/assets/tilesets/mountain-transparent-32.png
```

Les images d'origine sont conservées ici :

```txt
public/assets/tilesets/source-tree.png
public/assets/tilesets/source-dirt.png
public/assets/tilesets/source-mountain.png
```

Les previews avec les GID globaux sont disponibles ici :

```txt
public/assets/tilesets/tree-gid-preview.png
public/assets/tilesets/dirt-gid-preview.png
public/assets/tilesets/mountain-gid-preview.png
```

Mapping des GID :

```txt
tree      : firstGid = 1
dirt      : firstGid = 161
mountain  : firstGid = 217
```

Exemple :

```js
const tree = (frameIndex) => 1 + frameIndex;
const dirt = (frameIndex) => 161 + frameIndex;
const mountain = (frameIndex) => 217 + frameIndex;
```

Le fichier à modifier pour changer la génération de map est :

```txt
scripts/generate-overworld-chunks.mjs
```
