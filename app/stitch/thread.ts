import * as THREE from 'three'
import type { Letter, Random, Stroke } from './letters'
import { look, type Field, NO_FIELD } from './material'

/** Maps a letter's x, a point's offset from it, and height above the baseline to the sewing surface. */
export type Place = (x: number, dx: number, y: number) => [number, number]
export const flat: Place = (x, dx, y) => [x + dx, y]

export interface Sewn { geometry: THREE.BufferGeometry, box: THREE.Box2, reach: number }

/** How a line too fine for satin is sewn: once over, which shows as dashes, or three times, which closes them up. */
export const RUNNING = 1, TRIPLE = 2
type Line = typeof RUNNING | typeof TRIPLE

/** A stroke laid on the sewing surface: middle, half width and direction at each point, and how far one edge runs ahead of the other. */
interface Laid { n: number, hair: 0 | Line, id: number, off: number, rows: number, M: Float64Array, N: Float64Array, dir: Float64Array, along: Float64Array, lean: Float64Array }

function lay({ x, lift }: Letter, s: Stroke, hair: 0 | Line, place: Place, T: number, r: Random): Laid | undefined {
    const n = s.length / 4
    if (n < 2) return
    const M = new Float64Array(2 * n), N = new Float64Array(2 * n), dir = new Float64Array(2 * n), along = new Float64Array(n), lean = new Float64Array(n)
    for (let i = 0; i < n; i++) {
        const cx = s[4 * i]!, cy = s[4 * i + 1]! + lift, hx = s[4 * i + 2]!, hy = s[4 * i + 3]!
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
    let tx = 1, ty = 0, rows = n
    for (let i = 0; i < n; i++) {
        const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), ex = M[2 * b]! - M[2 * a]!, ey = M[2 * b + 1]! - M[2 * a + 1]!, l = Math.hypot(ex, ey)
        if (l > 1e-9) {
            tx = ex / l
            ty = ey / l
        }
        dir[2 * i] = tx
        dir[2 * i + 1] = ty
        lean[i] = N[2 * i]! * tx + N[2 * i + 1]! * ty
        if (i) rows += cuts(lean, i - 1, T) - 1
    }
    return { n, hair, id: r.u(), off: r.u() * T, rows, M, N, dir, along, lean }
}

/** Where the pen turns, one flat piece would kink the threads instead of fanning them round: it is cut into this many. */
const cuts = (lean: Float64Array, i: number, T: number) => Math.min(12, Math.max(1, Math.ceil(Math.abs(lean[i + 1]! - lean[i]!) * 2 / T)))

/** Sew strokes into ribbons of geometry. T is the thread's width in the units `place` returns. */
export function sew(letters: Letter[], place: Place, T: number, r: Random, line: Line = RUNNING): Sewn {
    const laid: Laid[] = []
    let rows = 0
    const add = (it: Letter, s: Stroke, hair: 0 | Line) => {
        const one = lay(it, s, hair, place, T, r)
        if (!one) return
        laid.push(one)
        rows += one.rows
    }
    for (const it of letters) {
        for (const s of it.hair) add(it, s, line)
        for (const s of it.heavy) add(it, s, 0)
    }
    // two points to a row, one at each edge. Studio does this at every step of a slider, so nothing here is made per point
    const pos = new Float32Array(6 * rows), uv = new Float32Array(6 * rows), tan = new Float32Array(4 * rows), wid = new Float32Array(4 * rows), kin = new Float32Array(4 * rows), pack = new Float32Array(2 * rows)
    const idx = new Uint32Array(6 * (rows - laid.length))
    let p = 0, q = 0, left = Infinity, low = Infinity, right = -Infinity, high = -Infinity, reach = 0
    for (const { n, hair, id, off, M, N, dir, along, lean } of laid) {
        const base = p
        for (let i = 0; i < n; i++) {
            const j = Math.min(n - 1, i + 1), steps = i < n - 1 ? cuts(lean, i, T) : 1
            for (let c = 0; c < steps; c++) {
                const k = c / steps, mx = M[2 * i]! + (M[2 * j]! - M[2 * i]!) * k, my = M[2 * i + 1]! + (M[2 * j + 1]! - M[2 * i + 1]!) * k
                const nx = N[2 * i]! + (N[2 * j]! - N[2 * i]!) * k, ny = N[2 * i + 1]! + (N[2 * j + 1]! - N[2 * i + 1]!) * k
                const dx = dir[2 * i]! + (dir[2 * j]! - dir[2 * i]!) * k, dy = dir[2 * i + 1]! + (dir[2 * j + 1]! - dir[2 * i + 1]!) * k, d = Math.sqrt(dx * dx + dy * dy) || 1
                const across = (dx * ny - dy * nx) / d, far = along[i]! + (along[j]! - along[i]!) * k + off, ahead = lean[i]! + (lean[j]! - lean[i]!) * k
                for (let e = 1; e >= -1; e -= 2, p++) {
                    const x = mx + e * nx, y = my + e * ny
                    if (!hair) { // sizes are measured on the letters; faint sweeps may overhang
                        left = Math.min(left, x)
                        right = Math.max(right, x)
                        low = Math.min(low, y)
                        high = Math.max(high, y)
                        reach = Math.max(reach, x * x + y * y)
                    }
                    pos[3 * p] = x
                    pos[3 * p + 1] = y
                    uv[3 * p] = e // across, along, and how far along each edge runs ahead
                    uv[3 * p + 1] = far
                    uv[3 * p + 2] = ahead
                    tan[2 * p] = dx / d
                    tan[2 * p + 1] = dy / d
                    wid[2 * p] = Math.abs(across)
                    wid[2 * p + 1] = across < 0 ? -1 : 1
                    kin[2 * p] = hair
                    kin[2 * p + 1] = id
                }
                if (p - base < 4) continue
                idx[q++] = p - 4
                idx[q++] = p - 3
                idx[q++] = p - 2
                idx[q++] = p - 3
                idx[q++] = p - 1
                idx[q++] = p - 2
            }
        }
        // how tightly threads lie at each edge point: 1 side by side, less where a turn fans them out, more where it crowds them
        for (let i = base; i < p; i++) {
            const a = i - 2 < base ? i : i - 2, b = i + 2 < p ? i + 2 : i, dx = pos[3 * b]! - pos[3 * a]!, dy = pos[3 * b + 1]! - pos[3 * a + 1]!
            pack[i] = Math.min(8, Math.abs(uv[3 * b + 1]! + uv[3 * b]! * uv[3 * b + 2]! - uv[3 * a + 1]! - uv[3 * a]! * uv[3 * a + 2]!) / Math.max(1e-9, Math.sqrt(dx * dx + dy * dy)))
        }
    }
    const geometry = new THREE.BufferGeometry()
    for (const [name, a, size] of [['position', pos, 3], ['aUV', uv, 3], ['aT', tan, 2], ['aW', wid, 2], ['aK', kin, 2], ['aPack', pack, 1]] as const) geometry.setAttribute(name, new THREE.BufferAttribute(a, size))
    geometry.setIndex(new THREE.BufferAttribute(idx, 1))
    return { geometry, box: new THREE.Box2(new THREE.Vector2(left, low), new THREE.Vector2(right, high)), reach: Math.sqrt(reach) }
}

/** The sewn piece as two layers: the shadow it drops on whatever is beneath, then the thread itself. `print` is a flat picture of the same thread. */
export function threads(sewn: Sewn, T: number, dim = 1, field: Field = NO_FIELD, print = false): THREE.Mesh[] {
    sewn.geometry.userData.print = print
    return [1, 0].map((pass) => {
        const mesh = new THREE.Mesh(sewn.geometry, look(VERT, FRAG, { uThread: { value: T }, uDim: { value: dim }, uPass: { value: pass }, uPrint: { value: Number(print) } }, field))
        mesh.frustumCulled = false // it is what the picture is of, and working out whether it shows takes a pass over every point
        return mesh
    })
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
    gl_Position = uPass > .5 && shadow == 0. ? vec4(0.) : projectionMatrix * viewMatrix * p; // no shadow, nothing to paint
}`

const FRAG = /* glsl */`
uniform float uThread, uDim, uPass, uPrint;
varying vec2 vT, vW, vPack; varying vec3 vP, vUV; varying float vThread; flat varying vec2 vK;
void main() {
    float u = vUV.x, au = abs(u), fu = fwidth(u), run = step(.5, vK.x), triple = step(1.5, vK.x);
    vec2 t = normalize(vT), p = vec2(-t.y, t.x);
    float cols = max(vW.x, 1e-5) / vThread, ph = (vUV.y + u * vUV.z) / vThread;
    // drawn thicker than it is: its frayed ends stay true to size, and it rounds less so the letters keep their light
    float grown = 1. - uThread / vThread, ridge = relief * (1. - .5 * grown);
    // threads crossed from one pixel to the next. Below four pixels each they start to melt into a smooth column, and at two
    // they are gone. So they do where a turn fans them wide apart, which would stand out as dark specks
    float per = max(vPack.y * sqrt(.5 * (dot(dFdx(vP.xy), dFdx(vP.xy)) + dot(dFdy(vP.xy), dFdy(vP.xy)))), length(vec2(dFdx(ph), dFdy(ph))));
    float fine = clamp(2. - per * 4., 0., 1.) * smoothstep(.35, .75, vPack.x);
    // where they melt among threads that do show, the piece keeps their average light, or it would flash like metal
    float melted = clamp(2. - uPixel * vPack.y / max(vPack.x, 1e-4) * 4., 0., 1.) / 3.;
    vec2 dome = p * vW.y * u * relief, bend = slope(vP.xy), column = dome * (exp(-(1. - au) * cols / 1.3) + .3);
    // the twist of the strand itself, only where there are pixels enough to draw it
    float ply = u * cols * 1.1, plied = twist * relief * (1. - smoothstep(.1, .2, fwidth(ply)));
    // a printed ring keeps the light it was drawn in; all a lamp can do is brighten the cloth it is on
    vec3 real = normalize(lamp(vP)), L = uPrint > .5 ? normalize(uHome - uLight + lamp(vP)) : real, V = normalize(cameraPosition - vP), H = normalize(L + V);
    // each pixel is an average over its own width and a little beyond, as through a lens. One sample apiece beats against
    // the pixel grid and shows as moire. Where there are no threads to see, or each is many pixels wide, one is enough
    float ink = 0., cover = 0., total = 0., near_ = uPrint > .5 ? 1. : reaching(vP);
    int taps = uPass > .5 || fine == 0. || per < .06 ? 0 : 2;
    for (int i = -taps; i <= taps; i++) {
        float x = float(i) / 3., w = 1. - abs(x), q = ph + x * per, f = fract(q) - .5;
        total += w;
        float h = .25 + .5 * hash(floor(q) + vK.y * 91.7); // threads differ a little: much more and they gather into bands
        // silhouette: the pen stroke, each thread ending a hair short of the edge at its own place
        float edge = max(1. - fray * h * fine * (1. - run) / max(cols / (1. - grown * .85), .8), .4), dash = fract(q / 3.4);
        float a = w * (1. - smoothstep(edge - fu * 1.5, edge, au));
        a *= mix(1., smoothstep(0., .04, dash) * (1. - smoothstep(.8, .84, dash)), run * (1. - triple) * fine);
        cover += a;
        if (uPass > .5) continue;
        // satin: round threads side by side along the stroke, the column rounding over where the needle dives at its edges
        vec2 tilt = t * f * 2. * ridge * fine + column + p * sin(6.2832 * (ply + f * 1.2 + h * 9.)) * plied * fine;
        // running stitch: one round thread lying along the line. Sewn three times, its passes fill each other's dips
        tilt = mix(tilt, dome * 1.5 + t * (smoothstep(.6, .84, dash) - (1. - smoothstep(0., .2, dash))) * relief * (1. - .8 * triple) * fine, run);
        vec3 N = normalize(vec3(tilt - bend, 1.)), F = vec3(mix(p, t, run), 0.);
        F = normalize(F - N * dot(N, F));                                  // the way the fibres run
        // each thread is round: it catches the lamp along its own back and goes dark where it meets the next. Without
        // this the shine runs across all of them as one sheet, and stitching looks like moulded plastic
        float fh = dot(F, H), side_ = mix(melted, f * f * 4., fine) * (1. - run), groove = 1. - .8 * side_;
        float shine = pow(max(1. - fh * fh, 0.), gloss) * smoothstep(-.1 - soft, .35, dot(N, L)) * (1. - .75 * side_);   // thread shines across its fibres
        ink += a * groove * (1. + vary * (h - .5) * fine) * (shade * (amb + key * facing(N, L) * near_) + sheen * shine * near_);
    }
    if (uPrint > .5) ink *= mix(1., reaching(vP) * facing(normalize(vec3(-bend, 1.)), real) / max(facing(vec3(0., 0., 1.), normalize(uHome)), .1), key / (key + amb));
    float a = cover / total;
    if (uPass > .5) { gl_FragColor = vec4(0., 0., 0., a * shadow * (1. - .5 * au * au)); return; }
    gl_FragColor = vec4(display(ink / max(cover, 1e-4) * uDim * (1. - .3 * pow(au, 6.))), a);
}`
