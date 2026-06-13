import Phaser from "phaser";
import { TILE_SIZE } from "../map/constants";
import { ChunkManager } from "../map/ChunkManager";

interface Direction {
  dx: number;
  dy: number;
  name: "down" | "left" | "right" | "up";
  idleFrame: number;
}

export class PlayerController {
  private readonly cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  private readonly keys: Record<string, Phaser.Input.Keyboard.Key>;
  private isMoving = false;
  private tileX: number;
  private tileY: number;
  private facing: Direction["name"] = "down";

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly sprite: Phaser.GameObjects.Sprite,
    private readonly chunkManager: ChunkManager,
    private readonly onStepComplete: (worldX: number, worldY: number) => void
  ) {
    const keyboard = this.scene.input.keyboard;

    if (!keyboard) {
      throw new Error("Keyboard plugin indisponible");
    }

    this.cursors = keyboard.createCursorKeys();
    this.keys = keyboard.addKeys("Z,Q,S,D,W,A") as Record<string, Phaser.Input.Keyboard.Key>;
    this.tileX = Math.floor(sprite.x / TILE_SIZE);
    this.tileY = Math.floor(sprite.y / TILE_SIZE);
    this.setIdleFrame("down");
  }

  update(): void {
    if (this.isMoving) {
      return;
    }

    const direction = this.readDirection();

    if (!direction) {
      this.setIdleFrame(this.facing);
      return;
    }

    this.tryMove(direction);
  }

  getWorldX(): number {
    return this.sprite.x;
  }

  getWorldY(): number {
    return this.sprite.y;
  }

  private readDirection(): Direction | null {
    if (this.cursors.left.isDown || this.keys.Q.isDown || this.keys.A.isDown) {
      return { dx: -1, dy: 0, name: "left", idleFrame: 4 };
    }

    if (this.cursors.right.isDown || this.keys.D.isDown) {
      return { dx: 1, dy: 0, name: "right", idleFrame: 8 };
    }

    if (this.cursors.up.isDown || this.keys.Z.isDown || this.keys.W.isDown) {
      return { dx: 0, dy: -1, name: "up", idleFrame: 12 };
    }

    if (this.cursors.down.isDown || this.keys.S.isDown) {
      return { dx: 0, dy: 1, name: "down", idleFrame: 0 };
    }

    return null;
  }

  private tryMove(direction: Direction): void {
    this.facing = direction.name;

    const nextTileX = this.tileX + direction.dx;
    const nextTileY = this.tileY + direction.dy;

    if (this.chunkManager.isBlockedWorldTile(nextTileX, nextTileY)) {
      this.setIdleFrame(direction.name);
      return;
    }

    this.tileX = nextTileX;
    this.tileY = nextTileY;
    this.isMoving = true;
    this.sprite.play(`player-walk-${direction.name}`, true);

    this.scene.tweens.add({
      targets: this.sprite,
      x: this.tileX * TILE_SIZE + TILE_SIZE / 2,
      y: this.tileY * TILE_SIZE + TILE_SIZE / 2,
      duration: 130,
      ease: "Linear",
      onComplete: () => {
        this.isMoving = false;
        this.sprite.anims.stop();
        this.sprite.setFrame(direction.idleFrame);
        this.onStepComplete(this.sprite.x, this.sprite.y);
      }
    });
  }

  private setIdleFrame(direction: Direction["name"]): void {
    const idleFrames: Record<Direction["name"], number> = {
      down: 0,
      left: 4,
      right: 8,
      up: 12
    };

    this.sprite.anims.stop();
    this.sprite.setFrame(idleFrames[direction]);
  }
}
