import Phaser from "phaser";

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super("PreloadScene");
  }

  preload(): void {
    this.load.json("overworld", "/maps/overworld/world.json");

    // Tilesets fournis par l'utilisateur.
    // Tous sont découpés en tiles de 32 x 32.
    this.load.spritesheet("tiles-tree", "/assets/tilesets/tree-transparent-32.png", {
      frameWidth: 32,
      frameHeight: 32,
      spacing: 0,
      margin: 0
    });

    this.load.spritesheet("tiles-dirt", "/assets/tilesets/dirt-32.png", {
      frameWidth: 32,
      frameHeight: 32,
      spacing: 0,
      margin: 0
    });

    this.load.spritesheet("tiles-mountain", "/assets/tilesets/mountain-transparent-32.png", {
      frameWidth: 32,
      frameHeight: 32,
      spacing: 0,
      margin: 0
    });

    // Sprite sheet extraite depuis la planche fournie.
    // 4 directions x 4 frames, frame 32 x 48.
    this.load.spritesheet("player-boy", "/assets/player/sun-boy-walk-32x48.png", {
      frameWidth: 32,
      frameHeight: 48,
      spacing: 0,
      margin: 0
    });
  }

  create(): void {
    this.createPlayerAnimations();
    this.scene.start("OverworldScene");
  }

  private createPlayerAnimations(): void {
    const directions = [
      { name: "down", start: 0 },
      { name: "left", start: 4 },
      { name: "right", start: 8 },
      { name: "up", start: 12 }
    ];

    for (const direction of directions) {
      this.anims.create({
        key: `player-walk-${direction.name}`,
        frames: this.anims.generateFrameNumbers("player-boy", {
          frames: [
            direction.start,
            direction.start + 1,
            direction.start + 2,
            direction.start + 3
          ]
        }),
        frameRate: 8,
        repeat: -1
      });
    }
  }
}
