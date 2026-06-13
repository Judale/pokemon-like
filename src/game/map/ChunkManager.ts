import Phaser from "phaser";
import {
  CHUNK_PIXEL_SIZE,
  CHUNK_SIZE,
  LOAD_RADIUS_IN_CHUNKS,
  TILE_SIZE
} from "./constants";
import { JsonChunkRepository } from "./ChunkRepository";
import {
  getChunkCoordFromWorldPixel,
  getChunkCoordFromWorldTile,
  getChunkKey,
  getLocalTileCoord,
  getTileIndex,
  isChunkInsideWorld,
  isTileInsideWorld
} from "./chunkUtils";
import type { ChunkDefinition, LoadedChunk, TilesetDefinition, WorldDefinition } from "./types";

export class ChunkManager {
  private readonly repository: JsonChunkRepository;
  private readonly loadedChunks = new Map<string, LoadedChunk>();
  private readonly loadingChunks = new Map<string, Promise<void>>();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly world: WorldDefinition
  ) {
    this.repository = new JsonChunkRepository(world.id);
  }

  async updateAroundWorldPixel(worldX: number, worldY: number): Promise<void> {
    const { cx, cy } = getChunkCoordFromWorldPixel(worldX, worldY);
    const neededChunks = new Set<string>();
    const loadPromises: Promise<void>[] = [];

    for (let y = cy - LOAD_RADIUS_IN_CHUNKS; y <= cy + LOAD_RADIUS_IN_CHUNKS; y++) {
      for (let x = cx - LOAD_RADIUS_IN_CHUNKS; x <= cx + LOAD_RADIUS_IN_CHUNKS; x++) {
        if (!isChunkInsideWorld(x, y)) {
          continue;
        }

        const key = getChunkKey(x, y);
        neededChunks.add(key);

        if (!this.loadedChunks.has(key)) {
          loadPromises.push(this.ensureChunkLoaded(x, y));
        }
      }
    }

    await Promise.all(loadPromises);
    this.unloadChunksOutside(neededChunks);
  }

  isBlockedWorldTile(tileX: number, tileY: number): boolean {
    if (!isTileInsideWorld(tileX, tileY)) {
      return true;
    }

    const { cx, cy } = getChunkCoordFromWorldTile(tileX, tileY);
    const loadedChunk = this.loadedChunks.get(getChunkKey(cx, cy));

    // Par sécurité, on bloque les cases dont le chunk n'est pas encore chargé.
    if (!loadedChunk) {
      return true;
    }

    const { localX, localY } = getLocalTileCoord(tileX, tileY);
    const index = getTileIndex(localX, localY);
    const value = loadedChunk.chunk.layers.collision?.data[index] ?? 0;

    return value === 1;
  }

  getLoadedChunkCount(): number {
    return this.loadedChunks.size;
  }

  getLoadedChunksSnapshot(): LoadedChunk[] {
    return [...this.loadedChunks.values()];
  }

  private ensureChunkLoaded(cx: number, cy: number): Promise<void> {
    const key = getChunkKey(cx, cy);

    if (this.loadedChunks.has(key)) {
      return Promise.resolve();
    }

    const existingPromise = this.loadingChunks.get(key);

    if (existingPromise) {
      return existingPromise;
    }

    const promise = this.loadChunk(cx, cy).finally(() => {
      this.loadingChunks.delete(key);
    });

    this.loadingChunks.set(key, promise);
    return promise;
  }

  private async loadChunk(cx: number, cy: number): Promise<void> {
    const chunk = await this.repository.getChunk(cx, cy);
    const containers = this.renderChunk(chunk);
    const key = getChunkKey(cx, cy);

    this.loadedChunks.set(key, {
      key,
      cx,
      cy,
      chunk,
      containers
    });
  }

  private unloadChunksOutside(neededChunks: Set<string>): void {
    for (const [key, loadedChunk] of this.loadedChunks.entries()) {
      if (!neededChunks.has(key)) {
        for (const container of loadedChunk.containers) {
          container.destroy(true);
        }

        this.loadedChunks.delete(key);
      }
    }
  }

  private renderChunk(chunk: ChunkDefinition): Phaser.GameObjects.Container[] {
    const worldX = chunk.cx * CHUNK_PIXEL_SIZE;
    const worldY = chunk.cy * CHUNK_PIXEL_SIZE;

    const containers = [
      this.renderLayer(chunk, "ground", worldX, worldY, 0),
      this.renderLayer(chunk, "details", worldX, worldY, 10),
      this.renderLayer(chunk, "objects", worldX, worldY, 40),
      this.renderLayer(chunk, "abovePlayer", worldX, worldY, 100)
    ];

    return containers.filter((container): container is Phaser.GameObjects.Container => Boolean(container));
  }

  private renderLayer(
    chunk: ChunkDefinition,
    layerName: string,
    worldX: number,
    worldY: number,
    depth: number
  ): Phaser.GameObjects.Container | null {
    const layer = chunk.layers[layerName];

    if (!layer) {
      return null;
    }

    const container = this.scene.add.container(worldX, worldY);
    container.setDepth(depth);

    for (let index = 0; index < layer.data.length; index++) {
      const gid = layer.data[index];

      if (gid === 0) {
        continue;
      }

      const localX = index % CHUNK_SIZE;
      const localY = Math.floor(index / CHUNK_SIZE);
      const tileset = this.findTilesetByGid(gid);

      if (!tileset) {
        continue;
      }

      const frameIndex = gid - tileset.firstGid;
      const tile = this.scene.add.image(
        localX * TILE_SIZE,
        localY * TILE_SIZE,
        tileset.imageKey,
        frameIndex
      );

      tile.setOrigin(0, 0);
      container.add(tile);
    }

    return container;
  }

  private findTilesetByGid(gid: number): TilesetDefinition | undefined {
    return this.world.tilesets.find((tileset) => {
      const start = tileset.firstGid;
      const end = tileset.firstGid + tileset.tileCount - 1;
      return gid >= start && gid <= end;
    });
  }
}
