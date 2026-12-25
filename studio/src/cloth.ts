import * as THREE from 'three'
import { random } from './letters'
import { look, type Field } from './material'

export type Weave = 'fleece' | 'rib' | 'twill' | 'webbing' | 'metal' | 'plastic'
const WEAVES: Weave[] = ['fleece', 'rib', 'twill', 'webbing', 'metal', 'plastic']

/** A fold: a ridge along a line, `soft` cm wide and `high` cm proud (negative for a crease). */
export interface Fold { points: [number, number][], soft: number, high: number }

export interface Piece {
    shape: THREE.Shape
    weave: Weave
    /** Which way the grain runs, in degrees from upright. */
    grain?: number
    /** How far in from its edge the piece rounds over, in cm. */
    puff: number
    folds?: Fold[]
    /** Height of the loose random rumple, in cm. */
    rumple?: number
    tone?: number
}

type Grid = { w: number, h: number, a: Float32Array }

/** Three box blurs: close enough to a Gaussian, and free of the banding an 8-bit canvas blur leaves. */
function blur({ w, h, a }: Grid, radius: number): Float32Array {
    const r = Math.max(1, Math.round(radius)), n = 2 * r + 1
    let src = a.slice(), dst = new Float32Array(a.length)
    for (let pass = 0; pass < 6; pass++) {
        const [len, lines, step, jump] = pass % 2 ? [h, w, w, 1] : [w, h, 1, w]
        for (let l = 0; l < lines; l++) {
            const o = l * jump, at = (i: number) => src[o + Math.min(len - 1, Math.max(0, i)) * step]!
            let sum = 0
            for (let i = -r; i <= r; i++) sum += at(i)
            for (let i = 0; i < len; i++) {
                dst[o + i * step] = sum / n
                sum += at(i + r + 1) - at(i - r)
            }
        }
        [src, dst] = [dst, src]
    }
    return src
}

const CELLS = 420

/** Work out a piece's thickness and folds as slopes the shaders can read, plus its soft shadow. */
function surface(piece: Piece, seed: number): { field: Field, cast: THREE.Texture } {
    const box = new THREE.Box2().setFromPoints(piece.shape.getPoints(24)).expandByScalar(Math.max(2, piece.puff))
    const size = box.getSize(new THREE.Vector2()), cell = Math.max(size.x, size.y) / CELLS, w = Math.ceil(size.x / cell), h = Math.ceil(size.y / cell)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const g = canvas.getContext('2d', { willReadFrequently: true })!
    const read = (): Grid => {
        const d = g.getImageData(0, 0, w, h).data, a = new Float32Array(w * h)
        for (let i = 0; i < a.length; i++) a[i] = d[4 * i]! / 255
        return { w, h, a }
    }
    const clear = () => {
        g.setTransform(1, 0, 0, 1, 0, 0)
        g.fillStyle = '#000'
        g.fillRect(0, 0, w, h)
        g.setTransform(1 / cell, 0, 0, 1 / cell, -box.min.x / cell, -box.min.y / cell)
        g.fillStyle = g.strokeStyle = '#fff'
    }
    const outline = (pts: THREE.Vector2[]) => pts.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))

    clear()
    g.beginPath()
    outline(piece.shape.getPoints(24))
    for (const hole of piece.shape.holes) outline(hole.getPoints(24))
    g.fill('evenodd')
    const mask = read(), rim = blur(mask, piece.puff / 2 / cell), wide = blur(mask, piece.puff * 1.6 / cell)
    const thick = rim.map((v, i) => (v * 0.6 + wide[i]! * 0.7) * piece.puff)

    const relief = new Float32Array(w * h)
    for (const f of piece.folds ?? []) {
        clear()
        g.lineCap = g.lineJoin = 'round'
        g.lineWidth = f.soft * 0.7
        g.beginPath()
        // round the corners so a fold reads as drape, not as a bent wire
        const c = new THREE.CatmullRomCurve3(f.points.map(([x, y]) => new THREE.Vector3(x, y, 0))).getPoints(24)
        // a fold fades in and out along its length
        for (let i = 1; i < c.length; i++) {
            g.globalAlpha = Math.sin(Math.PI * i / c.length)
            g.beginPath()
            g.moveTo(c[i - 1]!.x, c[i - 1]!.y)
            g.lineTo(c[i]!.x, c[i]!.y)
            g.stroke()
        }
        g.globalAlpha = 1
        const b = blur(read(), f.soft * 0.45 / cell)
        for (let i = 0; i < b.length; i++) relief[i]! += b[i]! * f.high
    }
    if (piece.rumple) {
        const r = random(seed), a = new Float32Array(w * h)
        for (const [span, amount] of [[9, 1], [4, 0.45], [1.8, 0.16]] as const) {
            for (let i = 0; i < a.length; i++) a[i] = r.u() - 0.5
            const b = blur({ w, h, a }, span / 2 / cell)
            let sd = 0
            for (const v of b) sd += v * v
            sd = Math.sqrt(sd / b.length)
            for (let i = 0; i < b.length; i++) relief[i]! += b[i]! / sd * amount * piece.rumple
        }
    }

    const slopes = new Uint16Array(4 * w * h), half = THREE.DataUtils.toHalfFloat
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const l = y * w + Math.max(0, x - 1), r = y * w + Math.min(w - 1, x + 1), d = Math.max(0, y - 1) * w + x, u = Math.min(h - 1, y + 1) * w + x
        slopes.set([thick[r]! - thick[l]!, thick[u]! - thick[d]!, relief[r]! - relief[l]!, relief[u]! - relief[d]!].map(v => half(v / 2 / cell)), 4 * (y * w + x))
    }
    const texture = (data: Uint16Array | Uint8Array, format: THREE.PixelFormat, type: THREE.TextureDataType) => {
        const t = new THREE.DataTexture(data as Uint8Array<ArrayBuffer>, w, h, format, type, undefined, undefined, undefined, THREE.LinearFilter, THREE.LinearFilter)
        t.unpackAlignment = 1
        t.needsUpdate = true
        return t
    }
    const soft = blur(mask, Math.min(1.6, piece.puff) / 2 / cell)
    return {
        field: { map: texture(slopes, THREE.RGBAFormat, THREE.HalfFloatType), box: new THREE.Vector4(box.min.x, box.min.y, w * cell, h * cell) },
        cast: texture(Uint8Array.from(soft, v => v * 255), THREE.RedFormat, THREE.UnsignedByteType),
    }
}

/** One cut piece, lying on whatever was built before it. Returns its field so embroidery can follow its folds. */
export function cut(piece: Piece, seed: number): { meshes: THREE.Mesh[], field: Field } {
    const { field, cast } = surface(piece, seed), { x, y, z: w, w: h } = field.box
    const under = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(x + w / 2, y + h / 2, 0), look(CLOTH_VERT, CAST_FRAG, { uMask: { value: cast } }, field))
    const a = (piece.grain ?? 0) * Math.PI / 180
    const cloth = new THREE.Mesh(new THREE.ShapeGeometry(piece.shape, 48), look(CLOTH_VERT, CLOTH_FRAG, {
        uWeave: { value: WEAVES.indexOf(piece.weave) }, uGrain: { value: new THREE.Vector2(-Math.sin(a), Math.cos(a)) }, uTone: { value: piece.tone ?? 1 },
    }, field))
    return { meshes: [under, cloth], field }
}

/** The table the product lies on. */
export const table = () => new THREE.Mesh(new THREE.PlaneGeometry(900, 900), look(CLOTH_VERT, /* glsl */`
varying vec3 vP;
void main() {
    float d = length(vP.xy - normalize(uLight.xy + 1e-4) * 18.) / 70.;
    gl_FragColor = vec4(display(ground * (.25 + 1.1 * exp(-d * d)) * (.97 + .06 * noise(vP.xy * 14.))) + (hash2(gl_FragCoord.xy) - .5) / 255., 1.);
}`, {}))

const CLOTH_VERT = /* glsl */`
varying vec3 vP;
void main() { vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`

const CAST_FRAG = /* glsl */`
uniform sampler2D uMask;
varying vec3 vP;
void main() {
    vec2 p = vP.xy + uLight.xy * .35;                                 // the shadow slides away from the light
    vec2 q = (p - uBox.xy) / uBox.zw; if (min(q.x, q.y) < 0. || max(q.x, q.y) > 1.) discard;
    gl_FragColor = vec4(0., 0., 0., contact * smoothstep(0., .9, texture2D(uMask, q).r));
}`

const CLOTH_FRAG = /* glsl */`
uniform float uWeave, uTone; uniform vec2 uGrain;
varying vec3 vP;
float seen(float f) { return clamp(1.4 - fwidth(f) * 2.2, 0., 1.); }   // detail fades out before it can shimmer
void main() {
    vec2 up = uGrain, side = vec2(up.y, -up.x), g = vec2(dot(vP.xy, side), dot(vP.xy, up)), tilt = vec2(0.);
    float tone = 1.;
    if (uWeave < .5) {                      // knit face: columns of small vs
        vec2 k = g / vec2(.13, .1); float c = fract(k.x) - .5, s = seen(k.x) * seen(k.y);
        float v = sin(6.2832 * (k.y + abs(c) * 1.6));
        tilt = (side * c * 1.6 + up * v * .35) * s; tone = 1. - .35 * s * smoothstep(.3, .5, abs(c));
        tone *= .9 + .2 * noise(g * 9.) * noise(g * 31.) * 2.;
    } else if (uWeave < 1.5) {              // rib: deep upright cords
        float k = g.x / .42, c = fract(k) - .5, s = seen(k);
        tilt = side * sin(c * 6.2832) * .95 * s; tone = 1. - .5 * s * smoothstep(.28, .5, abs(c));
    } else if (uWeave < 2.5) {              // twill: fine diagonals
        float k = (g.x + g.y) / .085, c = fract(k) - .5, s = seen(k);
        tilt = normalize(side + up) * c * 1.5 * s + up * sin(6.2832 * (g.x - g.y) / .06) * .15 * s; tone = 1. - .3 * s * smoothstep(.3, .5, abs(c));
    } else if (uWeave < 3.5) {              // webbing: herringbone
        float col = floor(g.x / .5), k = (g.y + (mod(col, 2.) < .5 ? 1. : -1.) * g.x * .9) / .11, c = fract(k) - .5, s = seen(k);
        tilt = up * c * 1.4 * s; tone = 1. - .35 * s * smoothstep(.28, .5, abs(c));
    }
    vec3 N = normalize(vec3(tilt * weave - slope(vP.xy), 1.)), L = normalize(uLight), V = normalize(cameraPosition - vP), H = normalize(L + V);
    float lit = max(dot(N, L), 0.), c;
    if (uWeave > 3.5) {                     // hardware
        float metal = step(uWeave, 4.5), wear = noise(vP.xy * vec2(7., 60.));
        float sky = smoothstep(-.2, .9, N.y * .8 + N.x * -.4);
        c = mix(cloth * .8, .1, metal) * (amb + key * lit * .5) + mix(.06, .9, metal) * pow(max(dot(N, H), 0.), mix(24., 60., metal)) + metal * sky * (.2 + .04 * wear);
    } else c = cloth * tone * (amb + key * lit) + fuzz * pow(1. - N.z, 1.3) * (.35 + lit) * (.8 + .4 * noise(vP.xy * 40.));
    gl_FragColor = vec4(display(uTone * c), 1.);
}`
