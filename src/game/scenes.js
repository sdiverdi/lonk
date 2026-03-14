import Phaser from "phaser";
import { audio } from "./audio.js";
import { hud } from "./hud.js";

const WIDTH = 480;
const HEIGHT = 288;
const TAU = Math.PI * 2;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const rect = (x, y, w, h) => ({ x, y, w, h });

function normalize(dx, dy) {
    const length = Math.hypot(dx, dy) || 1;
    return { x: dx / length, y: dy / length };
}

function distance(a, b) {
    return Math.hypot(b.x - a.x, b.y - a.y);
}

function overlapsCircleRect(circle, block) {
    const px = clamp(circle.x, block.x, block.x + block.w);
    const py = clamp(circle.y, block.y, block.y + block.h);
    const dx = circle.x - px;
    const dy = circle.y - py;
    return dx * dx + dy * dy < circle.radius * circle.radius;
}

function applyAxisCollision(entity, amount, axis, blocks) {
    if (amount === 0) {
        return;
    }

    entity[axis] += amount;

    for (const block of blocks) {
        if (!overlapsCircleRect(entity, block)) {
            continue;
        }

        if (axis === "x") {
            entity.x = amount > 0 ? block.x - entity.radius : block.x + block.w + entity.radius;
        } else {
            entity.y = amount > 0 ? block.y - entity.radius : block.y + block.h + entity.radius;
        }
    }
}

const padMemory = {
    previousButtons: [],
    previousConnected: false,
    label: "Keyboard"
};

function pollGamepad() {
    const pad = navigator.getGamepads ? Array.from(navigator.getGamepads()).find(Boolean) : null;
    const previous = padMemory.previousButtons;
    const next = [];

    const pressed = (index) => Boolean(pad?.buttons?.[index]?.pressed);
    const justPressed = (index) => pressed(index) && !previous[index];

    if (pad) {
        for (let index = 0; index < pad.buttons.length; index += 1) {
            next[index] = Boolean(pad.buttons[index].pressed);
        }
        padMemory.label = pad.id ? `Gamepad` : "Gamepad";
    } else {
        padMemory.label = "Keyboard";
    }

    const rawX = pad ? (pad.axes[0] || 0) : 0;
    const rawY = pad ? (pad.axes[1] || 0) : 0;
    const moveX = Math.abs(rawX) > 0.22 ? rawX : 0;
    const moveY = Math.abs(rawY) > 0.22 ? rawY : 0;
    const dpadX = (pressed(15) ? 1 : 0) - (pressed(14) ? 1 : 0);
    const dpadY = (pressed(13) ? 1 : 0) - (pressed(12) ? 1 : 0);

    padMemory.previousButtons = next;
    padMemory.previousConnected = Boolean(pad);

    return {
        connected: Boolean(pad),
        label: padMemory.label,
        moveX: dpadX || moveX,
        moveY: dpadY || moveY,
        attackPressed: justPressed(0) || justPressed(1),
        interactPressed: justPressed(2) || justPressed(3),
        confirmPressed: justPressed(0) || justPressed(9),
        pausePressed: justPressed(9)
    };
}

function makeSheet(frameCount, size, drawFrame) {
    const canvas = document.createElement("canvas");
    canvas.width = size * frameCount;
    canvas.height = size;
    const context = canvas.getContext("2d");

    for (let index = 0; index < frameCount; index += 1) {
        context.save();
        context.translate(index * size, 0);
        drawFrame(context, size, index);
        context.restore();
    }

    return canvas.toDataURL();
}

function makeImage(size, drawFrame) {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    drawFrame(context, size);
    return canvas.toDataURL();
}

function loadGeneratedAssets(scene) {
    if (!scene.textures.exists("player")) {
        scene.load.spritesheet("player", makeSheet(4, 32, (ctx, size, frame) => {
            ctx.clearRect(0, 0, size, size);
            ctx.fillStyle = "#e7d5af";
            ctx.beginPath();
            ctx.arc(16, 9, 5, 0, TAU);
            ctx.fill();
            ctx.fillStyle = "#386f48";
            ctx.fillRect(10, 14, 12, 11);
            ctx.fillStyle = "#d0bc7d";
            const swing = frame % 2 === 0 ? 0 : 1;
            ctx.fillRect(11, 24, 3, 6 - swing);
            ctx.fillRect(18, 24 + swing, 3, 6 - swing);
            ctx.fillStyle = "#f3e4bf";
            ctx.fillRect(7 + swing, 16, 3, 6);
            ctx.fillRect(22 - swing, 16, 3, 6);
            ctx.fillStyle = "#7db361";
            ctx.fillRect(12, 12, 8, 3);
        }), { frameWidth: 32, frameHeight: 32 });
    }

    if (!scene.textures.exists("rowan")) {
        scene.load.spritesheet("rowan", makeSheet(4, 32, (ctx, size, frame) => {
            ctx.clearRect(0, 0, size, size);
            ctx.fillStyle = "#eeddc3";
            ctx.beginPath();
            ctx.arc(16, 9, 5, 0, TAU);
            ctx.fill();
            ctx.fillStyle = "#7a4c2e";
            ctx.fillRect(11, 12, 10, 2);
            ctx.fillStyle = "#8d603c";
            ctx.fillRect(10, 15, 12, 10);
            ctx.fillStyle = "#563825";
            ctx.fillRect(12, 24, 3, 5 - (frame % 2));
            ctx.fillRect(17, 24 + (frame % 2), 3, 5 - (frame % 2));
            ctx.fillStyle = "#c8a26c";
            ctx.fillRect(7, 16, 3, 7);
            ctx.fillRect(22, 16, 3, 7);
        }), { frameWidth: 32, frameHeight: 32 });
    }

    if (!scene.textures.exists("slime")) {
        scene.load.spritesheet("slime", makeSheet(4, 32, (ctx, size, frame) => {
            ctx.clearRect(0, 0, size, size);
            ctx.fillStyle = frame % 2 === 0 ? "#7fd266" : "#93dd7d";
            ctx.beginPath();
            ctx.ellipse(16, 20, 10, 8 + (frame % 2), 0, 0, TAU);
            ctx.fill();
            ctx.fillStyle = "#1c3721";
            ctx.fillRect(12, 18, 2, 2);
            ctx.fillRect(18, 18, 2, 2);
        }), { frameWidth: 32, frameHeight: 32 });
    }

    if (!scene.textures.exists("captain")) {
        scene.load.spritesheet("captain", makeSheet(4, 32, (ctx, size, frame) => {
            ctx.clearRect(0, 0, size, size);
            ctx.fillStyle = "#efdda2";
            ctx.beginPath();
            ctx.arc(16, 9, 5, 0, TAU);
            ctx.fill();
            ctx.fillStyle = "#c89f41";
            ctx.fillRect(10, 14, 12, 12);
            ctx.fillStyle = "#8b6822";
            ctx.fillRect(12, 8, 8, 2);
            ctx.fillRect(11, 24, 3, 5 - (frame % 2));
            ctx.fillRect(18, 24 + (frame % 2), 3, 5 - (frame % 2));
            ctx.fillStyle = "#f1d786";
            ctx.fillRect(7 + (frame % 2), 16, 3, 6);
            ctx.fillRect(22 - (frame % 2), 16, 3, 6);
        }), { frameWidth: 32, frameHeight: 32 });
    }

    if (!scene.textures.exists("sentry")) {
        scene.load.spritesheet("sentry", makeSheet(4, 32, (ctx, size, frame) => {
            ctx.clearRect(0, 0, size, size);
            ctx.fillStyle = frame % 2 === 0 ? "#d3d6cf" : "#bcc0b8";
            ctx.fillRect(9, 10, 14, 15);
            ctx.fillStyle = "#54605a";
            ctx.fillRect(13, 15, 6, 6);
            ctx.fillStyle = "#76837a";
            ctx.fillRect(11, 8, 10, 2);
        }), { frameWidth: 32, frameHeight: 32 });
    }

    if (!scene.textures.exists("boss")) {
        scene.load.spritesheet("boss", makeSheet(4, 40, (ctx, size, frame) => {
            ctx.clearRect(0, 0, size, size);
            ctx.fillStyle = frame % 2 === 0 ? "#e8cb8a" : "#f4ddad";
            ctx.beginPath();
            ctx.arc(20, 20, 14, 0, TAU);
            ctx.fill();
            ctx.fillStyle = "#5c425a";
            ctx.fillRect(14, 16, 12, 8);
            ctx.fillStyle = "#8d666e";
            ctx.fillRect(12, 9, 16, 3);
        }), { frameWidth: 40, frameHeight: 40 });
    }

    if (!scene.textures.exists("chest")) {
        scene.load.spritesheet("chest", makeSheet(2, 32, (ctx, size, frame) => {
            ctx.clearRect(0, 0, size, size);
            ctx.fillStyle = "#7a4d28";
            ctx.fillRect(7, 15, 18, 11);
            ctx.fillStyle = "#bb8c48";
            ctx.fillRect(7, frame === 0 ? 10 : 6, 18, 6);
            ctx.fillStyle = "#e2c070";
            ctx.fillRect(15, 17, 2, 4);
        }), { frameWidth: 32, frameHeight: 32 });
    }

    if (!scene.textures.exists("heart")) {
        scene.load.image("heart", makeImage(16, (ctx) => {
            ctx.fillStyle = "#d84e52";
            ctx.beginPath();
            ctx.arc(5, 5, 4, 0, TAU);
            ctx.arc(11, 5, 4, 0, TAU);
            ctx.lineTo(8, 14);
            ctx.closePath();
            ctx.fill();
        }));
    }

    if (!scene.textures.exists("rupee")) {
        scene.load.image("rupee", makeImage(16, (ctx) => {
            ctx.fillStyle = "#7fd8a0";
            ctx.beginPath();
            ctx.moveTo(8, 1);
            ctx.lineTo(14, 6);
            ctx.lineTo(8, 15);
            ctx.lineTo(2, 6);
            ctx.closePath();
            ctx.fill();
        }));
    }

    if (!scene.textures.exists("shard")) {
        scene.load.image("shard", makeImage(18, (ctx) => {
            ctx.fillStyle = "#f1d98a";
            ctx.beginPath();
            ctx.moveTo(9, 1);
            ctx.lineTo(16, 9);
            ctx.lineTo(9, 17);
            ctx.lineTo(2, 9);
            ctx.closePath();
            ctx.fill();
        }));
    }

    if (!scene.textures.exists("smallKey")) {
        scene.load.image("smallKey", makeImage(18, (ctx) => {
            ctx.fillStyle = "#d8c78a";
            ctx.beginPath();
            ctx.arc(5, 9, 4, 0, TAU);
            ctx.fill();
            ctx.clearRect(4, 8, 2, 2);
            ctx.fillStyle = "#d8c78a";
            ctx.fillRect(8, 8, 8, 2);
            ctx.fillRect(12, 10, 2, 3);
            ctx.fillRect(15, 10, 1, 2);
        }));
    }

    if (!scene.textures.exists("bigKey")) {
        scene.load.image("bigKey", makeImage(20, (ctx) => {
            ctx.fillStyle = "#f0dd95";
            ctx.beginPath();
            ctx.arc(6, 10, 5, 0, TAU);
            ctx.fill();
            ctx.clearRect(5, 9, 2, 2);
            ctx.fillStyle = "#f0dd95";
            ctx.fillRect(10, 9, 8, 3);
            ctx.fillRect(14, 12, 2, 4);
            ctx.fillRect(17, 12, 1, 3);
        }));
    }

    if (!scene.textures.exists("orb")) {
        scene.load.image("orb", makeImage(12, (ctx) => {
            ctx.fillStyle = "#fff0b2";
            ctx.beginPath();
            ctx.arc(6, 6, 5, 0, TAU);
            ctx.fill();
        }));
    }
}

function createAnimations(scene) {
    const anims = [
        ["player-walk", "player", 4, 8],
        ["rowan-idle", "rowan", 4, 5],
        ["slime-hop", "slime", 4, 6],
        ["captain-march", "captain", 4, 7],
        ["sentry-glow", "sentry", 4, 5],
        ["boss-float", "boss", 4, 6]
    ];

    for (const [key, texture, end, frameRate] of anims) {
        if (!scene.anims.exists(key)) {
            scene.anims.create({
                key,
                frames: scene.anims.generateFrameNumbers(texture, { start: 0, end: end - 1 }),
                frameRate,
                repeat: -1
            });
        }
    }
}

function createSaveData() {
    return {
        hp: 6,
        maxHp: 6,
        rupees: 0,
        shards: 0,
        keys: 0,
        bigKey: false,
        relic: false,
        deaths: 0,
        openedChests: new Set(),
        unlockedDoors: new Set(),
        clearedCaptains: new Set(),
        visited: new Set(["meadow"]),
        message: "Find Rowan, then break the three captains holding the Sun Shards."
    };
}

function buildRooms() {
    return {
        meadow: {
            name: "Sun Meadow",
            music: "overworld",
            exits: { west: "grove", east: "village", south: "ford" },
            palette: { ground: 0x72aa53, accent: 0x9fd470, wall: 0x2d5f42, edge: 0x224434 },
            obstacles: [rect(108, 58, 68, 26), rect(302, 58, 68, 26), rect(74, 190, 78, 28), rect(326, 190, 78, 28), rect(210, 112, 60, 54)],
            npcs: [{ kind: "rowan", x: 240, y: 228 }],
            chests: [{ id: "meadow-cache", x: 240, y: 70, loot: "rupees" }],
            enemies: [],
            ambience: "Petal winds and open grass."
        },
        grove: {
            name: "Whistle Grove",
            music: "overworld",
            exits: { east: "meadow", south: "marsh" },
            palette: { ground: 0x49884f, accent: 0x7dbe6a, wall: 0x214832, edge: 0x173224 },
            obstacles: [rect(66, 54, 90, 34), rect(324, 54, 90, 34), rect(82, 196, 78, 26), rect(320, 196, 78, 26), rect(208, 102, 64, 82)],
            enemies: [
                { kind: "captain", x: 240, y: 82, shardId: "grove" },
                { kind: "slime", x: 118, y: 142 },
                { kind: "slime", x: 362, y: 142 }
            ],
            chests: [],
            ambience: "The grove captain watches the center glade."
        },
        village: {
            name: "Lantern Village",
            music: "overworld",
            exits: { west: "meadow", east: "orchard", south: "ruins" },
            palette: { ground: 0x8c9a62, accent: 0xc8cf85, wall: 0x5c6545, edge: 0x424931 },
            obstacles: [rect(74, 64, 84, 40), rect(320, 64, 84, 40), rect(202, 40, 76, 26), rect(196, 184, 88, 28)],
            enemies: [{ kind: "slime", x: 160, y: 148 }, { kind: "slime", x: 320, y: 148 }],
            chests: [],
            ambience: "Abandoned stalls sit quiet under lantern frames."
        },
        orchard: {
            name: "Amber Orchard",
            music: "overworld",
            exits: { west: "village", south: "cliffs" },
            palette: { ground: 0x97a24f, accent: 0xc7d472, wall: 0x516130, edge: 0x3b4820 },
            obstacles: [rect(72, 54, 62, 30), rect(172, 54, 62, 30), rect(272, 54, 62, 30), rect(172, 182, 62, 30), rect(272, 182, 62, 30)],
            enemies: [{ kind: "slime", x: 240, y: 142 }, { kind: "slime", x: 352, y: 142 }],
            chests: [{ id: "orchard-gift", x: 86, y: 210, loot: "rupeesBig" }],
            ambience: "One chest still sits under the old fruit rows."
        },
        ruins: {
            name: "Brittle Ruins",
            music: "overworld",
            exits: { north: "village", east: "ford" },
            palette: { ground: 0x9d916a, accent: 0xc7b87c, wall: 0x5b573f, edge: 0x413d2a },
            obstacles: [rect(64, 72, 84, 34), rect(334, 72, 84, 34), rect(116, 190, 72, 30), rect(292, 190, 72, 30), rect(216, 40, 48, 38)],
            enemies: [
                { kind: "sentry", x: 128, y: 144 },
                { kind: "sentry", x: 352, y: 144 },
                { kind: "captain", x: 240, y: 220, shardId: "ruins" }
            ],
            chests: [],
            ambience: "Stone sentries cover the broken lanes."
        },
        ford: {
            name: "Amber Ford",
            music: "overworld",
            exits: { north: "meadow", west: "ruins", east: "marsh", south: "bridge" },
            palette: { ground: 0x788f68, accent: 0xb5c97d, wall: 0x476148, edge: 0x314239 },
            obstacles: [rect(66, 58, 74, 30), rect(342, 58, 74, 30), rect(96, 186, 58, 28), rect(326, 186, 58, 28), rect(202, 132, 76, 18)],
            enemies: [{ kind: "slime", x: 184, y: 90 }, { kind: "slime", x: 296, y: 90 }],
            chests: [],
            ambience: "The bridge prism hums beyond the ford."
        },
        marsh: {
            name: "Gloam Marsh",
            music: "overworld",
            exits: { north: "grove", west: "ford", east: "cliffs" },
            palette: { ground: 0x4d7149, accent: 0x88a651, wall: 0x254133, edge: 0x172820 },
            obstacles: [rect(88, 62, 74, 34), rect(318, 62, 74, 34), rect(110, 190, 58, 28), rect(312, 190, 58, 28), rect(208, 112, 64, 56)],
            enemies: [{ kind: "slime", x: 120, y: 144 }, { kind: "slime", x: 362, y: 144 }, { kind: "captain", x: 240, y: 86, shardId: "marsh" }],
            chests: [],
            ambience: "The marsh captain drifts between rotten stones."
        },
        cliffs: {
            name: "Sunfall Cliffs",
            music: "overworld",
            exits: { north: "orchard", west: "marsh", south: "watch" },
            palette: { ground: 0x8f824f, accent: 0xc7b06f, wall: 0x5e4d30, edge: 0x3a2f1d },
            obstacles: [rect(60, 56, 88, 34), rect(334, 56, 88, 34), rect(188, 102, 104, 18), rect(108, 192, 72, 28), rect(300, 192, 72, 28)],
            enemies: [{ kind: "sentry", x: 240, y: 80 }, { kind: "slime", x: 144, y: 156 }, { kind: "slime", x: 336, y: 156 }],
            chests: [],
            ambience: "A cliff road leads toward the old watch."
        },
        watch: {
            name: "Storm Watch",
            music: "overworld",
            exits: { north: "cliffs" },
            palette: { ground: 0x5c6d87, accent: 0x8a9dc1, wall: 0x34425c, edge: 0x222a3b },
            obstacles: [rect(84, 62, 72, 34), rect(324, 62, 72, 34), rect(84, 188, 72, 28), rect(324, 188, 72, 28), rect(206, 114, 68, 48)],
            enemies: [{ kind: "captain", x: 240, y: 82, shardId: "watch" }, { kind: "sentry", x: 112, y: 148 }, { kind: "sentry", x: 368, y: 148 }],
            chests: [{ id: "watch-heart", x: 240, y: 218, loot: "heartContainer" }],
            ambience: "The last shard rides the wind at the tower top."
        },
        bridge: {
            name: "Sun Bridge",
            music: "overworld",
            exits: { north: "ford", south: "dungeonEntry" },
            locks: { south: { type: "shards", value: 3, message: "Three Sun Shards are needed to wake the bridge prism." } },
            palette: { ground: 0x8a7c5d, accent: 0xc0af7a, wall: 0x5f4d31, edge: 0x3d2f1d },
            obstacles: [rect(76, 62, 76, 38), rect(328, 62, 76, 38), rect(186, 134, 108, 18)],
            enemies: [],
            chests: [],
            ambience: "The gate below answers only to whole light."
        },
        dungeonEntry: {
            name: "Twilight Gate",
            music: "dungeon",
            exits: { north: "bridge", south: "dungeonLocks" },
            palette: { ground: 0x50485a, accent: 0x8c7fa3, wall: 0x2f2738, edge: 0x1b1521 },
            obstacles: [rect(76, 60, 70, 34), rect(334, 60, 70, 34), rect(114, 192, 62, 26), rect(304, 192, 62, 26)],
            enemies: [{ kind: "sentry", x: 170, y: 134 }, { kind: "sentry", x: 310, y: 134 }],
            chests: [{ id: "entry-key", x: 240, y: 86, loot: "smallKey" }],
            ambience: "The first chest holds the vault key."
        },
        dungeonLocks: {
            name: "Lockwell",
            music: "dungeon",
            exits: { north: "dungeonEntry", east: "vault", south: "sanctum" },
            locks: {
                east: { type: "smallKey", doorId: "vault-door", message: "A brass lock needs a small key." },
                south: { type: "bigKey", doorId: "sanctum-door", message: "The sanctum seal needs the Dawn Key." }
            },
            palette: { ground: 0x47404d, accent: 0x7d7393, wall: 0x2a232f, edge: 0x19141d },
            obstacles: [rect(92, 56, 56, 32), rect(332, 56, 56, 32), rect(92, 198, 56, 24), rect(332, 198, 56, 24), rect(204, 116, 72, 24)],
            enemies: [{ kind: "slime", x: 148, y: 148 }, { kind: "slime", x: 332, y: 148 }, { kind: "sentry", x: 240, y: 86 }],
            chests: [],
            ambience: "Two locks split the sanctum approach."
        },
        vault: {
            name: "Dawn Vault",
            music: "dungeon",
            exits: { west: "dungeonLocks" },
            palette: { ground: 0x615150, accent: 0xc8a272, wall: 0x392a2a, edge: 0x241818 },
            obstacles: [rect(74, 70, 76, 36), rect(332, 70, 76, 36), rect(124, 198, 60, 24), rect(296, 198, 60, 24)],
            enemies: [{ kind: "captain", x: 240, y: 88, hp: 7, speed: 76 }, { kind: "sentry", x: 116, y: 148 }, { kind: "sentry", x: 364, y: 148 }],
            chests: [{ id: "vault-key", x: 240, y: 214, loot: "bigKey" }],
            ambience: "The Dawn Key is sealed behind the last vault."
        },
        sanctum: {
            name: "Solar Sanctum",
            music: "boss",
            exits: { north: "dungeonLocks" },
            palette: { ground: 0x4e4352, accent: 0x9a7e8e, wall: 0x2b2131, edge: 0x160f19 },
            obstacles: [rect(92, 62, 56, 32), rect(332, 62, 56, 32), rect(92, 194, 56, 32), rect(332, 194, 56, 32)],
            enemies: [{ kind: "boss", x: 240, y: 94 }],
            chests: [],
            ambience: "The Warden waits behind the sanctum seal."
        }
    };
}

function enemyTemplate(kind, overrides = {}) {
    const base = {
        slime: { radius: 10, speed: 44, hp: 2, touchDamage: 1, texture: "slime", animation: "slime-hop", scale: 1 },
        captain: { radius: 11, speed: 64, hp: 5, touchDamage: 1, texture: "captain", animation: "captain-march", scale: 1 },
        sentry: { radius: 10, speed: 0, hp: 3, touchDamage: 1, texture: "sentry", animation: "sentry-glow", scale: 1 },
        boss: { radius: 16, speed: 34, hp: 14, touchDamage: 1, texture: "boss", animation: "boss-float", scale: 1 }
    };

    return {
        kind,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        cooldown: Phaser.Math.FloatBetween(0.2, 1.2),
        aiTimer: Phaser.Math.FloatBetween(0.5, 1.2),
        shootTimer: Phaser.Math.FloatBetween(0.3, 1),
        dashTimer: 0,
        invuln: 0,
        flash: 0,
        knockX: 0,
        knockY: 0,
        ...base[kind],
        ...overrides
    };
}

function roomTransitionPosition(direction) {
    if (direction === "west") {
        return { x: WIDTH + 6, y: null };
    }
    if (direction === "east") {
        return { x: -6, y: null };
    }
    if (direction === "north") {
        return { x: null, y: HEIGHT + 6 };
    }
    return { x: null, y: -6 };
}

class BaseMenuScene extends Phaser.Scene {
    constructor(key) {
        super(key);
        this.started = false;
    }

    createMenuBackdrop(primary, secondary) {
        const background = this.add.graphics();
        background.fillGradientStyle(primary, primary, secondary, secondary, 1);
        background.fillRect(0, 0, WIDTH, HEIGHT);

        const ring = this.add.graphics();
        ring.lineStyle(2, 0xf7e4b2, 0.28);
        ring.strokeCircle(78, 62, 42);
        ring.strokeCircle(410, 232, 56);
        ring.strokeCircle(370, 74, 18);
    }

    readConfirm() {
        const keyboardConfirm = this.input.keyboard.checkDown(this.startKey, 0) || Phaser.Input.Keyboard.JustDown(this.confirmKey);
        const pad = pollGamepad();
        hud.setInput(pad.label);
        return keyboardConfirm || pad.confirmPressed;
    }

    markStart() {
        if (this.started) {
            return false;
        }

        this.started = true;
        audio.resume();
        return true;
    }
}

export class TitleScene extends BaseMenuScene {
    constructor() {
        super("title");
    }

    preload() {
        loadGeneratedAssets(this);
    }

    create(data = {}) {
        createAnimations(this);
        audio.playMusic(this, "title");
        this.startKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.confirmKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
        this.input.keyboard.on("keydown-ENTER", () => this.beginAdventure());
        this.input.keyboard.on("keydown-SPACE", () => this.beginAdventure());
        this.input.on("pointerdown", () => this.beginAdventure());
        this.createMenuBackdrop(0x234631, 0x12231a);

        const glow = this.add.rectangle(WIDTH / 2, HEIGHT / 2, 230, 182, 0x1d3023, 0.72).setStrokeStyle(2, 0xf2d69e, 0.55);
        this.add.text(WIDTH / 2, 52, "Lonk and the\nSun Shards", {
            fontFamily: "Cinzel",
            fontSize: "28px",
            align: "center",
            color: "#fff2cd"
        }).setOrigin(0.5, 0);

        this.add.text(WIDTH / 2, 118, "Three wild captains.\nOne sealed vault.\nOne sanctum below the bridge.", {
            fontFamily: "Outfit",
            fontSize: "12px",
            align: "center",
            color: "#ecdfbf"
        }).setOrigin(0.5, 0);

        const player = this.add.sprite(166, 202, "player", 0).play("player-walk").setScale(1.2);
        const captain = this.add.sprite(314, 198, "captain", 0).play("captain-march").setScale(1.15);
        this.add.image(240, 196, "shard").setScale(1.2);
        this.add.text(WIDTH / 2, 248, data.victory ? "Valley cleared. Press Start for another run." : "Press Enter, Space, A, or Start", {
            fontFamily: "Outfit",
            fontSize: "12px",
            color: "#fff4d4"
        }).setOrigin(0.5);

        this.tweens.add({ targets: [player, captain], y: "+=4", duration: 800, yoyo: true, repeat: -1, ease: "sine.inOut" });
        this.tweens.add({ targets: glow, alpha: 0.92, duration: 1500, yoyo: true, repeat: -1, ease: "sine.inOut" });

        if (data.victory) {
            this.add.text(WIDTH / 2, 274, `Victory Time ${data.seconds}s • Rupees ${data.rupees}`, {
                fontFamily: "Outfit",
                fontSize: "10px",
                color: "#d8cfa8"
            }).setOrigin(0.5);
        }

        hud.setScreen("Title Screen", data.victory ? "The Dawn Relic was recovered. Start a new run when ready." : "Press Enter, Space, or a controller face button to begin.");
    }

    beginAdventure() {
        if (!this.markStart()) {
            return;
        }

        this.scene.start("adventure");
    }

    update() {
        if (this.readConfirm()) {
            this.beginAdventure();
        }
    }
}

export class GameOverScene extends BaseMenuScene {
    constructor() {
        super("gameover");
    }

    create(data = {}) {
        audio.playMusic(this, "gameover");
        this.startKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.confirmKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
        this.input.keyboard.on("keydown-ENTER", () => this.returnToTitle());
        this.input.keyboard.on("keydown-SPACE", () => this.returnToTitle());
        this.input.on("pointerdown", () => this.returnToTitle());
        this.createMenuBackdrop(0x28181b, 0x0f090b);

        this.add.rectangle(WIDTH / 2, HEIGHT / 2, 250, 170, 0x120b0d, 0.78).setStrokeStyle(2, 0xdf8c7a, 0.6);
        this.add.text(WIDTH / 2, 52, "Game Over", {
            fontFamily: "Cinzel",
            fontSize: "28px",
            color: "#ffd5c7"
        }).setOrigin(0.5);
        this.add.text(WIDTH / 2, 112, `Shards ${data.shards || 0} / 3\nRupees ${data.rupees || 0}\nTime ${data.seconds || 0}s`, {
            fontFamily: "Outfit",
            fontSize: "14px",
            align: "center",
            color: "#f0ddd4"
        }).setOrigin(0.5);
        this.add.text(WIDTH / 2, 224, "Press Enter, Space, A, or Start to retry", {
            fontFamily: "Outfit",
            fontSize: "12px",
            color: "#ffe6db"
        }).setOrigin(0.5);

        hud.setScreen("Game Over", "The run resets on defeat. Press Enter, Space, or a controller button to start again.");
    }

    returnToTitle() {
        if (!this.markStart()) {
            return;
        }

        this.scene.start("title");
    }

    update() {
        if (this.readConfirm()) {
            this.returnToTitle();
        }
    }
}

export class AdventureScene extends Phaser.Scene {
    constructor() {
        super("adventure");
        this.entityId = 1;
    }

    create() {
        createAnimations(this);
        this.rooms = buildRooms();
        this.save = createSaveData();
        this.roomId = "meadow";
        this.messageTimer = 0;
        this.pendingVictory = null;
        this.roomGraphics = this.add.graphics();
        this.overlay = this.add.graphics();
        this.areaBanner = this.add.text(WIDTH / 2, 28, "", {
            fontFamily: "Cinzel",
            fontSize: "14px",
            color: "#fff2cd"
        }).setOrigin(0.5).setAlpha(0);

        this.player = {
            x: 240,
            y: 236,
            radius: 10,
            speed: 112,
            dir: "up",
            invuln: 0,
            knockX: 0,
            knockY: 0,
            attackCooldown: 0,
            attackTimer: 0,
            attackHits: new Set(),
            sprite: this.add.sprite(240, 236, "player", 0).setDepth(10).play("player-walk")
        };

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys({
            up: Phaser.Input.Keyboard.KeyCodes.W,
            down: Phaser.Input.Keyboard.KeyCodes.S,
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D,
            attack: Phaser.Input.Keyboard.KeyCodes.SPACE,
            interact: Phaser.Input.Keyboard.KeyCodes.E,
            confirm: Phaser.Input.Keyboard.KeyCodes.ENTER
        });

        this.slash = this.add.rectangle(-40, -40, 22, 22, 0xffefad, 0.5).setVisible(false).setDepth(12);
        this.flash = 0;
        this.elapsedSeconds = 0;
        this.elapsedAccumulator = 0;
        this.currentMusic = null;

        this.enterRoom("meadow", null);
    }

    destroyRoomObjects() {
        for (const collection of [this.enemies, this.npcs, this.pickups, this.projectiles, this.chests]) {
            if (!collection) {
                continue;
            }

            for (const item of collection) {
                item.sprite.destroy();
                if (item.prompt) {
                    item.prompt.destroy();
                }
            }
        }

        this.enemies = [];
        this.npcs = [];
        this.pickups = [];
        this.projectiles = [];
        this.chests = [];
    }

    enterRoom(roomId, fromDirection) {
        this.roomId = roomId;
        this.room = this.rooms[roomId];
        this.save.visited.add(roomId);
        this.destroyRoomObjects();
        this.drawRoom();

        this.npcs = (this.room.npcs || []).map((npc) => {
            const sprite = this.add.sprite(npc.x, npc.y, "rowan", 0).setDepth(8).play("rowan-idle");
            return { ...npc, radius: 12, sprite };
        });

        this.chests = (this.room.chests || [])
            .filter((chest) => !this.save.openedChests.has(chest.id))
            .map((chest) => {
                const sprite = this.add.sprite(chest.x, chest.y, "chest", 0).setDepth(6);
                return { ...chest, radius: 12, sprite, opened: false };
            });

        this.enemies = [];
        for (const enemyDef of this.room.enemies || []) {
            if (enemyDef.shardId && this.save.clearedCaptains.has(enemyDef.shardId)) {
                continue;
            }
            if (roomId === "sanctum" && this.save.relic) {
                continue;
            }
            if (roomId === "vault" && enemyDef.kind === "captain" && this.save.bigKey) {
                continue;
            }

            const enemy = enemyTemplate(enemyDef.kind, enemyDef);
            enemy.id = this.entityId++;
            enemy.sprite = this.add.sprite(enemy.x, enemy.y, enemy.texture, 0).setDepth(9).setScale(enemy.scale || 1);
            enemy.sprite.play(enemy.animation);
            this.enemies.push(enemy);
        }

        this.pickups = [];
        this.projectiles = [];

        if (fromDirection) {
            const spawn = roomTransitionPosition(fromDirection);
            if (spawn.x !== null) {
                this.player.x = spawn.x;
            }
            if (spawn.y !== null) {
                this.player.y = spawn.y;
            }
        }

        this.player.sprite.setPosition(this.player.x, this.player.y);
        this.showAreaBanner(this.room.name);
        this.setMessage(this.room.ambience, 2.8);
        this.syncHud();
        this.setMusic(this.room.music);
    }

    setMusic(mode) {
        if (this.currentMusic === mode) {
            return;
        }
        this.currentMusic = mode;
        audio.playMusic(this, mode);
    }

    showAreaBanner(text) {
        this.areaBanner.setText(text);
        this.areaBanner.setAlpha(1);
        this.tweens.killTweensOf(this.areaBanner);
        this.tweens.add({
            targets: this.areaBanner,
            alpha: 0,
            delay: 1100,
            duration: 700,
            ease: "quad.out"
        });
    }

    drawRoom() {
        const room = this.room;
        this.roomGraphics.clear();
        this.roomGraphics.fillStyle(room.palette.ground, 1);
        this.roomGraphics.fillRect(0, 0, WIDTH, HEIGHT);
        this.roomGraphics.fillStyle(room.palette.accent, 0.23);
        for (let line = 0; line < 8; line += 1) {
            this.roomGraphics.fillRect(0, line * 36 + ((line % 2) * 3), WIDTH, 14);
        }
        this.roomGraphics.fillStyle(room.palette.edge, 1);
        this.roomGraphics.fillRect(0, 0, WIDTH, 10);
        this.roomGraphics.fillRect(0, HEIGHT - 10, WIDTH, 10);
        this.roomGraphics.fillRect(0, 0, 10, HEIGHT);
        this.roomGraphics.fillRect(WIDTH - 10, 0, 10, HEIGHT);

        this.roomGraphics.fillStyle(room.palette.wall, 1);
        for (const block of room.obstacles) {
            this.roomGraphics.fillRect(block.x, block.y, block.w, block.h);
            this.roomGraphics.fillStyle(0xffffff, 0.08);
            this.roomGraphics.fillRect(block.x + 4, block.y + 4, block.w - 8, 4);
            this.roomGraphics.fillStyle(room.palette.wall, 1);
        }

        if (room.name === "Sun Bridge") {
            const locked = this.save.shards < 3 && !this.save.relic;
            this.roomGraphics.fillStyle(locked ? 0x7c3f32 : 0xd5c17b, 1);
            this.roomGraphics.fillRect(198, 258, 84, 12);
        }

        if (room.name === "Lockwell") {
            if (!this.save.unlockedDoors.has("vault-door")) {
                this.roomGraphics.fillStyle(0xbb9a62, 0.9);
                this.roomGraphics.fillRect(WIDTH - 14, 118, 8, 48);
            }
            if (!this.save.unlockedDoors.has("sanctum-door")) {
                this.roomGraphics.fillStyle(0xd4bf74, 0.9);
                this.roomGraphics.fillRect(196, HEIGHT - 14, 88, 8);
            }
        }
    }

    setMessage(text, duration = 2.2) {
        this.save.message = text;
        this.messageTimer = duration;
        hud.setMessage(text);
    }

    syncHud(inputLabel = padMemory.label) {
        hud.setArea(this.room.name);
        hud.setStats({
            health: `${this.save.hp} / ${this.save.maxHp}`,
            shards: `${this.save.shards} / 3`,
            keys: this.save.bigKey ? `${this.save.keys} + Dawn` : `${this.save.keys}`,
            rupees: `${this.save.rupees}`
        });
        hud.setInput(inputLabel);
        hud.setMessage(this.save.message);
    }

    obstacleList() {
        const blocks = [...this.room.obstacles];
        if (this.roomId === "bridge" && this.save.shards < 3 && !this.save.relic) {
            blocks.push(rect(194, 256, 92, 18));
        }
        if (this.roomId === "dungeonLocks" && !this.save.unlockedDoors.has("vault-door")) {
            blocks.push(rect(466, 118, 16, 48));
        }
        if (this.roomId === "dungeonLocks" && !this.save.unlockedDoors.has("sanctum-door")) {
            blocks.push(rect(196, 274, 88, 14));
        }
        return blocks;
    }

    readInput() {
        const pad = pollGamepad();
        let moveX = 0;
        let moveY = 0;

        if (this.keys.left.isDown || this.cursors.left.isDown) {
            moveX -= 1;
        }
        if (this.keys.right.isDown || this.cursors.right.isDown) {
            moveX += 1;
        }
        if (this.keys.up.isDown || this.cursors.up.isDown) {
            moveY -= 1;
        }
        if (this.keys.down.isDown || this.cursors.down.isDown) {
            moveY += 1;
        }

        if (Math.abs(pad.moveX) > Math.abs(moveX)) {
            moveX = pad.moveX;
        }
        if (Math.abs(pad.moveY) > Math.abs(moveY)) {
            moveY = pad.moveY;
        }

        const attack = Phaser.Input.Keyboard.JustDown(this.keys.attack) || pad.attackPressed;
        const interact = Phaser.Input.Keyboard.JustDown(this.keys.interact) || Phaser.Input.Keyboard.JustDown(this.keys.confirm) || pad.interactPressed;

        return {
            pad,
            moveX,
            moveY,
            attack,
            interact
        };
    }

    startAttack() {
        this.player.attackCooldown = 0.32;
        this.player.attackTimer = 0.18;
        this.player.attackHits = new Set();
        audio.attack();
    }

    attackHitbox() {
        const reach = 22;
        if (this.player.dir === "up") {
            return rect(this.player.x - 11, this.player.y - this.player.radius - reach, 22, reach);
        }
        if (this.player.dir === "down") {
            return rect(this.player.x - 11, this.player.y + this.player.radius, 22, reach);
        }
        if (this.player.dir === "left") {
            return rect(this.player.x - this.player.radius - reach, this.player.y - 11, reach, 22);
        }
        return rect(this.player.x + this.player.radius, this.player.y - 11, reach, 22);
    }

    spawnPickup(type, x, y, value = 1) {
        const texture = type === "heart" ? "heart" : type === "rupee" ? "rupee" : type === "shard" ? "shard" : type === "smallKey" ? "smallKey" : "bigKey";
        const sprite = this.add.image(x, y, texture).setDepth(7);
        this.pickups.push({ id: this.entityId++, type, x, y, radius: 10, value, bob: Phaser.Math.FloatBetween(0, TAU), sprite });
    }

    collectPickup(pickup) {
        if (pickup.type === "heart") {
            this.save.hp = Math.min(this.save.maxHp, this.save.hp + 2);
            this.setMessage("Health restored.", 1.4);
        } else if (pickup.type === "rupee") {
            this.save.rupees += pickup.value;
            this.setMessage(`Rupees ${this.save.rupees}.`, 1.2);
        } else if (pickup.type === "shard") {
            this.save.shards += 1;
            this.setMessage(`Sun Shard reclaimed. ${this.save.shards} of 3 restored.`, 3.4);
        } else if (pickup.type === "smallKey") {
            this.save.keys += pickup.value;
            this.setMessage(`Small key found. Keys ${this.save.keys}.`, 2.8);
        } else if (pickup.type === "bigKey") {
            this.save.bigKey = true;
            this.setMessage("The Dawn Key is yours. The sanctum seal can break.", 3.8);
        }

        audio.pickup();
        pickup.sprite.destroy();
        this.pickups = this.pickups.filter((item) => item.id !== pickup.id);
        this.syncHud();
    }

    openChest(chest) {
        if (chest.opened) {
            return;
        }

        chest.opened = true;
        this.save.openedChests.add(chest.id);
        chest.sprite.setFrame(1);
        audio.chest();

        if (chest.loot === "rupees") {
            this.spawnPickup("rupee", chest.x, chest.y - 14, 5);
            this.setMessage("A few rupees spill from the chest.", 2.4);
        } else if (chest.loot === "rupeesBig") {
            this.spawnPickup("rupee", chest.x - 8, chest.y - 12, 5);
            this.spawnPickup("rupee", chest.x + 8, chest.y - 12, 5);
            this.setMessage("A travel stash of rupees waits inside.", 2.4);
        } else if (chest.loot === "smallKey") {
            this.spawnPickup("smallKey", chest.x, chest.y - 14, 1);
        } else if (chest.loot === "bigKey") {
            this.spawnPickup("bigKey", chest.x, chest.y - 14, 1);
        } else if (chest.loot === "heartContainer") {
            this.save.maxHp += 2;
            this.save.hp = this.save.maxHp;
            this.setMessage("Heart vessel secured. Max health increases.", 3.2);
            audio.pickup();
        }

        this.syncHud();
    }

    talkToRowan() {
        if (this.save.shards < 3) {
            this.setMessage("Rowan: Gather the three Sun Shards. The grove, ruins, marsh, and watch all guard the road forward.", 5.5);
        } else if (!this.save.bigKey) {
            this.setMessage("Rowan: The bridge will answer now. Below it lies the vault and the Dawn Key.", 4.8);
        } else if (!this.save.relic) {
            this.setMessage("Rowan: Take the Dawn Key south through Lockwell. The Warden cannot hold the sanctum forever.", 5.2);
        } else {
            this.setMessage("Rowan: The valley breathes again. Carry that light back to the title when you are ready.", 5);
        }
    }

    interact() {
        for (const npc of this.npcs) {
            if (distance(this.player, npc) < 24) {
                this.talkToRowan();
                return;
            }
        }

        for (const chest of this.chests) {
            if (distance(this.player, chest) < 26) {
                this.openChest(chest);
                return;
            }
        }
    }

    damageEnemy(enemy, amount) {
        if (enemy.invuln > 0) {
            return;
        }

        enemy.hp -= amount;
        enemy.invuln = 0.18;
        enemy.flash = 0.2;
        const push = normalize(enemy.x - this.player.x, enemy.y - this.player.y);
        enemy.knockX += push.x * 140;
        enemy.knockY += push.y * 140;

        if (enemy.hp > 0) {
            return;
        }

        enemy.sprite.destroy();
        this.enemies = this.enemies.filter((entry) => entry.id !== enemy.id);

        if (enemy.shardId) {
            this.save.clearedCaptains.add(enemy.shardId);
            this.spawnPickup("shard", enemy.x, enemy.y - 8, 1);
            this.setMessage("A Sun Shard breaks free from the captain.", 3.4);
        } else if (this.roomId === "sanctum" && enemy.kind === "boss") {
            this.save.relic = true;
            this.setMessage("The Warden collapses. The Dawn Relic is restored.", 4.8);
            audio.victory();
            this.pendingVictory = this.time.delayedCall(2400, () => {
                this.scene.start("title", { victory: true, seconds: this.elapsedSeconds, rupees: this.save.rupees });
            });
        } else {
            const roll = Math.random();
            if (roll < 0.25) {
                this.spawnPickup("heart", enemy.x, enemy.y, 1);
            } else if (roll < 0.8) {
                this.spawnPickup("rupee", enemy.x, enemy.y, Math.random() < 0.2 ? 5 : 1);
            }
        }
    }

    damagePlayer(amount, sourceX, sourceY) {
        if (this.player.invuln > 0 || this.save.relic) {
            return;
        }

        this.save.hp = Math.max(0, this.save.hp - amount);
        this.player.invuln = 0.8;
        this.flash = 0.22;
        const push = normalize(this.player.x - sourceX, this.player.y - sourceY);
        this.player.knockX += push.x * 180;
        this.player.knockY += push.y * 180;
        audio.hurt();
        this.setMessage("You take a hit.", 1.2);
        this.syncHud();

        if (this.save.hp > 0) {
            return;
        }

        this.save.deaths += 1;
        this.scene.start("gameover", {
            shards: this.save.shards,
            rupees: this.save.rupees,
            seconds: this.elapsedSeconds
        });
    }

    fireProjectile(x, y, dx, dy, speed) {
        const direction = normalize(dx, dy);
        const sprite = this.add.image(x, y, "orb").setDepth(7);
        this.projectiles.push({
            id: this.entityId++,
            x,
            y,
            vx: direction.x * speed,
            vy: direction.y * speed,
            radius: 5,
            ttl: 2.6,
            sprite
        });
    }

    updateEnemies(dt) {
        const obstacles = this.obstacleList();

        for (const enemy of [...this.enemies]) {
            enemy.invuln = Math.max(0, enemy.invuln - dt);
            enemy.flash = Math.max(0, enemy.flash - dt);
            enemy.knockX *= Math.exp(-8 * dt);
            enemy.knockY *= Math.exp(-8 * dt);

            const dx = this.player.x - enemy.x;
            const dy = this.player.y - enemy.y;
            const dist = Math.hypot(dx, dy);

            if (enemy.kind === "slime" || enemy.kind === "captain") {
                enemy.aiTimer -= dt;
                if (dist < 120) {
                    const direction = normalize(dx, dy);
                    enemy.vx = direction.x * enemy.speed;
                    enemy.vy = direction.y * enemy.speed;
                } else if (enemy.aiTimer <= 0) {
                    const angle = Phaser.Math.FloatBetween(0, TAU);
                    enemy.vx = Math.cos(angle) * enemy.speed * 0.55;
                    enemy.vy = Math.sin(angle) * enemy.speed * 0.55;
                    enemy.aiTimer = Phaser.Math.FloatBetween(0.7, 1.6);
                }

                enemy.cooldown -= dt;
                if (enemy.kind === "captain" && dist < 80 && enemy.cooldown <= 0) {
                    const burst = normalize(dx, dy);
                    enemy.vx = burst.x * enemy.speed * 2.5;
                    enemy.vy = burst.y * enemy.speed * 2.5;
                    enemy.cooldown = 1.4;
                }
            }

            if (enemy.kind === "sentry") {
                enemy.vx = 0;
                enemy.vy = 0;
                enemy.shootTimer -= dt;
                if (enemy.shootTimer <= 0 && dist < 196) {
                    this.fireProjectile(enemy.x, enemy.y, dx, dy, 120);
                    enemy.shootTimer = 1.3;
                }
            }

            if (enemy.kind === "boss") {
                const direction = normalize(dx, dy);
                enemy.cooldown -= dt;
                enemy.shootTimer -= dt;
                enemy.dashTimer = Math.max(0, enemy.dashTimer - dt);
                if (enemy.cooldown <= 0) {
                    enemy.dashTimer = 0.6;
                    enemy.cooldown = 2.4;
                }
                if (enemy.dashTimer > 0) {
                    enemy.vx = direction.x * 168;
                    enemy.vy = direction.y * 168;
                } else {
                    enemy.vx = direction.x * enemy.speed;
                    enemy.vy = direction.y * enemy.speed;
                }
                if (enemy.shootTimer <= 0) {
                    for (let index = 0; index < 8; index += 1) {
                        const angle = (TAU / 8) * index + this.time.now * 0.002;
                        this.fireProjectile(enemy.x, enemy.y, Math.cos(angle), Math.sin(angle), 104);
                    }
                    enemy.shootTimer = 2;
                }
            }

            applyAxisCollision(enemy, enemy.vx * dt + enemy.knockX * dt, "x", obstacles);
            applyAxisCollision(enemy, enemy.vy * dt + enemy.knockY * dt, "y", obstacles);
            enemy.x = clamp(enemy.x, enemy.radius, WIDTH - enemy.radius);
            enemy.y = clamp(enemy.y, enemy.radius, HEIGHT - enemy.radius);
            enemy.sprite.setPosition(enemy.x, enemy.y);
            enemy.sprite.setTint(enemy.flash > 0 ? 0xfff3ce : 0xffffff);

            if (dist < enemy.radius + this.player.radius) {
                this.damagePlayer(enemy.touchDamage || 1, enemy.x, enemy.y);
            }
        }
    }

    updateProjectiles(dt) {
        const obstacles = this.obstacleList();
        for (const projectile of [...this.projectiles]) {
            projectile.ttl -= dt;
            projectile.x += projectile.vx * dt;
            projectile.y += projectile.vy * dt;
            projectile.sprite.setPosition(projectile.x, projectile.y);

            if (projectile.ttl <= 0 || projectile.x < -12 || projectile.x > WIDTH + 12 || projectile.y < -12 || projectile.y > HEIGHT + 12) {
                projectile.sprite.destroy();
                this.projectiles = this.projectiles.filter((item) => item.id !== projectile.id);
                continue;
            }

            if (obstacles.some((block) => overlapsCircleRect(projectile, block))) {
                projectile.sprite.destroy();
                this.projectiles = this.projectiles.filter((item) => item.id !== projectile.id);
                continue;
            }

            if (distance(this.player, projectile) < projectile.radius + this.player.radius) {
                projectile.sprite.destroy();
                this.projectiles = this.projectiles.filter((item) => item.id !== projectile.id);
                this.damagePlayer(1, projectile.x, projectile.y);
            }
        }
    }

    tryExit(direction) {
        const nextRoom = this.room.exits?.[direction];
        if (!nextRoom) {
            return false;
        }

        const lock = this.room.locks?.[direction];
        if (lock) {
            if (lock.type === "shards" && this.save.shards < lock.value) {
                this.setMessage(lock.message, 3.2);
                return false;
            }
            if (lock.type === "smallKey" && !this.save.unlockedDoors.has(lock.doorId)) {
                if (this.save.keys <= 0) {
                    this.setMessage(lock.message, 3.2);
                    return false;
                }
                this.save.keys -= 1;
                this.save.unlockedDoors.add(lock.doorId);
                this.drawRoom();
                this.setMessage("You turn the small key and unlock the vault path.", 3);
                audio.unlock();
            }
            if (lock.type === "bigKey" && !this.save.unlockedDoors.has(lock.doorId)) {
                if (!this.save.bigKey) {
                    this.setMessage(lock.message, 3.2);
                    return false;
                }
                this.save.unlockedDoors.add(lock.doorId);
                this.drawRoom();
                this.setMessage("The Dawn Key opens the sanctum seal.", 3.2);
                audio.unlock();
            }
        }

        const opposite = { west: "east", east: "west", north: "south", south: "north" };
        this.enterRoom(nextRoom, opposite[direction]);
        this.syncHud();
        return true;
    }

    updatePlayer(dt, input) {
        this.player.attackCooldown = Math.max(0, this.player.attackCooldown - dt);
        this.player.attackTimer = Math.max(0, this.player.attackTimer - dt);
        this.player.invuln = Math.max(0, this.player.invuln - dt);
        this.player.knockX *= Math.exp(-9 * dt);
        this.player.knockY *= Math.exp(-9 * dt);

        if (input.moveX < -0.2) {
            this.player.dir = "left";
        } else if (input.moveX > 0.2) {
            this.player.dir = "right";
        } else if (input.moveY < -0.2) {
            this.player.dir = "up";
        } else if (input.moveY > 0.2) {
            this.player.dir = "down";
        }

        const move = normalize(input.moveX, input.moveY);
        const speed = (Math.abs(input.moveX) > 0.05 || Math.abs(input.moveY) > 0.05) ? this.player.speed : 0;
        const obstacles = this.obstacleList();

        applyAxisCollision(this.player, move.x * speed * dt + this.player.knockX * dt, "x", obstacles);
        applyAxisCollision(this.player, move.y * speed * dt + this.player.knockY * dt, "y", obstacles);

        if (input.attack && this.player.attackCooldown <= 0) {
            this.startAttack();
        }

        if (input.interact) {
            this.interact();
        }

        if (this.player.attackTimer > 0) {
            const hitbox = this.attackHitbox();
            this.slash.setPosition(hitbox.x + hitbox.w / 2, hitbox.y + hitbox.h / 2).setSize(hitbox.w, hitbox.h).setVisible(true);
            for (const enemy of this.enemies) {
                if (this.player.attackHits.has(enemy.id)) {
                    continue;
                }
                if (overlapsCircleRect(enemy, hitbox)) {
                    this.player.attackHits.add(enemy.id);
                    this.damageEnemy(enemy, 1);
                }
            }
        } else {
            this.slash.setVisible(false);
        }

        if (this.player.x < -this.player.radius && !this.tryExit("west")) {
            this.player.x = this.player.radius;
        }
        if (this.player.x > WIDTH + this.player.radius && !this.tryExit("east")) {
            this.player.x = WIDTH - this.player.radius;
        }
        if (this.player.y < -this.player.radius && !this.tryExit("north")) {
            this.player.y = this.player.radius;
        }
        if (this.player.y > HEIGHT + this.player.radius && !this.tryExit("south")) {
            this.player.y = HEIGHT - this.player.radius;
        }

        if (!this.room.exits?.west) {
            this.player.x = Math.max(this.player.x, this.player.radius);
        }
        if (!this.room.exits?.east) {
            this.player.x = Math.min(this.player.x, WIDTH - this.player.radius);
        }
        if (!this.room.exits?.north) {
            this.player.y = Math.max(this.player.y, this.player.radius);
        }
        if (!this.room.exits?.south) {
            this.player.y = Math.min(this.player.y, HEIGHT - this.player.radius);
        }

        this.player.sprite.setPosition(this.player.x, this.player.y);
        if (speed > 0) {
            if (!this.player.sprite.anims.isPlaying || this.player.sprite.anims.currentAnim?.key !== "player-walk") {
                this.player.sprite.play("player-walk");
            }
        } else {
            this.player.sprite.stop();
            this.player.sprite.setFrame(0);
        }

        if (this.player.dir === "left") {
            this.player.sprite.setFlipX(true);
        } else if (this.player.dir === "right") {
            this.player.sprite.setFlipX(false);
        }

        for (const pickup of [...this.pickups]) {
            pickup.sprite.y = pickup.y + Math.sin(this.time.now * 0.004 + pickup.bob) * 2;
            if (distance(this.player, pickup) < this.player.radius + pickup.radius) {
                this.collectPickup(pickup);
            }
        }

        for (const chest of this.chests) {
            chest.sprite.setDepth(chest.y > this.player.y ? 11 : 6);
        }

        for (const npc of this.npcs) {
            npc.prompt?.destroy();
            if (distance(this.player, npc) < 28) {
                npc.prompt = this.add.text(npc.x, npc.y - 26, "E", {
                    fontFamily: "Outfit",
                    fontSize: "10px",
                    color: "#2f2617",
                    backgroundColor: "#fff2cd",
                    padding: { left: 4, right: 4, top: 1, bottom: 1 }
                }).setOrigin(0.5).setDepth(12);
            }
        }
    }

    update(time, delta) {
        const dt = Math.min(0.033, delta / 1000);
        const input = this.readInput();
        this.syncHud(input.pad.label);

        this.elapsedAccumulator += delta;
        while (this.elapsedAccumulator >= 1000) {
            this.elapsedAccumulator -= 1000;
            this.elapsedSeconds += 1;
        }

        if (this.messageTimer > 0) {
            this.messageTimer = Math.max(0, this.messageTimer - dt);
            if (this.messageTimer === 0) {
                this.save.message = this.room.ambience;
            }
        }

        this.updatePlayer(dt, input);
        this.updateEnemies(dt);
        this.updateProjectiles(dt);
        this.flash = Math.max(0, this.flash - dt);
        this.overlay.clear();
        if (this.flash > 0) {
            this.overlay.fillStyle(0xfff0d4, this.flash * 0.9);
            this.overlay.fillRect(0, 0, WIDTH, HEIGHT);
        }
    }
}