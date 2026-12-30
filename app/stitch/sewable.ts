import * as THREE from 'three'
import { SMALLEST, type Made } from './artwork'
import type { Cloth, Product } from './products'
import { TRIPLE } from './thread'

/**
 * Can it be sewn? Measures the stitching itself, in millimetres, in every size the product comes in.
 * How to use it: docs/operations/quality.md. Only Studio and `pnpm sewable` load this; the shop does not.
 */

/** What thread can hold, in mm. A planning guide: change these when a supplier gives their own numbers. */
export const LIMITS: Record<Cloth | 'woven', { letter: number, line: number, gap: number }> = {
    // 60-weight thread. Letters 4 to 5 mm (AMANN, quoted at https://fastembroidery.com/blog/small-embroidery-lettering-problems),
    // lines 1 mm (https://customirononpatches.co.uk/artwork-guidelines), gaps 0.5 to 1 mm
    // (https://www.piworld.com/post/embroidery-digitizing-tips-on-creating-designs-with-letters/all)
    twill: { letter: SMALLEST.twill, line: 1, gap: 0.7 },
    // 40-weight thread. Fleece swallows small stitches, so letters 2 to 3 mm taller
    // (https://www.digitizingcraft.com/blogs/digitizing-tips/how-small-can-embroidery-text-be),
    // lines 1.27 mm (https://help.printful.com/hc/en-us/articles/50263985175953-How-should-I-prepare-my-design-for-embroidery)
    fleece: { letter: SMALLEST.fleece, line: 1.27, gap: 1 },
    // Made on a loom, flat, 2 to 4 times finer than embroidery, which is where the gap comes from
    // (https://www.pandapatches.com/patch-manufacturability-specs)
    woven: { letter: 2, line: 0.5, gap: 0.25 },
}
/** What an ordinary machine stitches without moving the hoop, in cm: https://www.tajima.com/product/tmbr2-sc */
const FIELD = [36, 50] as const
/** A stitch file can be resized this far before it has to be made again: https://docs.wilcom.com/embroiderystudio/e4/en/MainHelp/Modifying/transform/Scale_objects_numerically.htm */
const RESIZE = 0.1
/** Millimetres from one stitch of a column to the next: https://easydigitizer.com/blog/embroidery-density-and-stitch-count */
const STITCH = 0.4
const ORIGIN = new THREE.Vector2()
/** Share of the lettering that may break a limit. A pen stroke always ends in a point or two. */
const SLACK = 0.02
/** Share of the strokes' edges that may lie on other strokes in the same thread. Our lettering loses 5 to 8% where the strokes of one letter join; well past that, letters run together. */
const MERGED = 0.2

export interface Size { name: string, width: number, height: number, letter: number, stitches: number }
/** `fix`: change the design. `ask`: only the supplier can say. */
export interface Finding { verdict: 'ok' | 'fix' | 'ask', say: string }
export interface Report {
    /** In cm, the smallest letters in mm. */
    sizes: Size[]
    findings: Finding[]
    /** Over the artwork's box and `pad` dots around it, rows running upwards: 1 too thin, 2 a gap that will close, 3 too many layers. */
    marks: { data: Uint8Array, w: number, h: number, pad: number }
}

/** The stitching of a design in cm, before it is moved or turned onto the product. */
export interface Stitching { at: Float32Array, idx: ArrayLike<number>, kin: ArrayLike<number>, print: boolean, spool?: string }
export function stitching(art: THREE.Group): Stitching[] {
    const seen = new Set<THREE.BufferGeometry>(), all: Stitching[] = [], v = new THREE.Vector3(), home = new THREE.Matrix4()
    art.updateMatrixWorld(true)
    home.copy(art.matrixWorld).invert()
    art.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || seen.has(o.geometry)) return
        seen.add(o.geometry)
        const p = o.geometry.getAttribute('position'), at = new Float32Array(p.count * 2), m = home.clone().multiply(o.matrixWorld)
        for (let i = 0; i < p.count; i++) at.set([v.fromBufferAttribute(p, i).applyMatrix4(m).x * art.scale.x, v.y * art.scale.x], i * 2)
        all.push({ at, idx: o.geometry.index!.array, kin: o.geometry.getAttribute('aK').array, print: !!o.geometry.userData.print, spool: o.geometry.userData.spool as string | undefined })
    })
    return all
}

/** How many strokes cover each dot, `px` cm apart, which one is on top (`by`, -1 for none), and the thread of each. Sweeps are left out: they are one running line of thread at any size. */
function print(strokes: Stitching[], box: THREE.Box2, px: number, pad: number) {
    const w = Math.ceil((box.max.x - box.min.x) / px) + 2 * pad, h = Math.ceil((box.max.y - box.min.y) / px) + 2 * pad, data = new Uint8Array(w * h), by = new Float32Array(w * h).fill(-1)
    const spools: (string | undefined)[] = []
    let pen = -1
    for (const { at: p, kin, idx, spool } of strokes) {
        for (let i = 0; i < idx.length; i += 3) {
            if (kin[idx[i]! * 2]) continue
            if (i % 6 === 0 && (!i || kin[idx[i]! * 2 + 1] !== kin[idx[i - 6]! * 2 + 1])) spools[++pen] = spool
            const [ax, ay, bx, by_, cx, cy] = [0, 1, 2].flatMap(j => [(p[idx[i + j]! * 2]! - box.min.x) / px + pad - 0.5, (p[idx[i + j]! * 2 + 1]! - box.min.y) / px + pad - 0.5]) as [number, number, number, number, number, number]
            for (let y = Math.max(0, Math.ceil(Math.min(ay, by_, cy))), end = Math.min(h - 1, Math.floor(Math.max(ay, by_, cy))); y <= end; y++) {
                let lo = Infinity, hi = -Infinity
                for (const [x0, y0, x1, y1] of [[ax, ay, bx, by_], [bx, by_, cx, cy], [cx, cy, ax, ay]] as const) {
                    if (y < Math.min(y0, y1) || y > Math.max(y0, y1) || y0 === y1) continue
                    const x = x0 + (y - y0) / (y1 - y0) * (x1 - x0)
                    lo = Math.min(lo, x)
                    hi = Math.max(hi, x)
                }
                for (let i = y * w + Math.max(0, Math.ceil(lo)), last = y * w + Math.min(w - 1, Math.floor(hi)); i <= last; i++) {
                    if (by[i] === pen) continue
                    by[i] = pen
                    data[i]!++
                }
            }
        }
    }
    return { data, by, spools, w, h }
}

/** The share of the strokes' edges that cannot be seen, because what is beside them is another stroke in the same thread. */
function merged({ by, spools, w, h }: ReturnType<typeof print>) {
    let open = 0, lost = 0
    for (let i = 0; i < w * (h - 1); i++) {
        for (const j of [i + 1, i + w]) {
            const a = by[i]!, b = by[j]!
            if (a === b) continue
            if (a >= 0 && b >= 0 && spools[a] === spools[b]) lost++
            else open++
        }
    }
    return lost / (open + lost || 1)
}

/** Squared distance, in dots, from every dot to the nearest one where `on` holds (Felzenszwalb and Huttenlocher). */
function distance(w: number, h: number, on: (i: number) => boolean): Float32Array {
    const d = new Float32Array(w * h), n = Math.max(w, h), f = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1), FAR = 1e9
    for (let i = 0; i < d.length; i++) d[i] = on(i) ? 0 : FAR
    const line = (from: number, step: number, len: number) => {
        for (let q = 0; q < len; q++) f[q] = d[from + q * step]!
        let k = 0
        v[0] = 0
        z[0] = -Infinity
        z[1] = Infinity
        for (let q = 1; q < len; q++) {
            let s: number
            while ((s = (f[q]! + q * q - f[v[k]!]! - v[k]! * v[k]!) / (2 * (q - v[k]!))) <= z[k]!) k--
            v[++k] = q
            z[k] = s
            z[k + 1] = Infinity
        }
        k = 0
        for (let q = 0; q < len; q++) {
            while (z[k + 1]! < q) k++
            d[from + q * step] = (q - v[k]!) ** 2 + f[v[k]!]!
        }
    }
    for (let x = 0; x < w; x++) line(x, w, h)
    for (let y = 0; y < h; y++) line(y * w, 1, w)
    return d
}

/** Marks the parts of a shape a round brush `across` dots wide cannot reach. Square corners are let off. */
function narrow(w: number, h: number, shape: (i: number) => boolean, across: number): (i: number) => boolean {
    const r = across / 2, inside = distance(w, h, i => !shape(i)), middle = distance(w, h, i => inside[i]! >= r * r), reach = 2 * r * r
    return i => shape(i) && middle[i]! > reach
}

/**
 * Measure the artwork as the product carries it. It keeps its proportions from size to size, so detail is judged
 * on the smallest, where it is finest.
 */
export function measure(art: THREE.Group, making: Product['making'], limit = LIMITS[making.cloth]): Report {
    const { cloth, sizes, room, clear, largest, shades } = making, scales = Object.entries(sizes).sort(([, a], [, b]) => a - b), least = scales[0]![1], most = scales.at(-1)![1]
    const strokes = stitching(art).filter(s => !s.print), whole = new THREE.Box2(), v = new THREE.Vector2(), turn = art.rotation.z
    let edge = Infinity, column = 0, line = 0
    for (const { at, idx, kin } of strokes) {
        for (let i = 0; i < idx.length; i++) {
            v.set(at[idx[i]! * 2]!, at[idx[i]! * 2 + 1]!).rotateAround(ORIGIN, turn).add(art.position as unknown as THREE.Vector2)
            whole.expandByPoint(v)
            edge = Math.min(edge, room(v.x, v.y))
        }
        for (let i = 0; i < idx.length; i += 6) { // from the middle of one pair of edge points to the middle of the next
            const a = idx[i]! * 2, c = idx[i + 2]! * 2
            const long = Math.hypot(at[c]! + at[c + 2]! - at[a]! - at[a + 2]!, at[c + 1]! + at[c + 3]! - at[a + 1]! - at[a + 3]!) / 2
            if (kin[a]) line += long * (kin[a] === TRIPLE ? 3 : 1)
            else column += long
        }
    }
    // seven dots to the finest limit, at the smallest size
    const box = art.userData.box as THREE.Box2, px = Math.min(limit.line, limit.gap) / 10 / least / 7, dots = (mm: number) => mm / 10 / least / px
    const pad = Math.ceil(dots(limit.gap)) * 2 // open cloth all round, or the picture's own edge would look like a gap
    const printed = print(strokes, box, px, pad), { data, w, h } = printed, hidden = merged(printed)
    const thin = narrow(w, h, i => data[i]! > 0, dots(limit.line)), shut = narrow(w, h, i => !data[i], dots(limit.gap))
    let sewn = 0, laid = 0
    const bad = [0, 0, 0, 0]
    for (let i = 0; i < data.length; i++) {
        const deep = data[i]!, mark = shut(i) ? 2 : deep > 2 ? 3 : thin(i) ? 1 : 0
        if (deep) sewn++
        laid += deep
        bad[mark]!++
        data[i] = mark
    }
    const heights = art.userData.letters as number[], made = art.userData.made as Made[] | undefined ?? heights.map((): Made => 'satin')
    const letter = Math.min(...heights.filter((_, i) => made[i] === 'satin')) * 10, across = whole.getSize(v).toArray().sort((a, b) => a - b) as [number, number]
    const share = (n: number) => n / sewn, pct = (n: number) => `${(share(n) * 100).toFixed(1)}%`
    const judge = (fine: boolean, say: string, advice: string): Finding => fine ? { verdict: 'ok', say } : { verdict: 'fix', say: `${say}. ${advice}` }
    const hoops = (s: number) => Math.ceil(across[0] * s / FIELD[0]) * Math.ceil(across[1] * s / FIELD[1])
    let files = 0, first = 0
    for (const [, s] of scales) {
        if (files && s <= first * (1 + RESIZE) / (1 - RESIZE)) continue
        files++
        first = s
    }
    // the whole design is printed first, so where thread stops short the print carries the shape
    const under = made.includes('print'), layers = share(bad[3]!)
    const detail = (fine: boolean, say: string): Finding => fine || !under ? judge(fine, say, 'Make it bigger, or write it again') : { verdict: 'ask', say: `${say}. The print underneath shows it: have the strokes sewn a little narrow` }
    const layered: Finding = layers <= SLACK
        ? { verdict: 'ok', say: `${pct(bad[3]!)} is three layers deep or more` }
        : { verdict: 'ask', say: `${pct(bad[3]!)} is three layers deep or more. The stitch file has to leave out what is hidden underneath` }
    const spare = edge * least - clear, small = scales.length > 1 ? ` on ${scales[0]![0]}` : ''
    const findings = [
        judge(letter * least >= limit.letter, `Smallest letters ${(letter * least).toFixed(1)} mm high${small}, at least ${limit.letter}`, `Needs a design at least ${((whole.max.x - whole.min.x) * limit.letter / letter).toFixed(0)} cm across`),
        detail(share(bad[1]!) <= SLACK, `${pct(bad[1]!)} of the lettering is thinner than ${limit.line} mm${small}`),
        detail(share(bad[2]!) <= SLACK, `${pct(bad[2]!)} closes up, in gaps under ${limit.gap} mm${small}`),
        layered,
        judge(spare >= 0, spare >= 0 ? `Clear of every seam and edge by ${((spare + clear) * 10).toFixed(0)} mm${small}` : `Comes ${(-spare * 10).toFixed(1)} mm too close to a seam or edge${small}`, 'Make it smaller, or move it'),
    ]
    const lost = `${(hidden * 100).toFixed(0)}% of the strokes' edges lie on other strokes in the same thread`
    findings.push(hidden <= MERGED ? { verdict: 'ok', say: lost } : { verdict: 'ask', say: `${lost}, so letters can run together. The file from pnpm artwork leaves cloth between them. Ask for that, and judge it on a sewn sample` })
    if (largest) {
        const [w, h] = whole.getSize(new THREE.Vector2()).multiplyScalar(most).toArray(), fits = w <= largest[0] && h <= largest[1]
        findings.push(judge(fits, `${w.toFixed(1)} x ${h.toFixed(1)} cm, the maker takes ${largest.join(' x ')}`, 'Turn it, or make it smaller'))
    }
    const spools = art.userData.spools as string[] | undefined // only rings differ in thread
    if (shades && spools) {
        const used = new Set(spools).size
        findings.push(judge(used <= shades.most, used > 1 ? `Thread, from the outside in: ${spools.join(', ')}` : `Thread: ${spools[0]}, every ring`, `That is ${used}, and the maker takes ${shades.most}`))
    }
    // too fine for a needle is not always too fine for a loom
    if (cloth === 'twill' && !under && limit !== LIMITS.woven && findings.slice(0, 3).some(f => f.verdict === 'fix')
        && measure(art, making, LIMITS.woven).findings.slice(0, 3).every(f => f.verdict === 'ok')) findings.push({ verdict: 'ask', say: 'Woven instead of embroidered would hold this detail. It is flat, without raised thread' })
    for (const how of ['print', 'line'] as const) {
        const rings = made.flatMap((m, i) => m === how ? [i] : [])
        if (!rings.length) continue
        const [first, last] = [rings[0]! + 1, rings.at(-1)! + 1], mm = rings.map(i => (heights[i]! * 10 * least).toFixed(1)), which = first === last ? `Ring ${first} is` : `Rings ${first} to ${last} are`
        findings.push({ verdict: 'ask', say: how === 'print' ? `${which} printed, with letters ${mm[0]} to ${mm.at(-1)} mm high. Under 2 mm they are texture, not words` : `${which} sewn as a single line, with letters ${mm.at(-1)} mm high${small}` })
    }
    if (hoops(most) > 1) findings.push({ verdict: 'ask', say: `Needs the hoop moved: ${scales.map(([name, s]) => `${name} ${hoops(s)}`).join(', ')} placements on a ${FIELD.join(' x ')} cm machine. The joins can show` })
    if (files > 1) findings.push({ verdict: 'ask', say: `${files} stitch files, because one can only be resized by ${RESIZE * 100}% either way` })
    return {
        sizes: scales.map(([name, s]) => ({
            name, width: (whole.max.x - whole.min.x) * s, height: (whole.max.y - whole.min.y) * s, letter: letter * s,
            // out and back for every step along a column, a row of small stitches under it, and nothing sewn where another letter covers it
            stitches: Math.round(s * 10 * (column * sewn / laid * (2 / STITCH + 1 / 2.4) + line / 2.5) / 100) * 100,
        })),
        findings,
        marks: { data, w, h, pad },
    }
}
