import * as THREE from 'three'
import type { Letter, Random, Stroke } from './letters'
import { look, type Field, NO_FIELD } from './material'

/** Maps a letter's x, a point's offset from it, and height above the baseline to the sewing surface. */
export type Place = (x: number, dx: number, y: number) => [number, number]
export const flat: Place = (x, dx, y) => [x + dx, y]

export interface Sewn { geometry: THREE.BufferGeometry, box: THREE.Box2, reach: number }

/** How a line too fine for satin is sewn: once over, which shows as dashes, or three times, which closes them up. */
export const RUNNING = 1, TRIPLE = 2

/** Sew strokes into ribbons of geometry. T is the thread's width in the units `place` returns. */
export function sew(letters: Letter[], place: Place, T: number, r: Random, line: typeof RUNNING | typeof TRIPLE = RUNNING): Sewn {
    const pos: number[] = [], uv: number[] = [], tan: number[] = [], wid: number[] = [], kin: number[] = [], pack: number[] = [], idx: number[] = []
    const box = new THREE.Box2(), v = new THREE.Vector2()
    let reach = 0
    const stroke = (x: number, lift: number, s: Stroke, hair: 0 | typeof line) => {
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
        const base = pos.length / 3, id = r.u(), off = r.u() * T, dir = new Float64Array(2 * n), lean = new Float64Array(n)
        let tx = 1, ty = 0, rows = 0
        for (let i = 0; i < n; i++) {
            const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), ex = M[2 * b]! - M[2 * a]!, ey = M[2 * b + 1]! - M[2 * a + 1]!, l = Math.hypot(ex, ey)
            if (l > 1e-9) {
                tx = ex / l
                ty = ey / l
            }
            dir[2 * i] = tx
            dir[2 * i + 1] = ty
            lean[i] = N[2 * i]! * tx + N[2 * i + 1]! * ty
        }
        const row = (i: number, k: number) => {
            const j = Math.min(n - 1, i + 1), mix = (v: Float64Array, a: number, b: number) => v[a]! + (v[b]! - v[a]!) * k
            const nx = mix(N, 2 * i, 2 * j), ny = mix(N, 2 * i + 1, 2 * j + 1), dx = mix(dir, 2 * i, 2 * j), dy = mix(dir, 2 * i + 1, 2 * j + 1), d = Math.hypot(dx, dy) || 1, across = (dx * ny - dy * nx) / d
            for (const e of [1, -1]) {
                v.set(mix(M, 2 * i, 2 * j) + e * nx, mix(M, 2 * i + 1, 2 * j + 1) + e * ny)
                if (!hair) { // sizes are measured on the letters; faint sweeps may overhang
                    box.expandByPoint(v)
                    reach = Math.max(reach, v.length())
                }
                pos.push(v.x, v.y, 0)
                uv.push(e, mix(along, i, j) + off, mix(lean, i, j)) // across, along, and how far along each edge runs ahead
                tan.push(dx / d, dy / d)
                wid.push(Math.abs(across), across < 0 ? -1 : 1)
                kin.push(hair, id)
            }
            if (rows++) {
                const q = base + 2 * rows - 2
                idx.push(q - 2, q - 1, q, q - 1, q + 1, q)
            }
        }
        for (let i = 0; i < n; i++) {
            row(i, 0)
            // where the pen turns, one flat piece would kink the threads instead of fanning them round: cut it finer
            const cuts = i < n - 1 ? Math.min(12, Math.ceil(Math.abs(lean[i + 1]! - lean[i]!) * 2 / T)) : 0
            for (let k = 1; k < cuts; k++) row(i, k / cuts)
        }
        // how tightly threads lie at each edge point: 1 side by side, less where a turn fans them out, more where it crowds them
        for (let i = 0; i < rows; i++) for (const e of [0, 1]) {
            const a = base + 2 * Math.max(0, i - 1) + e, b = base + 2 * Math.min(rows - 1, i + 1) + e
            pack.push(Math.min(8, Math.abs(uv[3 * b + 1]! + uv[3 * b]! * uv[3 * b + 2]! - uv[3 * a + 1]! - uv[3 * a]! * uv[3 * a + 2]!) / Math.max(1e-9, Math.hypot(pos[3 * b]! - pos[3 * a]!, pos[3 * b + 1]! - pos[3 * a + 1]!))))
        }
    }
    for (const it of letters) {
        for (const s of it.hair) stroke(it.x, it.lift, s, line)
        for (const s of it.heavy) stroke(it.x, it.lift, s, 0)
    }
    const geometry = new THREE.BufferGeometry()
    for (const [name, a, n] of [['position', pos, 3], ['aUV', uv, 3], ['aT', tan, 2], ['aW', wid, 2], ['aK', kin, 2], ['aPack', pack, 1]] as const) geometry.setAttribute(name, new THREE.Float32BufferAttribute(a, n))
    geometry.setIndex(idx)
    return { geometry, box, reach }
}

/** The sewn piece as two layers: the shadow it drops on whatever is beneath, then the thread itself. */
export function threads(sewn: Sewn, T: number, dim = 1, field: Field = NO_FIELD): THREE.Mesh[] {
    return [1, 0].map(pass => new THREE.Mesh(sewn.geometry, look(VERT, FRAG, { uThread: { value: T }, uDim: { value: dim }, uPass: { value: pass } }, field)))
}

const VERT = /* glsl */`
attribute vec3 aUV; attribute vec2 aT, aW, aK; attribute float aPack;
uniform float uPass, uThread;
varying vec2 vT, vW, vPack; varying vec3 vP, vUV; varying float vThread; flat varying vec2 vK;
void main() {
    float grow = length(modelMatrix[0].xyz);
    vThread = max(uThread, bold * uPixel / grow);
    vPack = vec2(aPack, aPack / (vThread * grow)); // as sewn, and in threads per cm
    vec4 p = modelMatrix * vec4(position, 1.); p.xy -= lamp(p.xyz).xy / 1.6 * reach * uPass;
    vP = p.xyz; vUV = aUV; vW = aW; vK = aK; vT = mat2(modelMatrix[0].xy, modelMatrix[1].xy) * aT;
    gl_Position = projectionMatrix * viewMatrix * p;
}`

const FRAG = /* glsl */`
uniform float uThread, uDim, uPass;
varying vec2 vT, vW, vPack; varying vec3 vP, vUV; varying float vThread; flat varying vec2 vK;
void main() {
    float u = vUV.x, au = abs(u), fu = fwidth(u), run = step(.5, vK.x), triple = step(1.5, vK.x);
    vec2 t = normalize(vT), p = vec2(-t.y, t.x);
    float cols = max(vW.x, 1e-5) / vThread, ph = (vUV.y + u * vUV.z) / vThread;
    // drawn thicker than it is: its frayed ends stay true to size, and it rounds less so the letters keep their light
    float grown = 1. - uThread / vThread, ridge = relief * (1. - .5 * grown);
    // threads crossed from one pixel to the next. Below five pixels each they start to melt into a smooth column, and at two
    // and a half they are gone: any sharper and their grooves cut the letters up. So they do where a turn fans them wide
    // apart, which would stand out as dark specks
    float per = max(vPack.y * sqrt(.5 * (dot(dFdx(vP.xy), dFdx(vP.xy)) + dot(dFdy(vP.xy), dFdy(vP.xy)))), length(vec2(dFdx(ph), dFdy(ph))));
    float fine = clamp(2. - per * 5.1, 0., 1.) * smoothstep(.35, .75, vPack.x);
    vec2 dome = p * vW.y * u * relief, bend = slope(vP.xy);
    // the twist of the strand itself, only where there are pixels enough to draw it
    float ply = u * cols * 1.1, plied = twist * relief * (1. - smoothstep(.1, .2, fwidth(ply)));
    vec3 L = normalize(lamp(vP)), V = normalize(cameraPosition - vP), H = normalize(L + V);
    // each pixel is an average over its own width and a little beyond, as through a lens. One sample apiece beats against
    // the pixel grid and shows as moire
    float ink = 0., cover = 0., near_ = reaching(vP);
    for (int i = -2; i <= 2; i++) {
        float x = float(i) / 3., w = 1. - abs(x), q = ph + x * per, f = fract(q) - .5;
        float h = .25 + .5 * hash(floor(q) + vK.y * 91.7); // threads differ a little: much more and they gather into bands
        // silhouette: the pen stroke, each thread ending a hair short of the edge at its own place
        float edge = max(1. - fray * h * fine * (1. - run) / max(cols / (1. - grown * .85), .8), .4), dash = fract(q / 3.4);
        float a = w * (1. - smoothstep(edge - fu * 1.5, edge, au));
        a *= mix(1., smoothstep(0., .04, dash) * (1. - smoothstep(.8, .84, dash)), run * (1. - triple) * fine);
        cover += a;
        if (uPass > .5) continue;
        // satin: round threads side by side along the stroke, the column rounding over where the needle dives at its edges
        vec2 tilt = t * f * 2. * ridge * fine + dome * (exp(-(1. - au) * cols / 1.3) + .3) + p * sin(6.2832 * (ply + h * 9.)) * plied * fine;
        // running stitch: one round thread lying along the line. Sewn three times, its passes fill each other's dips
        tilt = mix(tilt, dome * 1.5 + t * (smoothstep(.6, .84, dash) - (1. - smoothstep(0., .2, dash))) * relief * (1. - .8 * triple) * fine, run);
        vec3 N = normalize(vec3(tilt - bend, 1.)), F = vec3(mix(p, t, run), 0.);
        F = normalize(F - N * dot(N, F));                                  // the way the fibres run
        float fh = dot(F, H), groove = 1. - .55 * fine * (1. - run) * pow(abs(f) * 2., 2.5);
        float shine = pow(max(1. - fh * fh, 0.), gloss) * smoothstep(-.1 - soft, .35, dot(N, L));   // thread shines across its fibres
        ink += a * groove * (1. + vary * (h - .5) * fine) * (shade * (amb + key * facing(N, L) * near_) + sheen * shine * near_);
    }
    float a = cover / 3.;
    if (uPass > .5) { gl_FragColor = vec4(0., 0., 0., a * shadow * (1. - .5 * au * au)); return; }
    gl_FragColor = vec4(display(ink / max(cover, 1e-4) * uDim * (1. - .3 * pow(au, 6.))), a);
}`
