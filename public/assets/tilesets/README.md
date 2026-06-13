# Tilesets

Le projet utilise actuellement :

```txt
thistle-town-32.png
```

Il s'agit d'une version recadrée du fichier fourni :

```txt
source-thistle-town-original.png
```

Le fichier original mesure `199 x 2048 px`. La version Phaser mesure `192 x 2048 px`, soit :

```txt
6 colonnes x 64 lignes
384 frames de 32 x 32 px
```

Utilise `thistle-town-gid-preview.png` pour retrouver les GID à placer dans les chunks JSON.

Rappel :

```txt
GID = frameIndex + 1
0 = vide
```
