import raw from './letters.json'
import type { Settings } from './settings'

/** A pen stroke: centre x, centre y, half-nib x, half-nib y for each point. x-height is 5. */
export type Stroke = Float32Array
export interface Take { heavy: Stroke[], hair: Stroke[] }
export interface Letter extends Take { x: number, lift: number }
export type Random = ReturnType<typeof random>

// stored as the ribbon's two edges, in hundredths
export const decode = (s: number[]): Stroke => {
    const o = new Float32Array(s.length)
    for (let i = 0; i < s.length; i += 4) {
        const [ax, ay, bx, by] = [s[i]!, s[i + 1]!, s[i + 2]!, s[i + 3]!]
        o.set([(ax + bx) / 200, (ay + by) / 200, (ax - bx) / 200, (ay - by) / 200], i)
    }
    return o
}
/** letter -> [plain takes, takes with tall stems and sweeps] */
type Pool = Record<string, Take[][]>
/** What a line can be written in. The pen is always here; the trees are heavy, so they are only fetched for a design that uses them. */
export const FONTS: { pen: Pool, trees?: Pool } = {
    pen: Object.fromEntries(Object.entries(raw).map(([ch, sets]) => [ch, sets.map(takes => takes.map(t => ({ heavy: t.h.map(decode), hair: t.f.map(decode) })))])),
}
/** Have a font ready before anything is written in it. */
export async function fetchFont(font: Settings['font']) {
    if (font === 'trees') FONTS.trees ??= (await import('./treefont')).trees
}

export function random(seed: number) {
    let a = seed >>> 0
    const u = () => {
        a = a + 0x6D2B79F5 | 0
        let t = Math.imul(a ^ a >>> 15, 1 | a)
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
        return ((t ^ t >>> 14) >>> 0) / 4294967296
    }
    return { u, n: () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(6.2832 * u()) }
}

/** Slowly wandering value: neighbouring letters share a mood, unlike white noise. */
function drift(r: Random, sd: number, keep = 0.72) {
    let v = r.n() * sd
    return () => v = keep * v + Math.sqrt(1 - keep * keep) * r.n() * sd
}

/** Left and right reach of a letter per height row, for spacing by eye rather than by box. */
function edges(heavy: Stroke[]) {
    const lo = new Float64Array(14).fill(9), hi = new Float64Array(14).fill(-9)
    for (const s of heavy) for (let i = 0; i < s.length; i += 4) for (let k = -1; k <= 1; k++) {
        const x = s[i]! + k * s[i + 2]!, j = Math.min(13, Math.max(0, (s[i + 1]! + k * s[i + 3]! + 1) * 2 | 0))
        lo[j] = Math.min(lo[j]!, x)
        hi[j] = Math.max(hi[j]!, x)
    }
    const near = (a: Float64Array, pick: (...n: number[]) => number) => a.map((_, j) => pick(a[Math.max(0, j - 1)]!, a[j]!, a[Math.min(13, j + 1)]!))
    return [near(lo, Math.min), near(hi, Math.max)] as const
}

/** Write one line: letters with their x position, and the width the line takes when it repeats. */
export function write(text: string, S: Settings, r: Random, tall: boolean): { letters: Letter[], width: number } {
    const pool = FONTS[S.font]
    if (!pool) throw new Error(`fetchFont('${S.font}') has to finish first`)
    const L = S.loose, ds = drift(r, 0.035 * L), dz = drift(r, 0.045 * L), dy = drift(r, 0.13 * L), dg = drift(r, 0.05 * L), wander = drift(r, 0.24 * L, 0.9)
    const bags: Record<string, Take[]> = {}, letters: Letter[] = []
    let x = 0, prev: Float64Array | null = null, sp = 0
    for (const ch of text) {
        if (ch === ' ') {
            sp += S.space + r.n() * 0.08 * L
            continue
        }
        // every take of a letter is used once before any is used again, so no two neighbours are copies
        let bag = bags[ch]
        if (!bag?.length) {
            bag = bags[ch] = pool[ch]![+tall]!.slice()
            for (let i = bag.length - 1; i > 0; i--) {
                const j = r.u() * (i + 1) | 0;
                [bag[i], bag[j]] = [bag[j]!, bag[i]!]
            }
        }
        const take = bag.pop()!, first = !prev || sp > 0
        const sl = S.slant + ds(), z = 1 + dz(), wide = S.width * (1 + r.n() * 0.055 * L), high = S.tall * (1 + r.n() * 0.08 * L), nib = S.weight * z
        const shape = (s: Stroke) => {
            const o = new Float32Array(s.length)
            for (let i = 0; i < s.length; i += 4) {
                const y = s[i + 1]! > 5 ? 5 + (s[i + 1]! - 5) * high : s[i + 1]!
                o[i] = (s[i]! * wide + sl * y) * z
                o[i + 1] = y * z
                o[i + 2] = (s[i + 2]! + sl * s[i + 3]!) * nib
                o[i + 3] = s[i + 3]! * nib
            }
            return o
        }
        const heavy = take.heavy.map(shape)
        const sweep = tall && (S.font !== 'pen' || ch !== 's' || first) && r.u() < S.flourish // an entry sweep mid-word would cut through its neighbour
        const [lo, hi] = edges(heavy)
        if (prev) {
            let m = -99
            for (let j = 0; j < 14; j++) m = Math.max(m, prev[j]! - lo[j]!)
            x += m + S.gap + dg() + sp
        }
        else x = -Math.min(...lo)
        letters.push({ x, heavy, hair: sweep ? take.hair.map(shape) : [], lift: dy() + wander() })
        prev = hi.map(v => v > -8 ? v : -9)
        sp = 0
    }
    return { letters, width: x + Math.max(...prev!.subarray(0, 13)) + S.gap + S.space }
}
