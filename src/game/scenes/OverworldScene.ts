import Phaser from "phaser";
import { WORLD_PIXEL_HEIGHT, WORLD_PIXEL_WIDTH, TILE_SIZE } from "../map/constants";
import type { WorldDefinition } from "../map/types";
import { ChunkManager } from "../map/ChunkManager";
import { PlayerController } from "../player/PlayerController";
import { DebugOverlay } from "../debug/DebugOverlay";

export class OverworldScene extends Phaser.Scene {
  private chunkManager!: ChunkManager;
  private playerController!: PlayerController;
  private debugOverlay!: DebugOverlay;

  constructor() {
    super("OverworldScene");
  }

  create(): void {
    void this.initialize();
  }

  update(): void {
    this.playerController?.update();
    this.debugOverlay?.update();
  }

  private async initialize(): Promise<void> {
    const world = this.cache.json.get("overworld") as WorldDefinition;
    this.chunkManager = new ChunkManager(this, world);

    const spawnWorldX = world.spawn.tileX * TILE_SIZE + TILE_SIZE / 2;
    const spawnWorldY = world.spawn.tileY * TILE_SIZE + TILE_SIZE / 2;

    await this.chunkManager.updateAroundWorldPixel(spawnWorldX, spawnWorldY);

    const player = this.add.sprite(spawnWorldX, spawnWorldY, "player-boy", 0);
    player.setOrigin(0.5, 0.68);
    player.setDepth(60);

    this.playerController = new PlayerController(
      this,
      player,
      this.chunkManager,
      (worldX, worldY) => {
        void this.chunkManager.updateAroundWorldPixel(worldX, worldY);
      }
    );

    this.cameras.main.setBounds(0, 0, WORLD_PIXEL_WIDTH, WORLD_PIXEL_HEIGHT);
    this.cameras.main.startFollow(player, true, 0.15, 0.15);
    this.cameras.main.setZoom(2);

    this.debugOverlay = new DebugOverlay(this, this.chunkManager, this.playerController);
  }
}
