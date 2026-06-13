import {
  CHUNK_PIXEL_SIZE,
  CHUNK_SIZE,
  WORLD_CHUNKS_HEIGHT,
  WORLD_CHUNKS_WIDTH,
  WORLD_TILES_HEIGHT,
  WORLD_TILES_WIDTH
} from "./constants";
import type { ChunkKey } from "./types";

export function getChunkKey(cx: number, cy: number): ChunkKey {
  return `${cx}_${cy}`;
}

export function getChunkCoordFromWorldPixel(x: number, y: number): { cx: number; cy: number } {
  return {
    cx: Math.floor(x / CHUNK_PIXEL_SIZE),
    cy: Math.floor(y / CHUNK_PIXEL_SIZE)
  };
}

export function getChunkCoordFromWorldTile(tileX: number, tileY: number): { cx: number; cy: number } {
  return {
    cx: Math.floor(tileX / CHUNK_SIZE),
    cy: Math.floor(tileY / CHUNK_SIZE)
  };
}

export function getLocalTileCoord(tileX: number, tileY: number): { localX: number; localY: number } {
  return {
    localX: ((tileX % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE,
    localY: ((tileY % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE
  };
}

export function getTileIndex(localX: number, localY: number): number {
  return localY * CHUNK_SIZE + localX;
}

export function isChunkInsideWorld(cx: number, cy: number): boolean {
  return cx >= 0 && cy >= 0 && cx < WORLD_CHUNKS_WIDTH && cy < WORLD_CHUNKS_HEIGHT;
}

export function isTileInsideWorld(tileX: number, tileY: number): boolean {
  return tileX >= 0 && tileY >= 0 && tileX < WORLD_TILES_WIDTH && tileY < WORLD_TILES_HEIGHT;
}
