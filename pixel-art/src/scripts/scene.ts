/*
 * The scene on the home page: a small piece of Hack & Slash, with the sprites, the animations and the numbers of the
 * real game (github.com/brycebohling/Hack-Slash).
 *
 * It is drawn small, one canvas pixel for each pixel of the art, and CSS blows it up. Everything here is measured in
 * those art pixels. `--s` says how big one is on screen, and Page.astro keeps that a whole number of screen pixels, so
 * no pixel comes out wider than its neighbor.
 *
 * The pictures are in src/assets/scene. They are the files from the game, unchanged, except for `grass` and `stone` (cut
 * out of ground.png) and `eyes` and `birds` (cut out of the animated backgrounds). `desk`, `board` and `arcade` were made
 * for this page, in the colors of the game.
 */
import arcadeUrl from "../assets/scene/arcade.png?url";
import boardUrl from "../assets/scene/board.png?url";
import deskUrl from "../assets/scene/desk.png?url";
import swing1Url from "../assets/scene/Reaper-attack1.png?url";
import swing2Url from "../assets/scene/Reaper-attack2.png?url";
import swing3Url from "../assets/scene/Reaper-attack3.png?url";
import hurtUrl from "../assets/scene/Reaper-damaged.png?url";
import idleUrl from "../assets/scene/Reaper-idle.png?url";
import rollUrl from "../assets/scene/Reaper-roll.png?url";
import runUrl from "../assets/scene/Reaper-run.png?url";
import fallUrl from "../assets/scene/fall.png?url";
import jumpUrl from "../assets/scene/jump.png?url";
import redSwingUrl from "../assets/scene/red-boy-attack.png?url";
import redHurtUrl from "../assets/scene/red-boy-damaged.png?url";
import closeUrl from "../assets/scene/BGClose.png?url";
import midUrl from "../assets/scene/BGMid.png?url";
import farUrl from "../assets/scene/BGFar.png?url";
import birdsUrl from "../assets/scene/birds.png?url";
import eyesUrl from "../assets/scene/eyes.png?url";
import portalUrl from "../assets/scene/BossPortal.png?url";
import leafUrl from "../assets/scene/TreeLeaf.png?url";
import bushUrl from "../assets/scene/bush.png?url";
import grassUrl from "../assets/scene/grass.png?url";
import stoneUrl from "../assets/scene/stone.png?url";
import treeUrl from "../assets/scene/tree.png?url";

const TILE = 16;
/** One row of grass and one of stone. */
const GROUND = 2 * TILE;
/** Feet stand a little way into the grass. */
const FEET = 3;
/** The row of the background pictures that lies on top of the ground. */
const HORIZON = 408;
const SKY = "#248e46";
const CANOPY = "#074c1d";

// The numbers of the game, times 16: there, one unit is 16 pixels.
const WALK = 150;
const JUMP = 272;
const GRAVITY = 628;
/** How fast the hero moves while the scythe swings. */
const LUNGE = 16;
/** How far apart the two can be for the scythe to hit, and for the axe. */
const REACH = 54;
const AXE_REACH = 46;
const RED_WALK = 40;
const RED_STOPS = 40;

/** A row of pictures out of one sheet, and how to play it. */
interface Clip {
    sheet: HTMLImageElement;
    /** The size of one picture. */
    wide: number;
    high: number;
    /** The pixel that stands on the spot: the middle of the body, and the feet. */
    middle: number;
    foot: number;
    frames: number[];
    fps: number;
}

interface Place {
    link: HTMLAnchorElement;
    picture: HTMLImageElement;
    x: number;
}

interface Plant {
    clip: Clip;
    leaves: boolean;
    x: number;
    /** Seconds since it was hit. */
    shaken: number;
}

const load = async (src: string): Promise<HTMLImageElement> => {
    const image = new Image();
    image.src = src;
    await image.decode();
    return image;
};

const newCanvas = (width: number, height: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return { canvas, ctx: canvas.getContext("2d")! };
};

const frameAt = ({ frames, fps }: Clip, time: number, loop: boolean) => {
    const n = Math.floor(time * fps);
    return frames[loop ? n % frames.length : Math.min(n, frames.length - 1)];
};

const lasts = ({ frames, fps }: Clip) => frames.length / fps;

/** The portal, turning: every color takes the place of the next one. */
function turning(portal: HTMLImageElement): HTMLCanvasElement[] {
    const colors = [0x0054cb, 0x002ecb, 0x3600cb, 0x7300cb, 0x9200cb, 0xb000cb];
    return colors.map((_, turn) => {
        const { canvas, ctx } = newCanvas(portal.width, portal.height);
        ctx.drawImage(portal, 0, 0);
        const picture = ctx.getImageData(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < picture.data.length; i += 4) {
            const [r, g, b] = picture.data.subarray(i, i + 3);
            const at = colors.indexOf((r << 16) | (g << 8) | b);
            if (at < 0) continue;
            const color = colors[(at + turn) % colors.length];
            picture.data[i] = color >> 16;
            picture.data[i + 1] = (color >> 8) & 255;
            picture.data[i + 2] = color & 255;
        }
        ctx.putImageData(picture, 0, 0);
        return canvas;
    });
}

/** The two animals in the background. `at` is when each picture shows, in seconds. */
const EYES = { x: 166, y: 331, wide: 14, high: 10, columns: 8, at: [0, 0.08, 4.03, 4.07, 4.1, 6, 6.08], show: [0, 5, 3, 4, 5, 6, 7] };
const BIRDS = {
    x: 198,
    y: 159,
    wide: 246,
    high: 218,
    columns: 6,
    at: [
        0, 0.17, 2.5, 2.67, 2.83, 3, 5, 5.03, 5.07, 5.1, 5.13, 5.17, 5.2, 5.23, 5.32, 5.37, 5.42, 5.47, 5.52, 5.57, 5.62, 5.67, 5.72, 5.77,
        5.82, 5.87, 5.92, 5.97, 6.02,
    ],
    show: Array.from({ length: 29 }, (_, i) => i),
};
type Animal = typeof EYES;

export async function startScene(section: HTMLElement): Promise<void> {
    const canvas = section.querySelector("canvas")!;
    const ctx = canvas.getContext("2d")!;
    const [idle, run, roll, jumping, falling, hurt, swing1, swing2, swing3, redHurt, redSwing] = await Promise.all(
        [idleUrl, runUrl, rollUrl, jumpUrl, fallUrl, hurtUrl, swing1Url, swing2Url, swing3Url, redHurtUrl, redSwingUrl].map(load),
    );
    const [far, mid, close, eyes, birds, portal, leaf, bush, tree, grass, stone] = await Promise.all(
        [farUrl, midUrl, closeUrl, eyesUrl, birdsUrl, portalUrl, leafUrl, bushUrl, treeUrl, grassUrl, stoneUrl].map(load),
    );

    const [desk, board, arcade] = await Promise.all([deskUrl, boardUrl, arcadeUrl].map(load));

    const hero = (sheet: HTMLImageElement, frames: number[], fps: number): Clip => ({
        sheet,
        wide: 106,
        high: 78,
        middle: 39,
        foot: 78,
        frames,
        fps,
    });
    const HERO = {
        idle: hero(idle, [0, 1, 2, 3], 6),
        run: hero(run, [0, 1, 2, 3], 12),
        duck: hero(roll, [0, 1], 18),
        roll: hero(roll, [2, 3, 4, 5], 18),
        jump: hero(jumping, [0], 1),
        fall: hero(falling, [0], 1),
        hurt: hero(hurt, [1], 1),
    };
    /** The three swings of the scythe, and the moment each one hits. */
    const SWINGS = [
        { clip: hero(swing1, [1, 2, 3, 4, 5, 6, 7, 8, 9], 20), hits: 0.15 },
        { clip: hero(swing2, [1, 2, 3, 4, 5, 6, 7, 8], 20), hits: 0.1 },
        { clip: hero(swing3, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 20), hits: 0.2 },
    ];
    const red = (sheet: HTMLImageElement, frames: number[]): Clip => ({
        sheet,
        wide: 64,
        high: 64,
        middle: 24,
        foot: 64,
        frames,
        fps: 10,
    });
    const RED = { walk: red(redHurt, [0]), hurt: red(redHurt, [1]), swing: red(redSwing, [1, 2, 3, 4, 5, 6]) };
    const AXE_HITS = 0.4;
    const TREE: Clip = { sheet: tree, wide: 139, high: 144, middle: 67, foot: 134, frames: [1, 2, 3, 4, 5, 6, 7, 8, 0], fps: 25 };
    const BUSH: Clip = { sheet: bush, wide: 142, high: 150, middle: 71, foot: 96, frames: [1, 2, 3, 4, 5, 6, 7, 8, 9, 0], fps: 20 };
    const portals = turning(portal);

    const pictures: Record<string, HTMLImageElement> = { desk, board, arcade };
    const places: Place[] = [...section.querySelectorAll<HTMLAnchorElement>("nav a")].map((link) => ({
        link,
        picture: pictures[link.dataset.prop!],
        x: 0,
    }));
    const calm = matchMedia("(prefers-reduced-motion: reduce)");

    let width = 0;
    let height = 0;
    let scale = 3;
    let floor = 0;
    let clock = 0;
    /** Where the background pictures start. */
    let left = 0;
    let top = 0;
    let layers = { far: newCanvas(1, 1), mid: newCanvas(1, 1), near: newCanvas(1, 1) };
    let plants: Plant[] = [];
    let ready = false;

    const me = {
        x: 0,
        up: 0,
        rise: 0,
        faces: 1,
        moves: false,
        /** Seconds in the pose he is in. */
        pose: 0,
        rolls: 0,
        /** Which swing he is in, or -1. */
        swing: -1,
        since: 0,
        struck: false,
        again: false,
        last: 0,
        ended: -9,
        /** Hit: a white flash first, then he is gone, then he comes back out of a portal. */
        flash: 0,
        gone: 0,
        safe: 0,
    };
    /** Opens where he comes back. `since` is how long ago. */
    const door = { x: 0, since: 9 };
    const DOOR_OPENS = 0.2;
    const DOOR_CLOSES = 1.4;
    const foe = { x: 0, faces: -1, alive: true, swings: false, since: 0, struck: false, rest: 0, steps: 0, flash: 0, back: 0 };
    let kills = 0;
    let bits: { x: number; y: number; vx: number; vy: number; size: number; left: number; color: string }[] = [];
    let falls: { x: number; y: number; beat: number }[] = [];
    let nextLeaf = 2;
    const held = new Set<string>();
    /** Someone took the controls. Until then the hero waits, and deals with visitors by himself. */
    let playing = false;
    let walkTo: { x: number; then?: () => void; speed: number } | null = null;

    // The forest --------------------------------------------------------------

    const paintLayer = (picture: HTMLImageElement) => {
        const layer = newCanvas(width, height);
        for (let x = ((left % picture.width) - picture.width) % picture.width; x < width; x += picture.width) {
            layer.ctx.drawImage(picture, x, top);
        }
        return layer;
    };

    const paintForest = () => {
        left = Math.round((width - far.width) / 2);
        top = height - GROUND - HORIZON;
        layers = { far: paintLayer(far), mid: paintLayer(mid), near: paintLayer(close) };
        const { ctx: near } = layers.near;
        if (top > 0) {
            near.fillStyle = CANOPY;
            near.fillRect(0, 0, width, top + 24);
        }
        for (let x = 0; x < width; x += TILE) {
            near.drawImage(grass, x, height - GROUND);
            near.drawImage(stone, x, height - TILE);
        }
        for (const animal of animals) animal.shown = -1;
    };

    const animals = [
        { ...(BIRDS as Animal), sheet: birds, layer: "mid" as const, starts: 3, every: 27, shown: -1 },
        { ...EYES, sheet: eyes, layer: "far" as const, starts: 16, every: 27, shown: -1 },
    ];

    const drawAnimals = () => {
        for (const animal of animals) {
            const time = (clock - animal.starts) % animal.every;
            const now = calm.matches || time < 0 ? -1 : animal.at.findLastIndex((at) => at <= time);
            const frame = now < 0 ? animal.show.at(-1)! : animal.show[now];
            if (frame === animal.shown) continue;
            animal.shown = frame;
            const { x, y, wide, high, columns, sheet } = animal;
            const layer = layers[animal.layer].ctx;
            layer.clearRect(left + x, top + y, wide, high);
            const from = [(frame % columns) * wide, Math.floor(frame / columns) * high];
            layer.drawImage(sheet, from[0], from[1], wide, high, left + x, top + y, wide, high);
        }
    };

    const measure = () => {
        const old = width;
        scale = Number(getComputedStyle(section).getPropertyValue("--s")) || 3;
        const box = section.getBoundingClientRect();
        width = Math.ceil(box.width / scale - 0.01);
        height = Math.ceil(box.height / scale - 0.01);
        floor = height - GROUND + FEET;
        canvas.width = width;
        canvas.height = height;
        canvas.style.width = `${width * scale}px`;
        canvas.style.height = `${height * scale}px`;
        for (const place of places) {
            const sign = place.link.getBoundingClientRect();
            place.x = Math.round((sign.left + sign.width / 2 - box.left) / scale);
        }
        const small = width < 300;
        const spots: [Clip, number][] = [
            [TREE, 0.665],
            [BUSH, 0.29],
            [BUSH, 0.755],
            [BUSH, 0.985],
        ];
        plants = (small ? [] : spots).map(([clip, at]) => ({ clip, leaves: clip === TREE, x: Math.round(width * at), shaken: 9 }));
        if (old) {
            me.x *= width / old;
            foe.x *= width / old;
        } else {
            me.x = width * (small ? 0.69 : 0.56);
            foe.x = width + 30;
        }
        paintForest();
        ctx.imageSmoothingEnabled = false;
    };

    // What happens ------------------------------------------------------------

    const start = (swing: number) => {
        me.swing = swing;
        me.since = 0;
        me.struck = false;
        me.again = false;
    };

    /** Like in the game, the next swing follows when you press again quickly. */
    const slash = () => {
        if (me.flash > 0 || me.gone > 0) return;
        if (me.swing >= 0) me.again = true;
        else start(clock - me.ended < 0.4 ? (me.last + 1) % SWINGS.length : 0);
    };

    const jump = () => {
        if (me.up <= 0 && me.flash <= 0 && me.gone <= 0) me.rise = JUMP;
    };

    /** Squares in colors from `dark` to `light`, the way everyone in the game goes. */
    const burst = (x: number, high: number, dark: number[], light: number[], count = 34) => {
        for (let i = 0; i < count; i += 1) {
            const mix = Math.random();
            bits.push({
                x: x + (Math.random() - 0.5) * 22,
                y: floor - high * Math.random(),
                vx: (Math.random() - 0.5) * 130,
                vy: -30 - Math.random() * 130,
                size: 2 + Math.round(Math.random()),
                left: 0.6 + Math.random() * 1.6,
                color: `rgb(${dark.map((value, j) => Math.round(value + (light[j] - value) * mix)).join(" ")})`,
            });
        }
    };

    const shake = (plant: Plant) => {
        plant.shaken = 0;
        if (!plant.leaves) return burst(plant.x, 40, [37, 86, 46], [117, 217, 83], 9);
        for (let i = 0; i < 5; i += 1) falls.push({ x: plant.x + (Math.random() - 0.5) * 84, y: floor - 80 - Math.random() * 30, beat: Math.random() * 6 });
    };

    /** A portal like the one to the boss opens, away from trouble. */
    const openDoor = () => {
        const spots = [0.29, 0.56].map((at) => width * at);
        door.x = Math.round(spots.reduce((best, x) => (Math.abs(x - foe.x) > Math.abs(best - foe.x) ? x : best)));
        door.since = 0;
    };

    const comeBack = () => {
        me.x = door.x;
        me.up = 1;
        me.rise = 130;
        me.faces = Math.sign(foe.x - me.x) || 1;
        me.safe = 1.2;
        me.swing = -1;
        me.rolls = 0;
        walkTo = null;
        burst(door.x, 40, [0, 84, 203], [176, 0, 203], 18);
    };

    const moveHero = (dt: number) => {
        door.since += dt;
        if (me.flash > 0) {
            me.flash -= dt;
            if (me.flash <= 0) {
                me.gone = 1.3;
                burst(me.x, 46, [41, 0, 0], [0, 40, 255]);
            }
            return;
        }
        if (me.gone > 0) {
            const opens = me.gone > 0.5;
            me.gone -= dt;
            if (opens && me.gone <= 0.5) openDoor();
            if (me.gone <= 0) comeBack();
            return;
        }
        me.safe -= dt;

        let move = 0;
        if (me.swing >= 0 && me.up <= 0) {
            move = me.faces * LUNGE;
        } else if (walkTo) {
            const away = walkTo.x - me.x;
            if (Math.abs(away) <= walkTo.speed * dt) {
                me.x = walkTo.x;
                const { then } = walkTo;
                walkTo = null;
                then?.();
            } else {
                move = Math.sign(away) * walkTo.speed;
            }
        } else {
            move = ((held.has("right") ? 1 : 0) - (held.has("left") ? 1 : 0)) * WALK;
        }
        const moves = me.swing < 0 && move !== 0;
        me.pose = moves === me.moves ? me.pose + dt : 0;
        me.moves = moves;
        me.rolls = moves && walkTo && walkTo.speed > WALK * 1.5 ? me.rolls + dt : 0;
        if (moves) me.faces = Math.sign(move);
        me.x = Math.min(width - 14, Math.max(14, me.x + move * dt));

        if (me.rise !== 0 || me.up > 0) {
            me.up += me.rise * dt;
            me.rise -= GRAVITY * dt;
            if (me.up <= 0) {
                me.up = 0;
                me.rise = 0;
            }
        }

        if (me.swing < 0) return;
        const { clip, hits } = SWINGS[me.swing];
        me.since += dt;
        if (me.since >= hits && !me.struck) {
            me.struck = true;
            for (const plant of plants) if (Math.abs(plant.x - me.x - me.faces * 24) < 30) shake(plant);
        }
        // The blade cuts for as long as its white trail shows.
        if (me.since >= hits && me.since < hits + 0.12 && foe.alive && foe.flash <= 0 && me.up < 44) {
            const ahead = (foe.x - me.x) * me.faces;
            if (ahead > -14 && ahead < REACH) foe.flash = 0.1;
        }
        if (me.since >= lasts(clip)) {
            me.last = me.swing;
            me.ended = clock;
            me.swing = -1;
            if (me.again) {
                if (held.has("right") !== held.has("left")) me.faces = held.has("right") ? 1 : -1;
                start((me.last + 1) % SWINGS.length);
            }
        }
    };

    const moveFoe = (dt: number) => {
        if (!foe.alive) {
            foe.back -= dt;
            if (foe.back > 0) return;
            Object.assign(foe, { alive: true, swings: false, rest: 0.3, x: me.x > width / 2 ? -30 : width + 30 });
        }
        if (foe.flash > 0) {
            foe.flash -= dt;
            if (foe.flash <= 0) {
                foe.alive = false;
                foe.back = playing ? 3 : 7;
                kills += 1;
                burst(foe.x, 28, [41, 0, 0], [195, 30, 30]);
            }
            return;
        }
        const there = me.gone <= 0 && me.flash <= 0;
        const away = me.x - foe.x;
        if (foe.swings) {
            foe.since += dt;
            if (foe.since >= AXE_HITS && !foe.struck) {
                foe.struck = true;
                const ahead = away * foe.faces;
                // Rolling, he can't be hit. That is what rolling is for.
                if (there && me.safe <= 0 && me.rolls <= 0 && ahead > -12 && ahead < AXE_REACH && me.up < 26) {
                    me.flash = 0.12;
                    me.swing = -1;
                }
            }
            if (foe.since >= lasts(RED.swing)) {
                foe.swings = false;
                foe.rest = 0.5;
            }
            return;
        }
        foe.rest -= dt;
        if (!there) return;
        foe.faces = Math.sign(away) || 1;
        if (Math.abs(away) > RED_STOPS) {
            foe.x += foe.faces * RED_WALK * dt;
            foe.steps += dt;
        } else if (foe.rest <= 0) {
            Object.assign(foe, { swings: true, since: 0, struck: false });
        }
        // Without anyone at the keys, or while he walks to where someone clicked, the hero looks after himself.
        if (Math.abs(away) < REACH - 4 && me.swing < 0 && me.rolls <= 0 && (!playing || walkTo)) {
            me.faces = -foe.faces;
            start(kills % SWINGS.length);
        }
    };

    const step = (dt: number) => {
        clock += dt;
        moveHero(dt);
        moveFoe(dt);

        for (const bit of bits) {
            bit.left -= dt;
            if (bit.y >= floor - bit.size) continue;
            bit.x += bit.vx * dt;
            bit.vy += GRAVITY * dt;
            bit.y = Math.min(floor - bit.size, bit.y + bit.vy * dt);
        }
        bits = bits.filter((bit) => bit.left > 0);

        nextLeaf -= dt;
        if (nextLeaf <= 0) {
            nextLeaf = 3 + Math.random() * 4;
            const from = plants.find((plant) => plant.leaves);
            if (from) falls.push({ x: from.x + (Math.random() - 0.5) * 84, y: floor - 84, beat: Math.random() * 6 });
        }
        for (const one of falls) one.y += 20 * dt;
        falls = falls.filter((one) => one.y < floor);

        for (const plant of plants) plant.shaken += dt;
        for (const { link, picture, x } of places) {
            link.classList.toggle("near", playing && me.gone <= 0 && Math.abs(me.x - x) < picture.width / 2 + 6);
        }
    };

    // What it looks like --------------------------------------------------------

    const show = (clip: Clip, frame: number, x: number, bottom: number, faces = 1) => {
        const { sheet, wide, high, middle, foot } = clip;
        const columns = Math.floor(sheet.width / wide);
        ctx.setTransform(faces, 0, 0, 1, Math.round(x), Math.round(bottom));
        ctx.drawImage(sheet, (frame % columns) * wide, Math.floor(frame / columns) * high, wide, high, -middle, -foot, wide, high);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
    };

    /** What is on the two screens. */
    const drawScreens = ({ picture, x: middle }: Place) => {
        const from = middle - Math.floor(picture.width / 2);
        const above = floor - picture.height;
        if (picture === desk) {
            // Code that writes itself: how far each line is indented, how long it is, and its color.
            const lines: [number, number, string][] = [
                [0, 14, "#3d6ed8"],
                [3, 19, "#ffffff"],
                [3, 12, "#4cb529"],
                [6, 16, "#ffb600"],
                [6, 9, "#ffffff"],
                [3, 5, "#3d6ed8"],
            ];
            let letters = calm.matches ? 99 : (clock * 9) % 110;
            lines.forEach(([indent, long, color], i) => {
                ctx.fillStyle = color;
                ctx.fillRect(from + 23 + indent, above + 4 + i * 3, Math.max(0, Math.min(long, Math.floor(letters))), 1);
                letters -= long;
            });
        } else if (picture === arcade) {
            // A game of Pong.
            const bounce = (time: number, span: number) => span - Math.abs((time % (2 * span)) - span);
            const x = Math.round(bounce(clock * 15 + 9, 19));
            const y = Math.round(bounce(clock * 11 + 3, 19));
            ctx.fillStyle = "#5b5b5b";
            for (let i = 0; i < 6; i += 1) ctx.fillRect(from + 23, above + 20 + i * 4, 1, 2);
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(from + 11, above + 19 + Math.min(15, Math.max(1, y - 2)), 1, 6);
            ctx.fillRect(from + 34, above + 19 + Math.min(15, Math.max(1, y - 3)), 1, 6);
            ctx.fillRect(from + 13 + x, above + 20 + y, 2, 2);
        }
    };

    const drawDoor = () => {
        if (door.since >= DOOR_CLOSES) return;
        // It opens from the middle, one column after the other.
        const open = Math.min(1, door.since / DOOR_OPENS, (DOOR_CLOSES - door.since) / DOOR_OPENS);
        const half = Math.ceil(open * 15);
        const turned = portals[Math.floor(clock * 12) % portals.length];
        ctx.drawImage(turned, 15 - half, 0, 2 * half + 1, 41, door.x - half, floor - 44, 2 * half + 1, 41);
    };

    const drawHero = () => {
        if (me.gone > 0) return;
        let clip = me.moves ? HERO.run : HERO.idle;
        let time = me.pose;
        if (me.flash > 0) clip = HERO.hurt;
        else if (me.swing >= 0) [clip, time] = [SWINGS[me.swing].clip, me.since];
        else if (me.rolls > 0) [clip, time] = me.rolls < lasts(HERO.duck) ? [HERO.duck, me.rolls] : [HERO.roll, me.rolls];
        else if (me.up > 0) clip = me.rise > 0 ? HERO.jump : HERO.fall;
        show(clip, frameAt(clip, calm.matches ? 0 : time, me.swing < 0), me.x, floor - me.up, me.faces);
    };

    const drawFoe = () => {
        if (!foe.alive) return;
        if (foe.flash > 0) show(RED.hurt, 1, foe.x, floor, foe.faces);
        else if (foe.swings) show(RED.swing, frameAt(RED.swing, foe.since, false), foe.x, floor, foe.faces);
        else show(RED.walk, 0, foe.x, floor - (Math.sin(foe.steps * 12) > 0.4 ? 1 : 0), foe.faces);
    };

    const draw = () => {
        drawAnimals();
        ctx.fillStyle = SKY;
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(layers.far.canvas, 0, 0);
        ctx.drawImage(layers.mid.canvas, 0, 0);
        ctx.drawImage(layers.near.canvas, 0, 0);
        for (const { clip, x, shaken } of plants) show(clip, frameAt(clip, shaken, false), x, floor);
        for (const place of places) {
            ctx.drawImage(place.picture, place.x - Math.floor(place.picture.width / 2), floor - place.picture.height);
            drawScreens(place);
        }
        drawDoor();
        drawFoe();
        drawHero();
        for (const { x, y, beat } of falls) {
            ctx.drawImage(leaf, 16, 13, 8, 10, Math.round(x + Math.sin(clock * 2 + beat) * 5), Math.round(y - 10), 8, 10);
        }
        for (const { x, y, size, color } of bits) {
            ctx.fillStyle = color;
            ctx.fillRect(Math.round(x), Math.round(y), size, size);
        }
    };

    // Only move while someone can see it.
    let visible = false;
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
        // The first frame can be stamped a little before the moment it was asked for.
        step(Math.min(0.05, Math.max(0, now - last) / 1000));
        last = now;
        draw();
        frame = requestAnimationFrame(tick);
    };
    const wake = () => {
        cancelAnimationFrame(frame);
        if (calm.matches) {
            // Nobody walks. Everyone stands where they belong.
            foe.x = -100;
            draw();
        } else if (visible && !document.hidden) {
            last = performance.now();
            frame = requestAnimationFrame(tick);
        }
    };

    const fit = () => {
        measure();
        draw();
        if (!ready) section.classList.add("ready");
        ready = true;
    };
    fit();
    new ResizeObserver(fit).observe(section);
    new IntersectionObserver(
        ([entry]) => {
            visible = entry.intersectionRatio > 0.25;
            if (!visible) {
                playing = false;
                held.clear();
            }
            wake();
        },
        { threshold: [0.25] },
    ).observe(section);
    document.addEventListener("visibilitychange", wake);
    calm.addEventListener("change", wake);

    // Coming back with the Back button finds the page as it was left: at the sign.
    addEventListener("pageshow", (event) => {
        if (event.persisted) walkTo = null;
    });

    // Controls ------------------------------------------------------------------

    const keys: Record<string, string> = {
        ArrowLeft: "left",
        KeyA: "left",
        ArrowRight: "right",
        KeyD: "right",
        ArrowUp: "jump",
        KeyW: "jump",
        Space: "slash",
        KeyX: "slash",
    };

    addEventListener("keydown", (event) => {
        if (!visible || calm.matches || event.metaKey || event.ctrlKey || event.altKey) return;
        const free = document.activeElement === document.body || document.activeElement === null;
        if (event.code === "Enter" && free && playing) {
            places.find(({ link }) => link.classList.contains("near"))?.link.click();
            return;
        }
        const action = keys[event.code];
        if (!action) return;
        if (action === "left" || action === "right") {
            playing = true;
            walkTo = null;
            held.add(action);
        } else if (playing && free) {
            // Space and Up scroll the page for everyone who isn't playing.
            event.preventDefault();
            if (!event.repeat) (action === "jump" ? jump : slash)();
        } else if (action === "jump" && scrollY === 0) {
            jump();
        }
    });
    addEventListener("keyup", (event) => held.delete(keys[event.code]));
    addEventListener("blur", () => held.clear());

    for (const place of places) {
        place.link.addEventListener("click", (event) => {
            const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
            if (!plain || calm.matches || !visible || me.gone > 0 || me.flash > 0) return;
            event.preventDefault();
            let gone = false;
            const go = () => {
                if (!gone) location.href = place.link.href;
                gone = true;
            };
            // He rolls there. However far it is, nobody waits longer than about half a second for a page.
            me.swing = -1;
            walkTo = { x: place.x, speed: Math.max(WALK * 2, Math.abs(place.x - me.x) / 0.5), then: go };
            setTimeout(go, 800);
        });
    }

    canvas.addEventListener("click", (event) => {
        if (calm.matches) return;
        playing = true;
        // Fingers have no space bar: with the red one close by, a tap is a slash.
        if (foe.alive && Math.abs(foe.x - me.x) < REACH + 10) {
            if (me.swing < 0) me.faces = Math.sign(foe.x - me.x) || 1;
            slash();
        } else {
            me.again = false;
            walkTo = { x: (event.clientX - canvas.getBoundingClientRect().left) / scale, speed: WALK };
        }
    });
}
