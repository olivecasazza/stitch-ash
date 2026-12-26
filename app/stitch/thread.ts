import * as THREE from 'three'
import type { Letter, Random, Stroke } from './letters'
import { look, type Field, NO_FIELD } from './material'

/** Maps a letter's x, a point's offset from it, and height above the baseline to the sewing surface. */
export type Place = (x: number, dx: number, y: number) => [number, number]
export const flat: Place = (x, dx, y) => [x + dx, y]

export interface Sewn { geometry: THREE.BufferGeometry, box: THREE.Box2, reach: number }

/** Sew strokes into ribbons of geometry. T is the thread's width in the units `place` returns. */
export function sew(letters: Letter[], place: Place, T: number, r: Random): Sewn {
    const pos: number[] = [], uv: number[] = [], tan: number[] = [], wid: number[] = [], kin: number[] = [], idx: number[] = []
    const box = new THREE.Box2(), v = new THREE.Vector2()
    let reach = 0
    const stroke = (x: number, lift: number, s: Stroke, hair: 0 | 1) => {
        const n = s.length / 4
        if (n < 2) return
        const M = new Float64Array(2 * n), N = new Float64Array(2 * n), along = new Float64Array(n)
        for (let i = 0; i < n; i++) {
            const [cx, cy, hx, hy] = [s[4 * i]!, s[4 * i + 1]! + lift, s[4 * i + 2]!, s[4 * i + 3]!]
            const a = place(x, cx + hx, cy + hy), b = place(x, cx - hx, cy - hy)
            M[2 * i] = (a[0] + b[0]) / 2
            M[2 * i + 1] = (a[1] + b[1]) / 2
            let nx = (a[0] - b[0]) / 2, ny = (a[1] - b[1]) / 2
            const l = Math.hypot(nx, ny)
            if (hair && l < T / 2 && l > 1e-9) { // a hairline is never thinner than one thread
                nx *= T / 2 / l
                ny *= T / 2 / l
            }
            N[2 * i] = nx
            N[2 * i + 1] = ny
            if (i) along[i] = along[i - 1]! + Math.hypot(M[2 * i]! - M[2 * i - 2]!, M[2 * i + 1]! - M[2 * i - 1]!)
        }
        const base = pos.length / 3, id = r.u(), off = r.u() * T
        let tx = 1, ty = 0
        for (let i = 0; i < n; i++) {
            const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), ex = M[2 * b]! - M[2 * a]!, ey = M[2 * b + 1]! - M[2 * a + 1]!, l = Math.hypot(ex, ey)
            if (l > 1e-9) {
                tx = ex / l
                ty = ey / l
            }
            const nx = N[2 * i]!, ny = N[2 * i + 1]!, lean = nx * tx + ny * ty, across = tx * ny - ty * nx
            for (const e of [1, -1]) {
                v.set(M[2 * i]! + e * nx, M[2 * i + 1]! + e * ny)
                if (!hair) { // sizes are measured on the letters; faint sweeps may overhang
                    box.expandByPoint(v)
                    reach = Math.max(reach, v.length())
                }
                pos.push(v.x, v.y, 0)
                uv.push(e, along[i]! + e * lean + off)
                tan.push(tx, ty)
                wid.push(Math.abs(across), across < 0 ? -1 : 1)
                kin.push(hair, id)
            }
            if (i) {
                const q = base + 2 * i
                idx.push(q - 2, q - 1, q, q - 1, q + 1, q)
            }
        }
    }
    for (const it of letters) {
        for (const s of it.hair) stroke(it.x, it.lift, s, 1)
        for (const s of it.heavy) stroke(it.x, it.lift, s, 0)
    }
    const geometry = new THREE.BufferGeometry()
    for (const [name, a, n] of [['position', pos, 3], ['aUV', uv, 2], ['aT', tan, 2], ['aW', wid, 2], ['aK', kin, 2]] as const) geometry.setAttribute(name, new THREE.Float32BufferAttribute(a, n))
    geometry.setIndex(idx)
    return { geometry, box, reach }
}

/** The sewn piece as two layers: the shadow it drops on whatever is beneath, then the thread itself. */
export function threads(sewn: Sewn, T: number, dim = 1, field: Field = NO_FIELD): THREE.Mesh[] {
    return [1, 0].map(pass => new THREE.Mesh(sewn.geometry, look(VERT, FRAG, { uThread: { value: T }, uDim: { value: dim }, uPass: { value: pass } }, field)))
}

const VERT = /* glsl */`
attribute vec2 aUV, aT, aW, aK;
uniform float uPass, uThread;
varying vec2 vUV, vT, vW, vK; varying vec3 vP; varying float vThread;
void main() {
    vThread = max(uThread, bold * uPixel / length(modelMatrix[0].xyz));
    vec4 p = modelMatrix * vec4(position, 1.); p.xy -= lamp(p.xyz).xy / 1.6 * reach * uPass;
    vP = p.xyz; vUV = aUV; vW = aW; vK = aK; vT = mat2(modelMatrix[0].xy, modelMatrix[1].xy) * aT;
    gl_Position = projectionMatrix * viewMatrix * p;
}`

const FRAG = /* glsl */`
uniform float uThread, uDim, uPass;
varying vec2 vUV, vT, vW, vK; varying vec3 vP; varying float vThread;
void main() {
    float u = vUV.x, au = abs(u), fu = fwidth(u), run = step(.5, vK.x);
    vec2 t = normalize(vT), p = vec2(-t.y, t.x);
    float cols = max(vW.x, 1e-5) / vThread, ph = vUV.y / vThread;
    // threads melt into a smooth column before they get finer than two pixels, judged by their true size as
    // well as their spacing: where the pen turns, a few fan wide apart and would stand out as dark specks
    float fine = clamp(2. - max(fwidth(ph), fu * cols) * 4., 0., 1.);
    // drawn thicker than it is: its frayed ends stay true to size, and it rounds less so the letters keep their light
    float grown = 1. - uThread / vThread, ridge = relief * (1. - .5 * grown);
    float f = fract(ph) - .5, h = hash(floor(ph) + vK.y * 91.7);
    // silhouette: the pen stroke, each thread ending a hair short of the edge at its own place
    float edge = max(1. - fray * h * fine * (1. - run) / max(cols / (1. - grown * .85), .8), .4);
    float a = 1. - smoothstep(edge - fu * 1.5, edge, au);
    float dash = fract(ph / 3.4), fd = fwidth(ph) / 3.4;
    a *= mix(1., smoothstep(0., fd + .04, dash) * (1. - smoothstep(.8 - fd, .84, dash)), run * fine);
    if (uPass > .5) { gl_FragColor = vec4(0., 0., 0., a * shadow * (1. - .5 * au * au)); return; }
    // satin: round threads side by side along the stroke, the column rounding over where the needle dives at its edges
    vec2 tilt = t * f * 2. * ridge * fine + p * vW.y * u * (exp(-(1. - au) * cols / 1.3) + .3) * relief
        + p * sin(6.2832 * (u * cols * 1.1 + h * 9.)) * twist * relief * fine * clamp(1.5 - fwidth(u * cols) * 3., 0., 1.);
    // running stitch: one round thread lying along the line
    tilt = mix(tilt, p * vW.y * u * 1.5 * relief + t * (smoothstep(.6, .84, dash) - (1. - smoothstep(0., .2, dash))) * relief * fine, run);
    vec3 N = normalize(vec3(tilt - slope(vP.xy), 1.)), F = vec3(mix(p, t, run), 0.);
    F = normalize(F - N * dot(N, F));                                  // the way the fibres run
    vec3 L = normalize(lamp(vP)), V = normalize(cameraPosition - vP), H = normalize(L + V);
    float near_ = reaching(vP), lit = facing(N, L) * near_, fh = dot(F, H);
    float shine = pow(max(1. - fh * fh, 0.), gloss) * smoothstep(-.1 - soft, .35, dot(N, L)) * near_;   // thread shines across its fibres
    float groove = 1. - .55 * fine * (1. - run) * pow(abs(f) * 2., 2.5);
    float tone = uDim * groove * (1. - .3 * pow(au, 6.)) * (1. + vary * (h - .5) * fine);
    gl_FragColor = vec4(display(tone * (shade * (amb + key * lit) + sheen * shine)), a);
}`
