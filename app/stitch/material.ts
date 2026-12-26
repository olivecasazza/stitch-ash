import * as THREE from 'three'
import type { NumberKey, Settings } from './settings'

/** Sliders the shaders read directly: moving one needs no rebuild. */
const LIVE = ['shade', 'sheen', 'gloss', 'relief', 'fray', 'vary', 'twist', 'shadow', 'cloth', 'fuzz', 'weave', 'loft', 'folds', 'ground', 'contact', 'amb', 'key'] as const satisfies readonly NumberKey[]
const shared: Record<string, THREE.IUniform> = {
    ...Object.fromEntries(LIVE.map(k => [k, { value: 0 }])),
    uLight: { value: new THREE.Vector3() },
    uCast: { value: new THREE.Vector2() },
    uView: { value: new THREE.Vector3() },
    uNear: { value: 0 },
}

/**
 * Push settings to every material. `aim` is where the light comes from: far away at `near` 0, or at 1 a lamp
 * held over that point of the picture, whose edges are at 1.
 */
export function relight(S: Settings, aim: THREE.Vector2, near = 0) {
    for (const k of LIVE) shared[k]!.value = S[k]
    shared.uLight!.value.set(aim.x * 1.6, aim.y * 1.6, S.lz)
    shared.uCast!.value.set(-aim.x * S.reach, -aim.y * S.reach)
    shared.uView!.value.set(S.panx, S.pany, S.frame / 2)
    shared.uNear!.value = near
}

/** How a surface undulates, as slopes over a rectangle in cm: thickness in xy, folds in zw. */
export interface Field { map: THREE.Texture, box: THREE.Vector4 }
const zero = new THREE.DataTexture(new Uint8Array(4), 1, 1)
zero.needsUpdate = true
export const NO_FIELD: Field = { map: zero, box: new THREE.Vector4(0, 0, 1, 1) }

const COMMON = /* glsl */`
uniform float ${LIVE.join(', ')};
uniform vec3 uLight, uView; uniform float uNear; uniform sampler2D uField; uniform vec4 uBox;
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f);
    return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y);
}
vec2 slope(vec2 cm) { vec4 s = texture2D(uField, (cm - uBox.xy) / uBox.zw); return s.xy * loft + s.zw * folds; }
vec3 lamp(vec3 p) { return uLight - vec3((p.xy - uView.xy) / uView.z * 1.6 * uNear, 0.); }
float glow(vec3 p) { vec2 d = uLight.xy / 1.6 - (p.xy - uView.xy) / uView.z; return mix(1., .7 + 5. * exp(-dot(d, d) * 2.6), uNear); }
vec3 display(float c) { return vec3(pow(max(c, 0.), 1. / 2.2)); }
`

/** Everything is painted back to front in build order, so nothing uses the depth buffer. */
export const look = (vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>, field = NO_FIELD) => new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader: COMMON + fragmentShader,
    uniforms: { ...shared, uField: { value: field.map }, uBox: { value: field.box }, ...uniforms },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
})
