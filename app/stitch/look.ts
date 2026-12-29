import * as THREE from 'three'
import type { Finding } from './sewable'
import type { NumberKey, Settings } from './settings'

/**
 * What makes a ring ours. Olive chose these on 2026-12-29. A design is made to fit a product by changing its size,
 * its place or its writing (`seed`), never these. Only Studio and `pnpm sewable` load this; the shop does not.
 */

/** The range of every ring she has settled on, from her own saved settings. */
export const RING: Partial<Record<NumberKey, [label: string, from: number, to: number]>> = {
    phrases: ['names on the outer ring', 7, 7],
    rings: ['rings', 4, 10],
    pitch: ['ring spacing', 3.25, 3.9],
    shrink: ['letters shrink inward', 0.83, 0.92],
    gap: ['letter spacing', -0.91, -0.5],
    weight: ['stroke weight', 1.39, 1.6],
    tall: ['tall stems', 1.35, 1.6],
}
/** The hoodie and patch she called off centre reach 4.5% and 5.6% further one way than the other. */
const LEAN = 0.03
/** The patch she called awkwardly spaced varies by 12% around the ring. The ones she kept vary by 3 to 8%. */
const UNEVEN = 0.085

/** Where the lettering sits and how evenly it goes round, from the stitching itself. Sweeps are too faint to count. */
function balance(art: THREE.Group, size: number) {
    const WAYS = 36, reach = new Float64Array(WAYS), ways = Array.from(reach, (_, i) => [Math.cos(i / WAYS * 2 * Math.PI), Math.sin(i / WAYS * 2 * Math.PI)] as const)
    const sectors = new Float64Array(48), seen = new Set<THREE.BufferGeometry>(), p = [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()] as const
    art.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || seen.has(o.geometry)) return
        seen.add(o.geometry)
        const at = o.geometry.getAttribute('position'), kin = o.geometry.getAttribute('aK'), idx = o.geometry.index!.array
        for (let i = 0; i < idx.length; i += 3) {
            if (kin.getX(idx[i]!)) continue
            p.forEach((q, j) => q.set(at.getX(idx[i + j]!), at.getY(idx[i + j]!)).multiplyScalar(art.scale.x))
            for (let w = 0; w < WAYS; w++) reach[w] = Math.max(reach[w]!, p[0].x * ways[w]![0] + p[0].y * ways[w]![1])
            const [a, b, c] = p, area = Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2
            const round = Math.atan2(a.y + b.y + c.y, a.x + b.x + c.x) / Math.PI / 2
            sectors[Math.floor((round + 1) % 1 * 48)]! += area
        }
    })
    // overlapping slices, so it does not matter where they start
    const slices = sectors.map((a, i) => a + sectors[(i + 1) % 48]!), mean = slices.reduce((sum, a) => sum + a, 0) / 48
    return {
        // how much further it reaches one way than the opposite way, at worst
        lean: Math.max(...reach.map((far, i) => far - reach[(i + WAYS / 2) % WAYS]!)) / size,
        uneven: Math.sqrt(slices.reduce((sum, a) => sum + (a - mean) ** 2, 0) / 48) / mean,
    }
}

/** Is it still our ring? Nothing to say about a single line of lettering. `placed` is false behind the page, where there is nothing to be centred on. */
export function look(art: THREE.Group, S: Settings, placed = true): Finding[] {
    if (S.art !== 'circle') return []
    const broken = Object.entries(RING).filter(([key, [, from, to]]) => S[key as NumberKey] < from || S[key as NumberKey] > to)
    const { lean, uneven } = balance(art, S.size), pct = (n: number) => `${(n * 100).toFixed(1)}%`
    const judge = (ok: boolean, say: string): Finding => ({ verdict: ok ? 'ok' : 'fix', say })
    return [
        ...broken.length
            ? broken.map(([key, [label, from, to]]) => judge(false, `${label} is ${S[key as NumberKey]}, ours is ${from === to ? from : `${from} to ${to}`}`))
            : [judge(true, 'Lettering and rings as chosen')],
        ...placed ? [judge(lean <= LEAN, `${pct(lean)} off centre, at most ${pct(LEAN)}`)] : [],
        judge(uneven <= UNEVEN, `${pct(uneven)} uneven around the ring, at most ${pct(UNEVEN)}`),
    ]
}
