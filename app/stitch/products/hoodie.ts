import * as THREE from 'three'
import { artwork, Path, seams } from '../artwork'
import { cut, type Fold, type Piece } from '../cloth'
import { random } from '../letters'
import type { Product } from '.'

type Point = [number, number]
/** A closed outline from smooth runs: corners are wherever one run ends and the next begins. */
function outline(...runs: Point[][]) {
    const s = new THREE.Shape()
    s.moveTo(...runs[0]![0]!)
    for (const run of runs) {
        const v = run.slice(1).map(p => new THREE.Vector2(...p))
        if (v.length === 1) s.lineTo(v[0]!.x, v[0]!.y)
        else s.splineThru(v)
    }
    return s
}
const line = (...p: Point[]) => new Path(new THREE.SplineCurve(p.map(q => new THREE.Vector2(...q))), 120)
const fold = (soft: number, high: number, ...points: Point[]): Fold => ({ points, soft, high })

/** Across the chest, laid flat, in cm, from the maker's size chart. The drawing is an L; the design has to fit an S. */
const CHEST = { S: 48, L: 54 }, SMALL = CHEST.S / CHEST.L

// The back of the blank, size L, laid flat, in cm: 54 across the chest, 51 at the shoulder seams, 68 from
// shoulder to hem, sleeves 57.5. From the maker's size chart (ParticleDancing HYKL0008); they publish no photo
// of the back. The two sides are deliberately not mirror images.
const bodyShape = outline(
    [[-9, 30.5], [-3.4, 29.1], [3.4, 29.1], [9, 30.5]],
    [[9, 30.5], [18, 27.8], [27, 22.7]],
    [[27, 22.7], [28.3, 14.1], [26.9, 1.9], [27.1, -15], [26.6, -30.6]],
    [[26.6, -30.6], [13.7, -31.5], [0, -31.2], [-14.6, -31.7], [-26.9, -30.4]],
    [[-26.9, -30.4], [-27.4, -14.1], [-27, 2.8], [-28.3, 14.1], [-27.2, 22.5]],
    [[-27.2, 22.5], [-18, 27.6], [-9, 30.5]],
)
const hemShape = outline(
    [[-26.1, -30], [-13.7, -31.1], [0, -30.7], [13.7, -31], [25.9, -30.2]],
    [[25.9, -30.2], [25.4, -33.3], [24.8, -36.6]],
    [[24.8, -36.6], [12.9, -37.6], [0, -37.4], [-12.9, -37.8], [-25, -36.5]],
    [[-25, -36.5], [-25.7, -33.2], [-26.1, -30]],
)
const sleeveRight = outline(
    [[26.6, 23.3], [32.9, 17.8], [37.4, 6.6], [40.8, -9.4], [42.9, -23.6]],
    [[42.9, -23.6], [38.2, -25.3], [33.3, -25.1]],
    [[33.3, -25.1], [31.7, -13.1], [29.5, -3.7], [26.7, 3.2]],
    [[26.7, 3.2], [27.9, 13.2], [26.6, 23.3]],
)
const sleeveLeft = outline(
    [[-26.7, 23.1], [-33.4, 17.3], [-38.4, 5.6], [-41.3, -10.3], [-42.5, -24.4]],
    [[-42.5, -24.4], [-37.7, -26.1], [-32.9, -25.5]],
    [[-32.9, -25.5], [-32.1, -13.1], [-30, -4.1], [-26.9, 2.8]],
    [[-26.9, 2.8], [-28.1, 13.2], [-26.7, 23.1]],
)
const cuffRight = outline([[41.8, -23.1], [38.1, -24.6], [34.1, -24.4]], [[34.1, -24.4], [34.6, -27.7], [34.8, -31.3]], [[34.8, -31.3], [38.2, -31.9], [41.8, -30.7]], [[41.8, -30.7], [42.2, -26.8], [41.8, -23.1]])
const cuffLeft = outline([[-41.5, -23.8], [-37.5, -25.3], [-33.8, -24.7]], [[-33.8, -24.7], [-34.1, -28.1], [-34.5, -31.9]], [[-34.5, -31.9], [-37.9, -32.6], [-41.3, -31.5]], [[-41.3, -31.5], [-41.8, -27.6], [-41.5, -23.8]])
const hoodShape = outline(
    [[-13, 29.2], [-14.2, 33], [-14.3, 38], [-13.4, 43.4], [-11, 48.6], [-6.8, 52.4], [-0.3, 53.9], [6.6, 52.6], [11, 48.6], [13.6, 43], [14.2, 37.6], [13.9, 32.8], [12.7, 29.3]],
    [[12.7, 29.3], [6.4, 27.5], [0, 27], [-6.4, 27.4], [-13, 29.2]],
)

const pieces: Record<'sleeveL' | 'sleeveR' | 'cuffL' | 'cuffR' | 'hem' | 'body' | 'hood', Piece> = {
    sleeveL: {
        shape: sleeveLeft, weave: 'fleece', grain: -14, puff: 3.4, rumple: 0.17,
        folds: [
            fold(3.2, 1.1, [-27.4, 5.6], [-32.6, 3.8], [-37.7, 6.6]), fold(2.6, 0.9, [-29.1, -0.9], [-33.4, -3.7], [-38.6, -1.4]), fold(2.2, -0.8, [-29.1, 2.8], [-33.4, 0.4], [-37.7, 1.9]),
            fold(2.4, 0.9, [-32.6, -16.9], [-36, -19.2], [-41.1, -16.4]), fold(2, 0.9, [-33.1, -21.6], [-36.9, -23.1], [-42, -20.6]), fold(1.6, -0.7, [-33, -19.3], [-36.9, -21.2], [-41.7, -18.6]), fold(3, 0.7, [-28.3, 16.9], [-31.7, 9.4], [-33.4, 0]),
        ],
    },
    sleeveR: {
        shape: sleeveRight, weave: 'fleece', grain: 14, puff: 3.4, rumple: 0.17,
        folds: [
            fold(3.4, 1.1, [27.4, 6.6], [31.7, 6], [36, 9.4]), fold(2.6, 1, [29.1, -1.9], [33.4, -3.4], [39.1, 0.6]), fold(2, -0.8, [28.8, 2.5], [32.6, 1.3], [36.9, 4.7]),
            fold(2.6, 0.9, [32.6, -14.1], [36.5, -15.4], [41.1, -12.2]), fold(1.9, 1, [33.4, -21.6], [37.7, -22.3], [42.5, -19.5]), fold(1.6, -0.7, [33.1, -18.2], [36.9, -19.1], [41.7, -16.3]), fold(3, 0.6, [29.1, 17.8], [33.1, 10.3], [34.8, 1.9]),
        ],
    },
    cuffL: { shape: cuffLeft, weave: 'rib', grain: 3, puff: 2.2, rumple: 0.04 },
    cuffR: { shape: cuffRight, weave: 'rib', grain: -3, puff: 2.2, rumple: 0.04 },
    hem: { shape: hemShape, weave: 'rib', puff: 2.4, rumple: 0.06 },
    body: {
        shape: bodyShape, weave: 'fleece', puff: 3, rumple: 0.24,
        folds: [
            // drape falls from the armholes and blouses over the hem
            fold(3.6, 1.2, [26.6, 5.6], [21.4, 1], [17.1, -6.5]), fold(3, 0.9, [26.6, 0], [22.8, -6.5], [20.6, -15.9]), fold(2.4, -0.8, [26.6, 2.8], [21.9, -3.2], [18.5, -11.2]),
            fold(3.8, 1.2, [-26.6, 4.7], [-21.8, -0.9], [-18, -9.4]), fold(3, 1, [-26.6, -1.9], [-23.5, -9.4], [-21.9, -18.7]), fold(2.4, -0.8, [-26.6, 1.9], [-22.3, -5], [-19.7, -14.1]),
            fold(2.4, 0.9, [-20.6, -30], [-19.4, -25.9], [-20.1, -20.6]), fold(2, 0.8, [-11.1, -30.9], [-10.6, -27.6], [-11.7, -24]), fold(2.4, 0.9, [-1.7, -30.9], [-0.9, -27.2], [-1.7, -23.1]), fold(2, 0.8, [7.4, -30.9], [8.1, -27.7], [7.4, -24.4]), fold(2.6, 1, [17.1, -30.6], [16.1, -25.9], [17.1, -20.2]),
            fold(4, 1, [-18.9, 24.4], [-10.3, 20.3], [0, 19.7]), fold(4, 0.9, [18.9, 24.4], [11.1, 20.7], [3.4, 21.2]), fold(3, -0.7, [-17.1, 21.2], [-9.4, 17.5], [-1.7, 16.9]),
            // and long soft folds hang down the back, clear of the artwork's centre
            fold(4.4, 1, [-19.7, 15], [-17.7, 1.9], [-18.5, -13.1]), fold(4.4, 0.9, [19.4, 15], [17, 2.8], [15.9, -9.4]), fold(5, 0.9, [-12, -11.2], [-3.4, -16.5], [7.7, -15]), fold(4, -0.7, [-10.3, -15.9], [-2.6, -20.2], [6.9, -19.1]),
        ],
    },
    hood: {
        shape: hoodShape, weave: 'fleece', puff: 3.6, rumple: 0.2,
        folds: [
            fold(3, 1.2, [-10.3, 31.4], [-5.1, 33.7], [0, 32.8], [5.1, 33.8], [10.3, 31.8]), fold(2.6, 1, [-12, 36.5], [-6.9, 38], [-1.7, 36.8]), fold(2.6, 1, [12, 37], [7.7, 38.9], [2.6, 37.5]), fold(2, -0.9, [-10.3, 34.5], [-4.3, 35.6], [1.7, 34.8], [8.6, 35.6]),
            fold(3.4, 0.7, [-10.3, 44.9], [-6.9, 40.7], [-6, 37.4]), fold(3.4, 0.7, [10.3, 44.1], [7.7, 41.2], [7.2, 38.2]), fold(0.8, -0.5, [0.5, 55.1], [0.3, 43.2], [0, 26.4]), fold(3, 1.1, [-11.1, 51.7], [-9.8, 45.8], [-10.8, 39.1]), fold(3, 1, [11.5, 50], [9.9, 44.1], [10.8, 38.2]),
        ],
    },
}

export const hoodie: Product = {
    title: 'Hoodie, back',
    making: {
        cloth: 'fleece', thread: 'Grey to black in up to 5 shades, 40 weight, trilobal polyester',
        // the same on every hoodie, and the most Apliiq stitches on a back: https://www.apliiq.com/customize/mens/hoodies/Mainstreet-Hooded-Sweatshirt
        sizes: { 'Every size': 1 }, largest: [34.2, 34.9],
        // the side seams, the neck and the ribbed hem of an S. How close a hoop gets to them is a guess until an embroiderer says
        room: (x, y) => Math.min(CHEST.S / 2 - Math.abs(x), 29 * SMALL - y, y + 30.5 * SMALL), clear: 1.5, small: 'line',
    },
    * build(S) {
        const r = random(S.seed), T = 0.05
        function* lay(name: keyof typeof pieces) {
            const { meshes, field } = cut(pieces[name], S.foldSeed + name.length)
            yield* meshes
            return field
        }
        yield* lay('cuffL')
        yield* lay('cuffR')
        const left = yield* lay('sleeveL'), right = yield* lay('sleeveR')
        yield* lay('hem')
        const body = yield* lay('body')
        const sew = (field: typeof body, ...paths: Path[]) => seams(paths.flatMap(p => [p.stroke(0.32, 0.02), p.stroke(-0.32, 0.02)]), T, r, field)
        yield* sew(left, line([-42, -23.6], [-37.7, -25.2], [-33.3, -24.7]))
        yield* sew(right, line([42.3, -22.9], [38.2, -24.5], [33.6, -24.4]))
        yield* sew(body, line([-26.5, -29.7], [-14.6, -30.9], [0, -30.5], [13.7, -30.7], [26.1, -29.9]), line([-26.6, 22], [-27.7, 14.1], [-26.5, 3.8]), line([26.4, 22.2], [27.7, 14.1], [26.4, 2.8]))
        yield artwork(S, body, hoodie.making)
        const hood = yield* lay('hood')
        yield* sew(hood, line([0.4, 53.4], [0.3, 42], [0, 27.8]), line([-12.4, 30], [-6.4, 28.3], [0, 27.8], [6.4, 28.4], [12.1, 30.1]))
    },
}
