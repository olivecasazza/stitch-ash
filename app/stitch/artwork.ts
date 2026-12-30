import * as THREE from 'three'
import { decode, random, write, type Letter, type Random, type Stroke } from './letters'
import type { Field } from './material'
import type { Cloth, Product } from './products'
import type { Settings } from './settings'
import { flat, RUNNING, sew, threads, TRIPLE, type Place } from './thread'

const TAU = Math.PI * 2, rad = THREE.MathUtils.degToRad

/** The smallest letters stitches can fill, in mm without their tall strokes. Where these come from: docs/operations/quality.md. */
export const SMALLEST: Record<Cloth, number> = { twill: 4, fleece: 7 }
/** How a ring is made: filled with stitches, printed underneath them, or sewn as a single line. */
export type Made = 'satin' | Product['making']['small']
/** Letters as the bare path of the pen, to be followed by one thread. */
const single = (letters: Letter[]): Letter[] => letters.map(l => ({ ...l, heavy: [], hair: [...l.hair, ...l.heavy.map(s => s.map((v, i) => i % 4 < 2 ? v : v / 1000))] }))

/** How far the middle of a round edge is from the origin, given how far out it is at even steps all the way round. */
export const middle = (edge: Float64Array): [number, number] => {
    const at = (f: (a: number) => number) => edge.reduce((sum, r, i) => sum + r * f((i + 0.5) / edge.length * TAU), 0) * 2 / edge.length
    return [at(Math.cos), at(Math.sin)]
}

/** The hole and the outer edge of a ring, as the eye follows them. `each` shows it every point. */
export function edges(each: (see: (x: number, y: number) => void) => void, steps = 48) {
    const hole = new Float64Array(steps).fill(Infinity), rim = new Float64Array(steps)
    each((x, y) => {
        const i = Math.floor((Math.atan2(y, x) / TAU + 1) % 1 * steps), r = Math.sqrt(x * x + y * y)
        if (r < hole[i]!) hole[i] = r
        if (r > rim[i]!) rim[i] = r
    })
    return { hole, rim }
}

/** Shows the edges of the solid stitching: both ends of every third row, which are a thread or less apart. Sweeps are too faint to count. */
const corners = (sewn: { geometry: THREE.BufferGeometry }[]) => (see: (x: number, y: number) => void) => {
    for (const { geometry } of sewn) {
        const p = geometry.getAttribute('position').array, kin = geometry.getAttribute('aK').array
        for (let i = 0; i < p.length / 3; i += i % 2 ? 5 : 1) if (!kin[2 * i]) see(p[3 * i]!, p[3 * i + 1]!)
    }
}

/** The pen's sweeps are a single running line; a tree's twigs are sewn over three times. */
const twigs = (S: Settings) => S.font === 'trees' ? TRIPLE : RUNNING

/** The name in nested rings. Built at radius 1, scaled so the furthest tip sits at `size` across. */
function circle(S: Settings, field?: Field, making?: Product['making']): THREE.Group {
    const r = random(S.seed), group = new THREE.Group(), rings: ReturnType<typeof sew>[] = [], heights: number[] = [], again: (() => ReturnType<typeof sew>)[] = [], start = r.u() * TAU
    let R = 1, c = [0, 0] as [number, number], unit = 0, repeat = 0, T = 0, reach = 0
    for (let k = 0; k < S.rings && R > S.hole; k++) {
        const n = k ? Math.max(1, Math.round(TAU * R / (repeat * unit * S.shrink ** k))) : S.phrases
        const { letters, width } = write('stitch & ash '.repeat(n), S, r, !k), u = TAU * R / width
        if (!k) {
            unit = u
            repeat = width / n
            T = S.thread / 5 / S.size * (1 + 9 * u) // mm of thread on a circle whose tallest stems reach `size`
        }
        const [ox, oy] = c, radius = R, th = start + k * rad(S.turn), b = S.bend
        // letters stay mostly rigid, as written, and only partly fan out with the ring
        const place: Place = (x, dx, y) => {
            const t0 = th + x * u / radius, rr = radius + y * u, s = Math.sin(t0), q = Math.cos(t0), t = t0 + dx * u / radius
            return [ox + (s * rr + q * dx * u) * (1 - b) + Math.sin(t) * rr * b, oy + (q * rr - s * dx * u) * (1 - b) + Math.cos(t) * rr * b]
        }
        const ring = sew(letters, place, T, r, twigs(S))
        rings.push(ring)
        again.push(() => sew(single(letters), place, T, random(S.seed)))
        heights.push(5 * u)
        reach = Math.max(reach, ring.reach)
        const a = rad(S.shiftDir + k * S.shiftStep)
        c = [ox + S.shift * Math.cos(a), oy + S.shift * Math.sin(a)]
        R -= S.pitch * u
    }
    // handwriting wanders, so the ring is centred on its hole and its rim, not on where the pen set out
    const box = new THREE.Box2(), k = S.size / 2 / reach, { hole, rim } = edges(corners(rings)), [a, b] = [middle(hole), middle(rim)]
    const mid = new THREE.Vector2(a[0] + b[0], a[1] + b[1]).multiplyScalar(Number.isFinite(a[0]) ? 0.5 : 0)
    for (const ring of rings) box.union(ring.box)
    // letters shrink ring by ring, until on the smallest size they are too small to fill with stitches
    const least = making && Math.min(...Object.values(making.sizes)) * 10
    const made = heights.map((h): Made => !making || h * k * least! >= SMALLEST[making.cloth] ? 'satin' : making.small)
    // a ring is as dark as `dim` asks, or as near as there is thread for
    const card = Object.entries(making?.shades?.card ?? {}), far = (tone: number, want: number) => Math.abs(Math.log(tone / want))
    const spools = heights.map((_, i) => {
        const want = S.shade * S.dim ** i
        return card.reduce((a, b) => far(b[1], want) < far(a[1], want) ? b : a, card[0] ?? ['', want] as [string, number])
    })
    // inner rings lie under outer ones
    for (let i = rings.length - 1; i >= 0; i--) for (const m of threads(made[i] === 'line' ? again[i]!() : rings[i]!, T, spools[i]![1] / S.shade, field, made[i] === 'print')) {
        m.position.z = -i * S.depth * reach
        m.geometry.userData.spool = spools[i]![0]
        group.add(m)
    }
    const placed = centred(group, box, mid, k, heights)
    placed.userData.made = made
    placed.userData.spools = spools.map(([name]) => name)
    return placed
}

/** Scale a design to size with its visual middle at the origin. */
function centred(group: THREE.Group, box: THREE.Box2, mid: THREE.Vector2, k: number, heights: number[]): THREE.Group {
    group.scale.setScalar(k)
    group.position.set(-mid.x * k, -mid.y * k, 0)
    const placed = new THREE.Group().add(group)
    placed.userData.box = new THREE.Box2(box.min.clone().sub(mid).multiplyScalar(k), box.max.clone().sub(mid).multiplyScalar(k))
    placed.userData.letters = heights.map(h => h * k)
    return placed
}

/** Lines written with letters `width` wide, set one above the other, and the size of their solid strokes. */
function set(rows: string[], S: Settings, width: number) {
    const r = random(S.seed), written = rows.map(t => write(t, { ...S, width }, r, true)), widest = Math.max(...written.map(w => w.width))
    const box = new THREE.Box2(), v = new THREE.Vector2()
    const placed = written.map(({ letters, width }, i) => letters.map(l => ({ ...l, x: l.x + (widest - width) / 2, lift: l.lift - i * S.pitch * 2 })))
    for (const { x, lift, heavy } of placed.flat()) for (const s of heavy) for (let i = 0; i < s.length; i += 4) {
        for (const e of [1, -1]) box.expandByPoint(v.set(x + s[i]! + e * s[i + 2]!, lift + s[i + 1]! + e * s[i + 3]!))
    }
    return { r, placed, size: box.getSize(new THREE.Vector2()) }
}

/**
 * The name on one line, or stacked over two, `size` wide and `high` high. Spacing and weight change the letters within
 * that: they are written narrower or wider until the line fits, so the strokes keep their weight.
 */
function lines(rows: string[], S: Settings, field?: Field): THREE.Group {
    let least = 0.3, most = 6, fitted = set(rows, S, 1)
    for (let i = 0; i < 14; i++) {
        const width = Math.sqrt(least * most)
        fitted = set(rows, S, width)
        if (fitted.size.x / fitted.size.y < S.size / S.high) least = width
        else most = width
    }
    const { r, placed, size } = fitted, k = S.high / size.y, T = S.thread / 10 / k, group = new THREE.Group(), box = new THREE.Box2()
    const last = S.size / k / size.x // what letters at their narrowest or widest still leave over
    for (const letters of placed) {
        const s = sew(letters, (x, dx, y) => [(x + dx) * last, y], T, r, twigs(S))
        box.union(s.box)
        group.add(...threads(s, T, 1, field))
    }
    // up and down, the eye goes by the small letters as much as by the few tall stems above them
    const small = (5 - (rows.length - 1) * S.pitch * 2) / 2, mid = box.getCenter(new THREE.Vector2())
    mid.y = (mid.y + small) / 2
    return centred(group, box, mid, k, [5])
}

/** Artwork traced by studio/pen/trees.py: strokes in hundredths of a millimetre around its middle; its size and the letters it spells in mm. */
export interface Drawing { width: number, height: number, letter: number, black: number[][], grey: number[][], running?: number[][], triple?: number[][] }
/** How much more light grey thread gives back than black. */
const GREY = 3

/** A picture sewn stroke by stroke, grey behind black. `size` is its full width. */
function drawn({ width, height, letter, black, grey, running = [], triple = [] }: Drawing, S: Settings, field?: Field): THREE.Group {
    const r = random(S.seed), group = new THREE.Group(), T = S.thread / (S.size * 10 / width), far = new THREE.Vector2(width / 2, height / 2)
    const layers = [
        [loose(grey.map(decode), false), GREY, RUNNING], [loose(running.map(decode), true), 1, RUNNING],
        [loose(triple.map(decode), true), 1, TRIPLE], [loose(black.map(decode), false), 1, RUNNING],
    ] as const
    for (const [strokes, dim, line] of layers) if (strokes.some(s => s.heavy.length + s.hair.length)) group.add(...threads(sew(strokes, flat, T, r, line), T, dim, field))
    return centred(group, new THREE.Box2(far.clone().negate(), far), new THREE.Vector2(), S.size / width, [letter])
}

/** Leave out the sweeps that would run off the product. The letters stay: Studio says when those do not fit. */
function trim(art: THREE.Group, { room, clear }: Product['making']) {
    const v = new THREE.Vector3(), seen = new Set<THREE.BufferGeometry>()
    art.updateMatrixWorld(true)
    art.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || seen.has(o.geometry)) return
        seen.add(o.geometry)
        const at = o.geometry.getAttribute('position'), kin = o.geometry.getAttribute('aK'), over = new Set<number>()
        for (let i = 0; i < at.count; i++) {
            if (!kin.getX(i)) continue
            v.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld)
            if (room(v.x, v.y) < clear) over.add(kin.getY(i))
        }
        if (over.size) o.geometry.setIndex([...o.geometry.index!.array].filter((_, i, idx) => !kin.getX(idx[i]!) || !over.has(kin.getY(idx[i]!))))
    })
}

/** The artwork a product carries, placed where its settings say. */
export function artwork(S: Settings, field?: Field, making?: Product['making']): THREE.Group {
    const drawing = making?.drawings?.[S.art]
    const g = drawing ? drawn(drawing, S, field) : S.art === 'circle' ? circle(S, field, making) : lines(S.art === 'name' ? ['stitch & ash'] : ['stitch', '& ash'], S, field)
    g.name = 'artwork'
    // what Studio needs to frame, move and re-sew it without rebuilding the product; `box` is the solid stitching and
    // `letters` the height of its small letters on each ring, in cm, `made` how each ring is and `spools` its thread
    g.userData = { ...g.userData, field, size: S.size, high: S.high, scale: g.scale.x }
    g.position.set(S.artx, S.arty, 0)
    g.rotation.z = rad(S.arta)
    if (making) trim(g, making)
    return g
}

/** Any line in cm, with its length measured, so things can be laid along it. */
export class Path {
    readonly pts: THREE.Vector2[]
    readonly at: number[] = [0]
    constructor(curve: THREE.Curve<THREE.Vector2>, n = 400) {
        this.pts = curve.getSpacedPoints(n)
        for (let i = 1; i <= n; i++) this.at.push(this.at[i - 1]! + this.pts[i]!.distanceTo(this.pts[i - 1]!))
    }

    get length() { return this.at.at(-1)! }

    /** Point and unit direction `s` cm along. */
    on(s: number): [THREE.Vector2, THREE.Vector2] {
        const n = this.pts.length - 1, f = Math.min(n - 1e-6, Math.max(0, s / this.length * n)), i = f | 0
        const a = Math.max(0, i - 1), b = Math.min(n, i + 2)
        return [this.pts[i]!.clone().lerp(this.pts[i + 1]!, f - i), this.pts[b]!.clone().sub(this.pts[a]!).normalize()]
    }

    /** The outline of a band `w` cm wide laid along this path. */
    band(w: number): THREE.Shape {
        const side = (e: number) => this.pts.map((p, i) => {
            const t = this.on(this.at[i]!)[1]
            return new THREE.Vector2(p.x - t.y * e * w / 2, p.y + t.x * e * w / 2)
        })
        return new THREE.Shape([...side(1), ...side(-1).reverse()])
    }

    /** Points as a sewable stroke, `off` cm to the left, each stitch `w` wide and leaning by `lean`. */
    stroke(off: number, w: number, lean = 0): Stroke {
        return Float32Array.from(this.pts.flatMap((p, i) => {
            const t = this.on(this.at[i]!)[1], nx = -t.y, ny = t.x
            return [p.x + nx * off, p.y + ny * off, (nx + t.x * lean) * w / 2, (ny + t.y * lean) * w / 2]
        }))
    }
}

const loose = (strokes: Stroke[], hair: boolean): Letter[] => [{ x: 0, lift: 0, heavy: hair ? [] : strokes, hair: hair ? strokes : [] }]

/** Running stitches along paths: the visible seams of a made thing. Thread width in cm. */
export const seams = (paths: Stroke[], T: number, r: Random, field?: Field) => threads(sew(loose(paths, true), flat, T, r), T, 0.55, field)

/** A corded edge: thread wrapped over a border. */
export const cord = (path: Stroke, T: number, r: Random, field?: Field) => threads(sew(loose([path], false), flat, T, r), T, 1, field)
