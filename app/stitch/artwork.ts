import * as THREE from 'three'
import { random, write, type Letter, type Random, type Stroke } from './letters'
import type { Field } from './material'
import type { Product } from './products'
import type { Settings } from './settings'
import { flat, sew, threads, type Place } from './thread'

const TAU = Math.PI * 2, rad = THREE.MathUtils.degToRad

/** The name in nested rings. Built at radius 1, scaled so the furthest tip sits at `size` across. */
function circle(S: Settings, field?: Field): THREE.Group {
    const r = random(S.seed), group = new THREE.Group(), rings: ReturnType<typeof sew>[] = [], heights: number[] = [], start = r.u() * TAU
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
        const ring = sew(letters, place, T, r)
        rings.push(ring)
        heights.push(5 * u)
        reach = Math.max(reach, ring.reach)
        const a = rad(S.shiftDir + k * S.shiftStep)
        c = [ox + S.shift * Math.cos(a), oy + S.shift * Math.sin(a)]
        R -= S.pitch * u
    }
    // inner rings lie under outer ones
    for (let k = rings.length - 1; k >= 0; k--) for (const m of threads(rings[k]!, T, S.dim ** k, field)) {
        m.position.z = -k * S.depth * reach
        group.add(m)
    }
    group.scale.setScalar(S.size / 2 / reach)
    const box = new THREE.Box2(), k = group.scale.x
    for (const ring of rings) box.union(ring.box)
    group.userData.box = new THREE.Box2(box.min.multiplyScalar(k), box.max.multiplyScalar(k))
    group.userData.letters = heights.map(l => l * k)
    return group
}

/** The name on one line, or stacked over two. `size` is its full width. */
function lines(rows: string[], S: Settings, field?: Field): THREE.Group {
    const r = random(S.seed), group = new THREE.Group()
    const written = rows.map(t => write(t, S, r, true)), widest = Math.max(...written.map(w => w.width)), T = S.thread / 10 / (S.size / widest)
    const box = new THREE.Box2(), sewn = written.map(({ letters, width }, i) => {
        const place: Place = (x, dx, y) => flat(x + (widest - width) / 2, dx, y - i * S.pitch * 2)
        return sew(letters, place, T, r)
    })
    for (const s of sewn) {
        box.union(s.box)
        group.add(...threads(s, T, 1, field))
    }
    const k = S.size / (box.max.x - box.min.x), mid = box.getCenter(new THREE.Vector2())
    group.scale.setScalar(k)
    group.position.set(-mid.x * k, -mid.y * k, 0)
    const placed = new THREE.Group().add(group)
    placed.userData.box = new THREE.Box2(box.min.clone().sub(mid).multiplyScalar(k), box.max.clone().sub(mid).multiplyScalar(k))
    placed.userData.letters = [5 * k]
    return placed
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
    const g = S.art === 'circle' ? circle(S, field) : lines(S.art === 'name' ? ['stitch & ash'] : ['stitch', '& ash'], S, field)
    g.name = 'artwork'
    // what Studio needs to frame, move and re-sew it without rebuilding the product; `box` is the solid stitching and
    // `letters` the height of its small letters on each ring, in cm
    g.userData = { ...g.userData, field, size: S.size, scale: g.scale.x }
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
