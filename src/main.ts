import Phaser from "phaser";
import { PreloadScene } from "./game/scenes/PreloadScene";
import { OverworldScene } from "./game/scenes/OverworldScene";

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: "game",
  width: 960,
  height: 640,
  backgroundColor: "#121820",
  pixelArt: true,
  roundPixels: true,
  physics: {
    default: "arcade",
    arcade: {
      debug: false
    }
  },
  scene: [PreloadScene, OverworldScene],
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  }
};

new Phaser.Game(config);
