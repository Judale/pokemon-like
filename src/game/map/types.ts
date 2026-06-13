import type Phaser from "phaser";

export type Gid = number;
export type ChunkKey = string;

export interface TilesetDefinition {
  id: string;
  imageKey: string;
  imagePath: string;
  firstGid: number;
  tileCount: number;
}

export interface WorldDefinition {
  id: string;
  tileSize: number;
  chunkSize: number;
  worldChunks: {
    width: number;
    height: number;
  };
  spawn: {
    tileX: number;
    tileY: number;
  };
  tilesets: TilesetDefinition[];
  layers: string[];
}

export interface ChunkLayer {
  /**
   * Données de la couche : tableau plat (256 GIDs) OU grille 2D (16 lignes × 16 colonnes).
   * Le format 2D est recommandé pour l'édition manuelle — chaque ligne = une ligne de tuiles.
   * Exemple : data[row][col]  ou  data[row * 16 + col]
   */
  data: Gid[] | Gid[][];
}

export interface ChunkEventBase {
  x: number;
  y: number;
  type: string;
}

export interface DoorEvent extends ChunkEventBase {
  type: "door";
  targetMap: string;
  targetTileX: number;
  targetTileY: number;
}

export interface TallGrassEvent extends ChunkEventBase {
  type: "tall_grass";
  encounterTableId: string;
}

export type ChunkEvent = DoorEvent | TallGrassEvent | ChunkEventBase;

export interface ChunkDefinition {
  cx: number;
  cy: number;
  layers: Record<string, ChunkLayer>;
  events?: ChunkEvent[];
}

export interface LoadedChunk {
  key: ChunkKey;
  cx: number;
  cy: number;
  chunk: ChunkDefinition;
  containers: Phaser.GameObjects.Container[];
}
