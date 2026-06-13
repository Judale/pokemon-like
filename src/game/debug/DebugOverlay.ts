import Phaser from "phaser";
import {
  CHUNK_PIXEL_SIZE,
  CHUNK_SIZE,
  LOAD_RADIUS_IN_CHUNKS,
  TILE_SIZE
} from "../map/constants";
import { getChunkCoordFromWorldPixel, getLocalTileCoord } from "../map/chunkUtils";
import { ChunkManager } from "../map/ChunkManager";
import { PlayerController } from "../player/PlayerController";

interface DebugState {
  enabled: boolean;
  chunkGrid: boolean;
  chunkLabels: boolean;
  tileGrid: boolean;
  collision: boolean;
}

export class DebugOverlay {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private readonly hudText: Phaser.GameObjects.Text;
  private readonly helpText: Phaser.GameObjects.Text;
  private readonly chunkLabels = new Map<string, Phaser.GameObjects.Text>();
  private readonly keys: Record<"F1" | "F2" | "F3" | "F4" | "F5", Phaser.Input.Keyboard.Key>;
  private readonly state: DebugState = {
    enabled: true,
    chunkGrid: true,
    chunkLabels: true,
    tileGrid: false,
    collision: false
  };

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly chunkManager: ChunkManager,
    private readonly playerController: PlayerController
  ) {
    const keyboard = this.scene.input.keyboard;

    if (!keyboard) {
      throw new Error("Keyboard plugin indisponible pour le debugger");
    }

    this.keys = {
      F1: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F1),
      F2: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F2),
      F3: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F3),
      F4: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F4),
      F5: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F5)
    };

    this.graphics = this.scene.add.graphics();
    this.graphics.setDepth(900);

    this.hudText = this.scene.add.text(12, 12, "", {
      fontFamily: "monospace",
      fontSize: "13px",
      color: "#ffffff",
      backgroundColor: "rgba(0,0,0,0.65)",
      padding: { x: 8, y: 6 }
    });
    this.hudText.setScrollFactor(0);
    this.hudText.setDepth(1000);

    this.helpText = this.scene.add.text(
      12,
      this.scene.scale.height - 12,
      "",
      {
        fontFamily: "monospace",
        fontSize: "12px",
        color: "#ffffff",
        backgroundColor: "rgba(0,0,0,0.55)",
        padding: { x: 8, y: 6 }
      }
    );
    this.helpText.setOrigin(0, 1);
    this.helpText.setScrollFactor(0);
    this.helpText.setDepth(1000);

    this.updateVisibility();
  }

  update(): void {
    this.handleShortcuts();

    if (!this.state.enabled) {
      return;
    }

    this.updateHudText();
    this.drawWorldDebug();
  }

  private handleShortcuts(): void {
    if (Phaser.Input.Keyboard.JustDown(this.keys.F1)) {
      this.state.enabled = !this.state.enabled;
      this.updateVisibility();
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.F2)) {
      this.state.chunkGrid = !this.state.chunkGrid;
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.F3)) {
      this.state.tileGrid = !this.state.tileGrid;
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.F4)) {
      this.state.chunkLabels = !this.state.chunkLabels;
      this.setChunkLabelsVisible(this.state.chunkLabels && this.state.enabled);
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.F5)) {
      this.state.collision = !this.state.collision;
    }
  }

  private updateVisibility(): void {
    this.graphics.setVisible(this.state.enabled);
    this.hudText.setVisible(this.state.enabled);
    this.helpText.setVisible(this.state.enabled);

    if (!this.state.enabled) {
      this.graphics.clear();
    }

    this.setChunkLabelsVisible(this.state.enabled && this.state.chunkLabels);
  }

  private updateHudText(): void {
    const worldX = Math.floor(this.playerController.getWorldX());
    const worldY = Math.floor(this.playerController.getWorldY());
    const tileX = Math.floor(worldX / TILE_SIZE);
    const tileY = Math.floor(worldY / TILE_SIZE);
    const { cx, cy } = getChunkCoordFromWorldPixel(worldX, worldY);
    const { localX, localY } = getLocalTileCoord(tileX, tileY);
    const fps = Math.round(this.scene.game.loop.actualFps);

    this.hudText.setText([
      "DEBUG MAP",
      `FPS: ${fps}`,
      `Position px: ${worldX}, ${worldY}`,
      `Tile: ${tileX}, ${tileY}`,
      `Chunk courant: ${cx}_${cy}`,
      `Tile locale: ${localX}, ${localY}`,
      `Chunks chargés: ${this.chunkManager.getLoadedChunkCount()} / ${(LOAD_RADIUS_IN_CHUNKS * 2 + 1) ** 2}`,
      "",
      `F2 grille chunks: ${this.onOff(this.state.chunkGrid)}`,
      `F3 grille tiles: ${this.onOff(this.state.tileGrid)}`,
      `F4 numéros chunks: ${this.onOff(this.state.chunkLabels)}`,
      `F5 collisions: ${this.onOff(this.state.collision)}`
    ]);

    this.helpText.setText("F1 debug ON/OFF | F2 chunks | F3 tiles | F4 numéros | F5 collisions");
  }

  private drawWorldDebug(): void {
    this.graphics.clear();

    const loadedChunks = this.chunkManager.getLoadedChunksSnapshot();
    const visibleChunkKeys = new Set<string>();

    for (const loadedChunk of loadedChunks) {
      const chunkWorldX = loadedChunk.cx * CHUNK_PIXEL_SIZE;
      const chunkWorldY = loadedChunk.cy * CHUNK_PIXEL_SIZE;
      const key = `${loadedChunk.cx}_${loadedChunk.cy}`;
      visibleChunkKeys.add(key);

      if (this.state.chunkGrid) {
        this.drawChunkBorder(chunkWorldX, chunkWorldY);
      }

      if (this.state.tileGrid) {
        this.drawTileGrid(chunkWorldX, chunkWorldY);
      }

      if (this.state.collision) {
        this.drawCollisionLayer(loadedChunk.chunk.layers.collision?.data ?? [], chunkWorldX, chunkWorldY);
      }

      if (this.state.chunkLabels) {
        this.upsertChunkLabel(key, loadedChunk.cx, loadedChunk.cy, chunkWorldX, chunkWorldY);
      }
    }

    this.removeUnusedChunkLabels(visibleChunkKeys);
  }

  private drawChunkBorder(x: number, y: number): void {
    this.graphics.lineStyle(2, 0xfff200, 0.95);
    this.graphics.strokeRect(x, y, CHUNK_PIXEL_SIZE, CHUNK_PIXEL_SIZE);
  }

  private drawTileGrid(chunkWorldX: number, chunkWorldY: number): void {
    this.graphics.lineStyle(1, 0xffffff, 0.14);

    for (let i = 0; i <= CHUNK_SIZE; i++) {
      const offset = i * TILE_SIZE;

      this.graphics.lineBetween(
        chunkWorldX + offset,
        chunkWorldY,
        chunkWorldX + offset,
        chunkWorldY + CHUNK_PIXEL_SIZE
      );

      this.graphics.lineBetween(
        chunkWorldX,
        chunkWorldY + offset,
        chunkWorldX + CHUNK_PIXEL_SIZE,
        chunkWorldY + offset
      );
    }
  }

  private drawCollisionLayer(collisionData: number[], chunkWorldX: number, chunkWorldY: number): void {
    this.graphics.fillStyle(0xff0000, 0.28);

    for (let index = 0; index < collisionData.length; index++) {
      if (collisionData[index] !== 1) {
        continue;
      }

      const localX = index % CHUNK_SIZE;
      const localY = Math.floor(index / CHUNK_SIZE);

      this.graphics.fillRect(
        chunkWorldX + localX * TILE_SIZE,
        chunkWorldY + localY * TILE_SIZE,
        TILE_SIZE,
        TILE_SIZE
      );
    }
  }

  private upsertChunkLabel(key: string, cx: number, cy: number, worldX: number, worldY: number): void {
    let label = this.chunkLabels.get(key);

    if (!label) {
      label = this.scene.add.text(worldX + 6, worldY + 6, "", {
        fontFamily: "monospace",
        fontSize: "12px",
        color: "#000000",
        backgroundColor: "rgba(255,242,0,0.85)",
        padding: { x: 4, y: 2 }
      });
      label.setDepth(950);
      this.chunkLabels.set(key, label);
    }

    label.setText(`${cx}_${cy}`);
    label.setPosition(worldX + 6, worldY + 6);
    label.setVisible(this.state.enabled && this.state.chunkLabels);
  }

  private removeUnusedChunkLabels(visibleChunkKeys: Set<string>): void {
    for (const [key, label] of this.chunkLabels.entries()) {
      if (!visibleChunkKeys.has(key)) {
        label.destroy();
        this.chunkLabels.delete(key);
      }
    }
  }

  private setChunkLabelsVisible(visible: boolean): void {
    for (const label of this.chunkLabels.values()) {
      label.setVisible(visible);
    }
  }

  private onOff(value: boolean): string {
    return value ? "ON" : "OFF";
  }
}
