import Phaser from "phaser";
import { initHud } from "./game/hud.js";
import { AdventureScene, GameOverScene, TitleScene } from "./game/scenes.js";

initHud();

const config = {
    type: Phaser.AUTO,
    parent: "game-container",
    width: 480,
    height: 288,
    pixelArt: true,
    roundPixels: true,
    backgroundColor: "#000000",
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: 480,
        height: 288
    },
    scene: [TitleScene, AdventureScene, GameOverScene]
};

new Phaser.Game(config);