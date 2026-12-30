/** Every slider, in panel order. A product shows only the keys its preset file declares. */
type Control = [key: string, folder: string, label: string, min: number, max: number, step: number, rebuild?: 1]
const CONTROLS = [
    ['width', 'Lettering', 'Letter width', 0.7, 2, 0.01, 1],
    ['gap', 'Lettering', 'Letter spacing', -2, 1, 0.01, 1],
    ['space', 'Lettering', 'Word spacing', -1, 2.5, 0.01, 1],
    ['weight', 'Lettering', 'Stroke weight', 0.6, 2.5, 0.01, 1],
    ['slant', 'Lettering', 'Slant', -0.4, 0.4, 0.005, 1],
    ['tall', 'Lettering', 'Tall stems', 0.6, 1.6, 0.01, 1],
    ['loose', 'Lettering', 'Looseness', 0, 2, 0.01, 1],
    ['flourish', 'Lettering', 'Hairline sweeps', 0, 1, 0.01, 1],
    ['seed', 'Lettering', 'Writing', 1, 999, 1, 1],

    ['size', 'Artwork', 'Width (cm)', 1, 70, 0.1, 1],
    ['high', 'Artwork', 'Height (cm)', 0.5, 70, 0.1, 1],
    ['artx', 'Artwork', 'Across (cm)', -20, 20, 0.1, 1],
    ['arty', 'Artwork', 'Up (cm)', -30, 30, 0.1, 1],
    ['arta', 'Artwork', 'Angle', -180, 180, 1, 1],
    ['phrases', 'Artwork', 'Names on outer ring', 1, 10, 1, 1],
    ['rings', 'Artwork', 'Rings', 1, 20, 1, 1],
    ['pitch', 'Artwork', 'Ring or line spacing', 1.5, 10, 0.05, 1],
    ['shrink', 'Artwork', 'Letters shrink inward', 0.6, 1.05, 0.005, 1],
    ['hole', 'Artwork', 'Centre hole', 0, 0.7, 0.005, 1],
    ['turn', 'Artwork', 'Turn each ring', 0, 120, 0.5, 1],
    ['shift', 'Artwork', 'Shift each ring', 0, 0.08, 0.001, 1],
    ['shiftDir', 'Artwork', 'Shift direction', 0, 360, 1, 1],
    ['shiftStep', 'Artwork', 'Shift direction step', 0, 180, 1, 1],
    ['bend', 'Artwork', 'Wrap letters to ring', 0, 1, 0.01, 1],
    ['depth', 'Artwork', 'Layer gap', 0, 0.25, 0.001, 1],
    ['dim', 'Artwork', 'Inner rings darker', 0.5, 1, 0.005, 1],

    ['shade', 'Thread', 'Brightness', 0.002, 0.8, 0.001, 1],
    ['sheen', 'Thread', 'Sheen', 0, 0.6, 0.005],
    ['gloss', 'Thread', 'Sheen tightness', 2, 120, 1],
    ['relief', 'Thread', 'Relief', 0, 3, 0.01],
    ['thread', 'Thread', 'Thickness (mm)', 0.1, 1.5, 0.01, 1],
    ['bold', 'Thread', 'Least thickness on screen', 0, 10, 0.1],
    ['fray', 'Thread', 'Uneven edges', 0, 1.5, 0.01],
    ['vary', 'Thread', 'Variation', 0, 1.5, 0.01],
    ['twist', 'Thread', 'Twist', 0, 0.6, 0.01],
    ['shadow', 'Thread', 'Shadow', 0, 1, 0.01],
    ['reach', 'Thread', 'Shadow reach (cm)', 0, 1, 0.005],

    ['cloth', 'Cloth', 'Brightness', 0.001, 0.3, 0.001],
    ['fuzz', 'Cloth', 'Soft edge light', 0, 0.3, 0.001],
    ['weave', 'Cloth', 'Weave', 0, 2, 0.01],
    ['loft', 'Cloth', 'Thickness', 0, 3, 0.01],
    ['folds', 'Cloth', 'Folds', 0, 3, 0.01],
    ['foldSeed', 'Cloth', 'Fold pattern', 1, 99, 1, 1],
    ['ground', 'Cloth', 'Background brightness', 0, 0.4, 0.001],
    ['contact', 'Cloth', 'Shadow on background', 0, 1, 0.01],

    ['exposure', 'Light', 'Overall brightness', 0.1, 6, 0.01],
    ['key', 'Light', 'Lamp', 0, 6, 0.01],
    ['amb', 'Light', 'Light in the room', 0, 1.5, 0.01],
    ['lx', 'Light', 'Lamp across', -1.5, 1.5, 0.01],
    ['ly', 'Light', 'Lamp up', -1.5, 1.5, 0.01],
    ['lz', 'Light', 'Lamp height', 0.02, 5, 0.01],
    ['soft', 'Light', 'Softness', 0, 1, 0.01],
    ['near', 'Light', 'Fades with distance', 0, 1, 0.01],
    ['swing', 'Light', 'Follows the cursor', 0, 1, 0.01],
    ['lag', 'Light', 'Follows slowly (s)', 0.02, 1.5, 0.01],

    ['frame', 'Camera', 'Frame (cm)', 2, 140, 0.1],
    ['panx', 'Camera', 'Pan across (cm)', -40, 40, 0.1],
    ['pany', 'Camera', 'Pan up (cm)', -50, 50, 0.1],
    ['yaw', 'Camera', 'Turn', -45, 45, 0.5],
    ['pitch3d', 'Camera', 'Tilt', -45, 45, 0.5],
    ['roll', 'Camera', 'Roll', -180, 180, 1],

    ['fade', 'Page', 'Visibility', 0, 1, 0.01],
    ['wide', 'Page', 'Circle size', 40, 320, 1],
    ['cx', 'Page', 'Circle across', -20, 120, 0.5],
    ['cy', 'Page', 'Circle down', -20, 120, 0.5],
    ['mwide', 'Page', 'Phone: circle size', 40, 320, 1],
    ['mcx', 'Page', 'Phone: circle across', -20, 120, 0.5],
    ['mcy', 'Page', 'Phone: circle down', -20, 120, 0.5],
    ['spin', 'Page', 'Spin', -0.2, 0.2, 0.001],
    ['parallax', 'Page', 'Parallax', 0, 1, 0.005],
] as const satisfies readonly Control[]

export const controls: readonly Control[] = CONTROLS
/** Sliders that only mean something when the design is a circle. */
export const RING_ONLY: readonly string[] = ['phrases', 'rings', 'shrink', 'hole', 'turn', 'shift', 'shiftDir', 'shiftStep', 'bend', 'depth', 'dim'] satisfies NumberKey[]
/** Sliders that only mean something when it is written in lines. */
export const LINES_ONLY: readonly string[] = ['high'] satisfies NumberKey[]
/** Sliders a line has no use for: how wide its letters are follows from its width and height. */
export const NOT_LINES: readonly string[] = [...RING_ONLY, 'width'] satisfies string[]
export type NumberKey = (typeof CONTROLS)[number][0]
export type Settings = Record<NumberKey, number> & {
    /** A layout for the pen's letters, or the name of one of the product's own `drawings`. */
    art: 'circle' | 'name' | 'stack' | 'trees' | 'trees, sewn' | 'trees, large'
    /** What the letters are made of. */
    font: 'pen' | 'trees'
    follow: boolean
    text: boolean
}

/** What a key means where a preset leaves it out. */
export const NEUTRAL: Settings = {
    width: 1, gap: 0, space: 0.7, weight: 1, slant: 0, tall: 1, loose: 0, flourish: 0, seed: 1,
    size: 28, high: 7, artx: 0, arty: 0, arta: 0, phrases: 4, rings: 1, pitch: 4, shrink: 0.88, hole: 0, turn: 0, shift: 0, shiftDir: 0, shiftStep: 0, bend: 0.55, depth: 0, dim: 1,
    shade: 0.02, sheen: 0.1, gloss: 24, relief: 1.2, thread: 0.4, bold: 0, fray: 0.4, vary: 0.5, twist: 0.06, shadow: 0.6, reach: 0,
    cloth: 0.01, fuzz: 0.01, weave: 1, loft: 1, folds: 1, foldSeed: 1, ground: 0, contact: 0.6,
    lx: -0.5, ly: 0.7, lz: 0.8, amb: 0.3, key: 2, soft: 0, near: 0, exposure: 1, swing: 0, lag: 0.3,
    frame: 40, panx: 0, pany: 0, yaw: 0, pitch3d: 0, roll: 0,
    fade: 1, wide: 100, cx: 50, cy: 50, mwide: 100, mcx: 50, mcy: 50, spin: 0, parallax: 0,
    art: 'circle', font: 'pen', follow: false, text: false,
}
