import fs from "node:fs";
import path from "node:path";

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION 1 — CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════════

const CHUNK_SIZE          = 16;
const WORLD_CHUNKS_WIDTH  = 200;
const WORLD_CHUNKS_HEIGHT = 200;
const OUTPUT_DIR          = path.resolve("public/maps/overworld/chunks");
const GENERATE_ALL        = process.argv.includes("--all");

/** Point de spawn du joueur en coordonnées tuile. */
const SPAWN = { x: 1608, y: 1608 };

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION 2 — DICTIONNAIRE DE TUILES
//
// Chaque tileset a un "firstGid" (premier identifiant global).
// GID d'une tuile = firstGid + frameIndex  (visible sur les images de preview)
//
// Tilesets chargés :
//   tree-transparent-32.png      → firstGid   1,  160 tuiles (frames 0–159)
//   dirt-32.png                  → firstGid 161,   56 tuiles (frames 0–55)
//   mountain-transparent-32.png  → firstGid 217,   80 tuiles (frames 0–79)
// ═══════════════════════════════════════════════════════════════════════════════

const gid = {
  tree:     (frame) => 1   + frame,
  dirt:     (frame) => 161 + frame,
  mountain: (frame) => 217 + frame,
};

/** T : toutes les tuiles nommées, organisées par catégorie. */
const T = {
  // Tuiles de sol (couche "ground")
  ground: {
    grass:         gid.dirt(5),
    grassA:        gid.dirt(4),
    grassB:        gid.dirt(6),
    grassC:        gid.dirt(7),
    grassFlowersA: gid.dirt(12),
    grassFlowersB: gid.dirt(13),
    grassDenseA:   gid.dirt(20),
    grassDenseB:   gid.dirt(21),
    grassDenseC:   gid.dirt(22),
    grassPlainA:   gid.dirt(30),
    grassPlainB:   gid.dirt(31),
    grassPlainC:   gid.dirt(40),
    grassPlainD:   gid.dirt(41),
    grassPlainE:   gid.dirt(42),
    grassPlainF:   gid.dirt(43),
  },

  // Herbes hautes (couche "details")
  tallGrass: {
    A: gid.mountain(54),
    B: gid.mountain(55),
    C: gid.mountain(62),
    D: gid.mountain(63),
  },

  // Fleurs et champignons (couche "details")
  decoration: {
    mushroomA: gid.tree(112),
    mushroomB: gid.tree(113),
    mushroomC: gid.tree(114),
    flowerA:   gid.mountain(51),
    flowerB:   gid.mountain(52),
    flowerD:   gid.mountain(56),
    flowerF:   gid.mountain(60),
  },

  // Patches de terre (couche "details")
  dirtPatch: {
    tallA: gid.tree(136),
    tallB: gid.tree(137),
    tallD: gid.tree(139),
    tallE: gid.tree(140),
  },
};

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION 3 — OBJETS MULTI-TUILES
//
// Un objet est défini par :
//   matrix         : tableau 2D de GIDs [ [ligne0col0, ligne0col1...], [ligne1col0...] ]
//   splitY         : les lignes < splitY  → couche "abovePlayer" (au-dessus du joueur)
//                    les lignes >= splitY → couche "objects"    (derrière le joueur)
//   collisionFromY : les lignes >= collisionFromY sont bloquantes (collision = 1)
//   layer          : (optionnel) force une couche fixe au lieu de objects/abovePlayer
// ═══════════════════════════════════════════════════════════════════════════════

const OBJECTS = {

  // Grand arbre rouge (3 colonnes × 5 lignes)
  redTree: {
    matrix: [
      [gid.tree(56), gid.tree(57), gid.tree(58)],  // cime  → abovePlayer
      [gid.tree(64), gid.tree(65), gid.tree(66)],  // cime  → abovePlayer
      [gid.tree(72), gid.tree(73), gid.tree(74)],  // cime  → abovePlayer
      [gid.tree(80), gid.tree(81), gid.tree(82)],  // tronc → objects + collision
      [gid.tree(88), gid.tree(89), gid.tree(90)],  // base  → objects + collision
    ],
    splitY:         3,
    collisionFromY: 3,
  },

  // Sapin violet (3 × 3)
  purplePine: {
    matrix: [
      [gid.tree(0),  gid.tree(1),  gid.tree(2)],  // cime   → abovePlayer
      [gid.tree(8),  gid.tree(9),  gid.tree(10)], // milieu → abovePlayer
      [gid.tree(16), gid.tree(17), gid.tree(18)], // base   → objects + collision
    ],
    splitY:         2,
    collisionFromY: 2,
  },

  // Petit arbre rose (3 × 2)
  pinkTree: {
    matrix: [
      [gid.tree(96),  gid.tree(97),  gid.tree(98)],   // cime → abovePlayer
      [gid.tree(104), gid.tree(105), gid.tree(106)],  // base → objects + collision
    ],
    splitY:         1,
    collisionFromY: 1,
  },

  // Montagne violette (3 × 2)
  purpleMountain: {
    matrix: [
      [gid.mountain(0), gid.mountain(1), gid.mountain(2)],   // sommet → abovePlayer
      [gid.mountain(8), gid.mountain(9), gid.mountain(10)],  // base   → objects + collision
    ],
    splitY:         1,
    collisionFromY: 0,  // toute la montagne est bloquante
  },

  // Montagne rose (3 × 2)
  pinkMountain: {
    matrix: [
      [gid.mountain(24), gid.mountain(25), gid.mountain(26)], // sommet → abovePlayer
      [gid.mountain(32), gid.mountain(33), gid.mountain(34)], // base   → objects + collision
    ],
    splitY:         1,
    collisionFromY: 0,
  },

  // Buisson bleu (1 × 2)
  blueBush: {
    matrix: [
      [gid.tree(62)],  // haut
      [gid.tree(70)],  // bas (collision)
    ],
    splitY:         2,  // tout dans "objects"
    collisionFromY: 1,
  },

  // Souche (1 × 1, bloquante)
  stump: {
    matrix: [[gid.tree(67)]],
    splitY:         1,
    collisionFromY: 0,
  },

  // Patch de terre (2 × 2, couche "details", pas de collision)
  dirtPatch: {
    matrix: [
      [T.dirtPatch.tallA, T.dirtPatch.tallB],
      [T.dirtPatch.tallD, T.dirtPatch.tallE],
    ],
    splitY:         2,
    collisionFromY: Infinity,  // jamais bloquant
    layer:          "details", // force la couche "details"
  },

};

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION 4 — DESIGN DU MONDE  ← modifiez ici pour construire votre carte
//
//  map.setGroundGenerator(fn)
//      fn(worldX, worldY) → GID   — sol procédural (appelé pour chaque tuile)
//
//  map.setDetailsGenerator(fn)
//      fn(worldX, worldY) → GID   — décors procéduraux (champignons, fleurs…)
//
//  map.fillRect({ x, y, width, height }, layer, gidOuFn)
//      Peint un rectangle. layer = "ground"|"details"|"objects"|"abovePlayer"|"collision"
//      Les overrides écrasent toujours les générateurs.
//
//  map.placeObject(worldTileX, worldTileY, OBJECTS.xxx)
//      Place un objet multi-tuiles à la position monde donnée.
//
//  map.addEvent(worldTileX, worldTileY, { type, ...data })
//      Attache un event de gameplay à une tuile monde.
// ═══════════════════════════════════════════════════════════════════════════════

function designWorld(map) {
  const S = SPAWN; // raccourci

  // ── Sol de base (procédural) ─────────────────────────────────────────────────
  map.setGroundGenerator((x, y) => {
    if ((x + y) % 17 === 0)     return T.ground.grassFlowersA;
    if ((x * 3 + y) % 23 === 0) return T.ground.grassFlowersB;
    return randomPick(x, y, [
      T.ground.grass,
      T.ground.grassA,  T.ground.grassB,  T.ground.grassC,
      T.ground.grassPlainA, T.ground.grassPlainB,
      T.ground.grassPlainC, T.ground.grassPlainD,
    ]);
  });

  // ── Petites décorations aléatoires (champignons, fleurs) ────────────────────
  map.setDetailsGenerator((x, y) => {
    const onPath = Math.abs(y - S.y) <= 1 || Math.abs(x - S.x) <= 1;
    if (onPath) return 0;
    if (pseudoRandom(x, y) > 0.976) {
      return randomPick(x, y, [
        T.decoration.mushroomA, T.decoration.mushroomB, T.decoration.mushroomC,
        T.decoration.flowerA,   T.decoration.flowerB,
        T.decoration.flowerD,   T.decoration.flowerF,
      ]);
    }
    return 0;
  });

  // ── Chemin en croix autour du spawn ─────────────────────────────────────────
  const pathTiles = (x, y) =>
    randomPick(x, y, [T.ground.grassDenseA, T.ground.grassDenseB, T.ground.grassPlainE, T.ground.grassPlainF]);

  const worldW = WORLD_CHUNKS_WIDTH  * CHUNK_SIZE;
  const worldH = WORLD_CHUNKS_HEIGHT * CHUNK_SIZE;

  map.fillRect({ x: 0,       y: S.y - 1, width: worldW, height: 3 }, "ground", pathTiles);
  map.fillRect({ x: S.x - 1, y: 0,       width: 3, height: worldH }, "ground", pathTiles);

  // ── Zone de hautes herbes (combats sauvages) ─────────────────────────────────
  const tallGrassZone = { x: S.x - 20, y: S.y + 7, width: 13, height: 12 };

  map.fillRect(tallGrassZone, "details",
    (x, y) => randomPick(x, y, [T.tallGrass.A, T.tallGrass.B, T.tallGrass.C, T.tallGrass.D])
  );

  // Event "tall_grass" sur 1 tuile sur 4 dans la zone
  for (let ty = tallGrassZone.y; ty < tallGrassZone.y + tallGrassZone.height; ty++) {
    for (let tx = tallGrassZone.x; tx < tallGrassZone.x + tallGrassZone.width; tx++) {
      if ((tx + ty) % 4 === 0) {
        map.addEvent(tx, ty, { type: "tall_grass", encounterTableId: "route_001" });
      }
    }
  }

  // ── Arbres ───────────────────────────────────────────────────────────────────
  map.placeObject(S.x - 14, S.y - 10, OBJECTS.purplePine);
  map.placeObject(S.x - 10, S.y - 10, OBJECTS.purplePine);
  map.placeObject(S.x + 12, S.y - 10, OBJECTS.purplePine);

  map.placeObject(S.x - 17, S.y + 11, OBJECTS.redTree);
  map.placeObject(S.x + 11, S.y + 11, OBJECTS.redTree);

  map.placeObject(S.x - 12, S.y + 22, OBJECTS.pinkTree);

  // ── Buissons bleus ───────────────────────────────────────────────────────────
  map.placeObject(S.x + 8, S.y - 4, OBJECTS.blueBush);
  map.placeObject(S.x + 9, S.y - 4, OBJECTS.blueBush);

  // ── Montagnes ────────────────────────────────────────────────────────────────
  map.placeObject(S.x + 14, S.y + 2, OBJECTS.purpleMountain);
  map.placeObject(S.x + 20, S.y + 2, OBJECTS.pinkMountain);

  // ── Patches de terre ─────────────────────────────────────────────────────────
  map.placeObject(S.x - 4, S.y + 4, OBJECTS.dirtPatch);
  map.placeObject(S.x + 5, S.y + 7, OBJECTS.dirtPatch);

  // ── Souche ───────────────────────────────────────────────────────────────────
  map.placeObject(S.x - 6, S.y - 3, OBJECTS.stump);
}

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION 5 — UTILITAIRES
// ═══════════════════════════════════════════════════════════════════════════════

/** Choisit aléatoirement (mais déterministement) un élément du tableau. */
function randomPick(x, y, values) {
  const n = Math.floor(pseudoRandom(x, y) * values.length);
  return values[Math.max(0, Math.min(values.length - 1, n))];
}

/** Pseudo-aléatoire déterministe : même résultat à chaque run pour (x, y). */
function pseudoRandom(x, y) {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return n - Math.floor(n);
}

/**
 * Convertit un tableau plat de 256 GIDs en grille 2D 16×16.
 * Chaque ligne du JSON = une ligne de tuiles dans le chunk → édition manuelle facile.
 */
function toGrid(flat) {
  const grid = [];
  for (let row = 0; row < CHUNK_SIZE; row++) {
    grid.push(Array.from(flat.subarray(row * CHUNK_SIZE, (row + 1) * CHUNK_SIZE)));
  }
  return grid;
}

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION 6 — MOTEUR WORLDPAINTER
//
// Vous n'avez pas besoin de modifier cette section pour concevoir des niveaux.
//
// Fonctionnement :
//   1. Les générateurs (ground, details) remplissent chaque tuile de façon procédurale.
//   2. Les overrides (fillRect, placeObject) sont stockés par chunk.
//   3. À la génération, pour chaque chunk : générateurs d'abord, overrides ensuite
//      (les overrides ont toujours la priorité).
// ═══════════════════════════════════════════════════════════════════════════════

const LAYER_NAMES = ["ground", "details", "objects", "abovePlayer", "collision"];

class WorldPainter {
  constructor() {
    this._groundGen  = null;
    this._detailsGen = null;
    // Map<"cx_cy", { [layerName]: { [tileIndex]: gid } }>
    this._overrides = new Map();
    // Map<"worldX_worldY", ChunkEvent[]>
    this._events = new Map();
  }

  // ── API publique ─────────────────────────────────────────────────────────────

  setGroundGenerator(fn)  { this._groundGen  = fn; }
  setDetailsGenerator(fn) { this._detailsGen = fn; }

  fillRect({ x, y, width, height }, layer, gidOrFn) {
    for (let ty = y; ty < y + height; ty++) {
      for (let tx = x; tx < x + width; tx++) {
        const value = typeof gidOrFn === "function" ? gidOrFn(tx, ty) : gidOrFn;
        this._setWorldTile(tx, ty, layer, value);
      }
    }
  }

  placeObject(worldTileX, worldTileY, objectDef) {
    const { matrix, splitY, collisionFromY, layer: fixedLayer } = objectDef;

    for (let row = 0; row < matrix.length; row++) {
      for (let col = 0; col < matrix[row].length; col++) {
        const tileGid = matrix[row][col];
        if (!tileGid) continue;

        const wx = worldTileX + col;
        const wy = worldTileY + row;

        if (fixedLayer) {
          this._setWorldTile(wx, wy, fixedLayer, tileGid);
        } else {
          const targetLayer = row < splitY ? "abovePlayer" : "objects";
          this._setWorldTile(wx, wy, targetLayer, tileGid);
        }

        if (collisionFromY !== undefined && row >= collisionFromY) {
          this._setWorldTile(wx, wy, "collision", 1);
        }
      }
    }
  }

  addEvent(worldTileX, worldTileY, event) {
    const key = `${worldTileX}_${worldTileY}`;
    if (!this._events.has(key)) this._events.set(key, []);
    this._events.get(key).push(event);
  }

  generateChunks(outputDir, { startCx, endCx, startCy, endCy }) {
    fs.rmSync(outputDir, { recursive: true, force: true });
    fs.mkdirSync(outputDir, { recursive: true });

    let count = 0;

    for (let cy = startCy; cy <= endCy; cy++) {
      for (let cx = startCx; cx <= endCx; cx++) {
        const chunk = this._buildChunk(cx, cy);
        fs.writeFileSync(
          path.join(outputDir, `${cx}_${cy}.json`),
          JSON.stringify(chunk)
        );
        count++;
      }
    }

    console.log(`✓ ${count} chunk(s) générés dans ${outputDir}`);
  }

  // ── Logique interne ──────────────────────────────────────────────────────────

  _buildChunk(cx, cy) {
    const tileCount = CHUNK_SIZE * CHUNK_SIZE;

    const layers = {
      ground:      new Int32Array(tileCount),
      details:     new Int32Array(tileCount),
      objects:     new Int32Array(tileCount),
      abovePlayer: new Int32Array(tileCount),
      collision:   new Int32Array(tileCount),
    };

    // 1. Appliquer les générateurs procéduraux
    for (let i = 0; i < tileCount; i++) {
      const localX = i % CHUNK_SIZE;
      const localY = Math.floor(i / CHUNK_SIZE);
      const wx     = cx * CHUNK_SIZE + localX;
      const wy     = cy * CHUNK_SIZE + localY;

      if (this._groundGen)  layers.ground[i]  = this._groundGen(wx, wy)  || 0;
      if (this._detailsGen) layers.details[i] = this._detailsGen(wx, wy) || 0;
    }

    // 2. Appliquer les overrides (priorité absolue sur les générateurs)
    const overrides = this._overrides.get(`${cx}_${cy}`);

    if (overrides) {
      for (const layerName of LAYER_NAMES) {
        const layerOverrides = overrides[layerName];
        if (!layerOverrides) continue;
        for (const [index, value] of Object.entries(layerOverrides)) {
          layers[layerName][index] = value;
        }
      }
    }

    // 3. Collecter les events pour ce chunk
    const events = [];

    for (let localY = 0; localY < CHUNK_SIZE; localY++) {
      for (let localX = 0; localX < CHUNK_SIZE; localX++) {
        const wx = cx * CHUNK_SIZE + localX;
        const wy = cy * CHUNK_SIZE + localY;
        const evList = this._events.get(`${wx}_${wy}`);
        if (evList) {
          for (const ev of evList) {
            events.push({ x: localX, y: localY, ...ev });
          }
        }
      }
    }

    return {
      cx,
      cy,
      layers: {
        ground:      { data: toGrid(layers.ground) },
        details:     { data: toGrid(layers.details) },
        objects:     { data: toGrid(layers.objects) },
        abovePlayer: { data: toGrid(layers.abovePlayer) },
        collision:   { data: toGrid(layers.collision) },
      },
      events,
    };
  }

  _getOrCreateOverrides(cx, cy) {
    const key = `${cx}_${cy}`;
    if (!this._overrides.has(key)) {
      this._overrides.set(key, {
        ground: {}, details: {}, objects: {}, abovePlayer: {}, collision: {},
      });
    }
    return this._overrides.get(key);
  }

  _setWorldTile(worldTileX, worldTileY, layer, value) {
    const cx = Math.floor(worldTileX / CHUNK_SIZE);
    const cy = Math.floor(worldTileY / CHUNK_SIZE);

    if (cx < 0 || cy < 0 || cx >= WORLD_CHUNKS_WIDTH || cy >= WORLD_CHUNKS_HEIGHT) return;

    const localX = worldTileX - cx * CHUNK_SIZE;
    const localY = worldTileY - cy * CHUNK_SIZE;
    const index  = localY * CHUNK_SIZE + localX;

    this._getOrCreateOverrides(cx, cy)[layer][index] = value;
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION 7 — POINT D'ENTRÉE
// ═══════════════════════════════════════════════════════════════════════════════

const spawnCx = Math.floor(SPAWN.x / CHUNK_SIZE);
const spawnCy = Math.floor(SPAWN.y / CHUNK_SIZE);

const range = GENERATE_ALL
  ? { startCx: 0,           endCx: WORLD_CHUNKS_WIDTH  - 1, startCy: 0,           endCy: WORLD_CHUNKS_HEIGHT - 1 }
  : { startCx: spawnCx - 2, endCx: spawnCx + 2,             startCy: spawnCy - 2, endCy: spawnCy + 2 };

const map = new WorldPainter();
designWorld(map);
map.generateChunks(OUTPUT_DIR, range);

console.log(
  GENERATE_ALL
    ? "Mode : COMPLET (--all)"
    : `Mode : autour du spawn — chunks ${range.startCx}–${range.endCx} × ${range.startCy}–${range.endCy}`
);
