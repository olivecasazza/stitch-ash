import * as THREE from 'three'
import { artwork, Path, seams } from '../../../app/stitch/artwork'
import { cut, type Fold, type Piece } from '../cloth'
import { random } from '../../../app/stitch/letters'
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

// The back of an oversized hoodie laid flat, in cm. The two sides are deliberately not mirror images.
const bodyShape = outline(
    [[-10.5, 34.5], [-4, 33], [4, 33], [10.5, 34.5]],
    [[10.5, 34.5], [21, 31.6], [31.5, 26.2]],
    [[31.5, 26.2], [33, 17], [31.4, 4], [31.6, -14], [31, -30.6]],
    [[31, -30.6], [16, -31.6], [0, -31.3], [-17, -31.8], [-31.4, -30.4]],
    [[-31.4, -30.4], [-32, -13], [-31.5, 5], [-33, 17], [-31.7, 26]],
    [[-31.7, 26], [-21, 31.4], [-10.5, 34.5]],
)
const hemShape = outline(
    [[-30.4, -30], [-16, -31.2], [0, -30.8], [16, -31.1], [30.2, -30.2]],
    [[30.2, -30.2], [29.6, -33.5], [28.9, -37]],
    [[28.9, -37], [15, -38.1], [0, -37.9], [-15, -38.3], [-29.2, -36.9]],
    [[-29.2, -36.9], [-30, -33.4], [-30.4, -30]],
)
const sleeveRight = outline(
    [[31, 26.8], [38.4, 21], [43.6, 9], [47.6, -8], [50, -23.2]],
    [[50, -23.2], [44.6, -25], [38.8, -24.8]],
    [[38.8, -24.8], [37, -12], [34.4, -2], [31.2, 5.4]],
    [[31.2, 5.4], [32.6, 16], [31, 26.8]],
)
const sleeveLeft = outline(
    [[-31.2, 26.6], [-39, 20.4], [-44.8, 8], [-48.2, -9], [-49.6, -24]],
    [[-49.6, -24], [-44, -25.8], [-38.4, -25.2]],
    [[-38.4, -25.2], [-37.4, -12], [-35, -2.4], [-31.4, 5]],
    [[-31.4, 5], [-32.8, 16], [-31.2, 26.6]],
)
const cuffRight = outline([[48.8, -22.7], [44.4, -24.2], [39.8, -24]], [[39.8, -24], [40.4, -27.6], [40.6, -31.4]], [[40.6, -31.4], [44.6, -32], [48.8, -30.8]], [[48.8, -30.8], [49.2, -26.6], [48.8, -22.7]])
const cuffLeft = outline([[-48.4, -23.4], [-43.8, -25], [-39.4, -24.4]], [[-39.4, -24.4], [-39.8, -28], [-40.2, -32]], [[-40.2, -32], [-44.2, -32.8], [-48.2, -31.6]], [[-48.2, -31.6], [-48.8, -27.4], [-48.4, -23.4]])
const hoodShape = outline(
    [[-12.6, 33.4], [-14.6, 41], [-15.2, 49.4], [-14, 56.4], [-9.6, 61], [-2, 62.6], [5.4, 62.2], [11.6, 59.6], [14.8, 53.4], [15, 45.4], [14, 38.6], [12.3, 33.5]],
    [[12.3, 33.5], [6, 31.5], [0, 30.9], [-6, 31.4], [-12.6, 33.4]],
)

const pieces: Record<'sleeveL' | 'sleeveR' | 'cuffL' | 'cuffR' | 'hem' | 'body' | 'hood', Piece> = {
    sleeveL: {
        shape: sleeveLeft, weave: 'fleece', grain: -14, puff: 3.4, rumple: 0.17,
        folds: [
            fold(3.2, 1.1, [-32, 8], [-38, 6], [-44, 9]), fold(2.6, 0.9, [-34, 1], [-39, -2], [-45, 0.5]), fold(2.2, -0.8, [-34, 5], [-39, 2.4], [-44, 4]),
            fold(2.4, 0.9, [-38, -16], [-42, -18.5], [-48, -15.5]), fold(2, 0.9, [-38.6, -21], [-43, -22.6], [-49, -20]), fold(1.6, -0.7, [-38.5, -18.6], [-43, -20.6], [-48.6, -17.8]), fold(3, 0.7, [-33, 20], [-37, 12], [-39, 2]),
        ],
    },
    sleeveR: {
        shape: sleeveRight, weave: 'fleece', grain: 14, puff: 3.4, rumple: 0.17,
        folds: [
            fold(3.4, 1.1, [32, 9], [37, 8.4], [42, 12]), fold(2.6, 1, [34, 0], [39, -1.6], [45.6, 2.6]), fold(2, -0.8, [33.6, 4.6], [38, 3.4], [43, 7]),
            fold(2.6, 0.9, [38, -13], [42.6, -14.4], [48, -11]), fold(1.9, 1, [39, -21], [44, -21.8], [49.6, -18.8]), fold(1.6, -0.7, [38.6, -17.4], [43, -18.4], [48.6, -15.4]), fold(3, 0.6, [34, 21], [38.6, 13], [40.6, 4]),
        ],
    },
    cuffL: { shape: cuffLeft, weave: 'rib', grain: 3, puff: 2.2, rumple: 0.04 },
    cuffR: { shape: cuffRight, weave: 'rib', grain: -3, puff: 2.2, rumple: 0.04 },
    hem: { shape: hemShape, weave: 'rib', puff: 2.4, rumple: 0.06 },
    body: {
        shape: bodyShape, weave: 'fleece', puff: 3, rumple: 0.24,
        folds: [
            // drape falls from the armholes and blouses over the hem
            fold(3.6, 1.2, [31, 8], [25, 3], [20, -5]), fold(3, 0.9, [31, 2], [26.6, -5], [24, -15]), fold(2.4, -0.8, [31, 5], [25.6, -1.4], [21.6, -10]),
            fold(3.8, 1.2, [-31, 7], [-25.4, 1], [-21, -8]), fold(3, 1, [-31, 0], [-27.4, -8], [-25.6, -18]), fold(2.4, -0.8, [-31, 4], [-26, -3.4], [-23, -13]),
            fold(2.4, 0.9, [-24, -30], [-22.6, -25.6], [-23.4, -20]), fold(2, 0.8, [-13, -31], [-12.4, -27.4], [-13.6, -23.6]), fold(2.4, 0.9, [-2, -31], [-1, -27], [-2, -22.6]), fold(2, 0.8, [8.6, -31], [9.4, -27.6], [8.6, -24]), fold(2.6, 1, [20, -30.6], [18.8, -25.6], [20, -19.6]),
            fold(4, 1, [-22, 28], [-12, 23.6], [0, 23]), fold(4, 0.9, [22, 28], [13, 24], [4, 24.6]), fold(3, -0.7, [-20, 24.6], [-11, 20.6], [-2, 20]),
            // and long soft folds hang down the back, clear of the artwork's centre
            fold(4.4, 1, [-23, 18], [-20.6, 4], [-21.6, -12]), fold(4.4, 0.9, [22.6, 18], [19.8, 5], [18.6, -8]), fold(5, 0.9, [-14, -10], [-4, -15.6], [9, -14]), fold(4, -0.7, [-12, -15], [-3, -19.6], [8, -18.4]),
        ],
    },
    hood: {
        shape: hoodShape, weave: 'fleece', puff: 3.6, rumple: 0.2,
        folds: [
            fold(3, 1.2, [-12, 36], [-6, 38.6], [0, 37.6], [6, 38.8], [12, 36.4]), fold(2.6, 1, [-14, 42], [-8, 43.8], [-2, 42.4]), fold(2.6, 1, [14, 42.6], [9, 44.8], [3, 43.2]), fold(2, -0.9, [-12, 39.6], [-5, 41], [2, 40], [10, 41]),
            fold(3.4, 0.7, [-12, 52], [-8, 47], [-7, 43]), fold(3.4, 0.7, [12, 51], [9, 47.6], [8.4, 44]), fold(0.8, -0.5, [0.6, 64], [0.4, 50], [0, 30]), fold(3, 1.1, [-13, 60], [-11.4, 53], [-12.6, 45]), fold(3, 1, [13.4, 58], [11.6, 51], [12.6, 44]),
        ],
    },
}

export const hoodie: Product = {
    title: 'Hoodie, back',
    build(S) {
        const r = random(S.seed), out: THREE.Object3D[] = [], T = 0.05
        const lay = (name: keyof typeof pieces) => {
            const { meshes, field } = cut(pieces[name], S.foldSeed + name.length)
            out.push(...meshes)
            return field
        }
        lay('cuffL')
        lay('cuffR')
        const left = lay('sleeveL'), right = lay('sleeveR')
        lay('hem')
        const body = lay('body')
        const sew = (field: typeof body, ...paths: Path[]) => out.push(...seams(paths.flatMap(p => [p.stroke(0.32, 0.02), p.stroke(-0.32, 0.02)]), T, r, field))
        sew(left, line([-49, -23.2], [-44, -24.9], [-38.8, -24.4]))
        sew(right, line([49.4, -22.4], [44.6, -24.1], [39.2, -24]))
        sew(body, line([-30.9, -29.7], [-17, -31], [0, -30.5], [16, -30.8], [30.5, -29.9]), line([-31, 25.4], [-32.3, 17], [-30.9, 6]), line([30.8, 25.6], [32.3, 17], [30.8, 5]))
        out.push(artwork(S, body))
        const hood = lay('hood')
        sew(hood, line([0.6, 62.4], [0.4, 50], [0, 31.4]), line([-12, 33.8], [-6, 32.1], [0, 31.6], [6, 32.2], [11.8, 34]))
        return out
    },
}
