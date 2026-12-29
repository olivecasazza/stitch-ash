import * as THREE from 'three'
import type { NumberKey, Settings } from './settings'

/** Sliders the shaders read directly: moving one needs no rebuild. */
const LIVE = ['shade', 'sheen', 'gloss', 'relief', 'fray', 'vary', 'twist', 'shadow', 'reach', 'cloth', 'fuzz', 'weave', 'loft', 'folds', 'ground', 'contact', 'amb', 'key', 'near', 'soft', 'exposure', 'bold'] as const satisfies readonly NumberKey[]
const shared: Record<string, THREE.IUniform> = {
    ...Object.fromEntries(LIVE.map(k => [k, { value: 0 }])),
    uLight: { value: new THREE.Vector3() },
    uView: { value: new THREE.Vector3() },
    uHome: { value: new THREE.Vector3() },
    uRest: { value: 1 },
    uPixel: { value: 0 },
}

/**
 * Push settings to every material. `aim` is where the light comes from: as far away as the sun when `near` is 0,
 * or at 1 a lamp held over that point of the picture, whose edges are at 1. `pixels` is how wide the framed square is
 * on screen: thread is drawn at least `bold` of them thick. At true size it vanishes on a whole hoodie, and the letters
 * turn from stitching into smooth shiny shapes.
 */
export function relight(S: Settings, aim: THREE.Vector2, pixels = Infinity) {
    shared.uPixel!.value = S.frame / pixels
    for (const k of LIVE) shared[k]!.value = S[k]
    shared.uLight!.value.set(aim.x * 1.6, aim.y * 1.6, S.lz)
    shared.uHome!.value.set(S.lx * 1.6, S.ly * 1.6, S.lz)
    shared.uView!.value.set(S.panx, S.pany, S.frame / 2)
    shared.uRest!.value = 2.56 * (S.lx * S.lx + S.ly * S.ly) + S.lz * S.lz
}

/** Where the lamp goes when the pointer is at this point of the picture: `swing` of the way there from where it rests. */
export const swung = (S: Settings, x: number, y: number, to: THREE.Vector2) => to.set(x, y).clampLength(0, 1.5).sub(rest.set(S.lx, S.ly)).multiplyScalar(S.swing).add(rest)
const rest = new THREE.Vector2()

/** How a surface undulates, as slopes over a rectangle in cm: thickness in xy, folds in zw. */
export interface Field { map: THREE.Texture, box: THREE.Vector4 }
const zero = new THREE.DataTexture(new Uint8Array(4), 1, 1)
zero.needsUpdate = true
export const NO_FIELD: Field = { map: zero, box: new THREE.Vector4(0, 0, 1, 1) }

const LAMP = /* glsl */`
uniform float ${LIVE.join(', ')};
uniform vec3 uLight, uView, uHome; uniform float uRest, uPixel;
vec3 lamp(vec3 p) { return uLight - vec3((p.xy - uView.xy) / uView.z * 1.6 * near, 0.); }   // the way to the lamp
`
const COMMON = /* glsl */`
uniform sampler2D uField; uniform vec4 uBox;
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f);
    return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y);
}
vec2 slope(vec2 cm) { vec4 s = texture2D(uField, (cm - uBox.xy) / uBox.zw); return s.xy * loft + s.zw * folds; }
float reaching(vec3 p) { vec3 l = lamp(p); return pow(uRest / dot(l, l), near); }              // it dims with distance, 1 at rest in mid-picture
float facing(vec3 N, vec3 L) { return max((dot(N, L) + soft) / (1. + soft), 0.); }             // a broad lamp reaches round the turn of a fold
vec3 display(float c) { return vec3(pow(max(c * exposure, 0.), 1. / 2.2)); }
`

/** Everything is painted back to front in build order, so nothing uses the depth buffer. */
export const look = (vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>, field = NO_FIELD) => new THREE.ShaderMaterial({
    vertexShader: LAMP + vertexShader,
    fragmentShader: LAMP + COMMON + fragmentShader,
    uniforms: { ...shared, uField: { value: field.map }, uBox: { value: field.box }, ...uniforms },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
})
