import * as THREE from 'three'
import { artwork, cord, Path } from '../artwork'
import { cut, type Piece } from '../cloth'
import { random } from '../letters'
import trees from '../trees.json'
import large from '../trees-large.json'
import sewn from '../trees-sewn.json'
import type { Product } from '.'

// A flight tag: 14 x 4.8 cm of twill with a corded edge, hung from a split ring. The name reads along it.
// The cord is sewn on last, so branches may run off under it.
const LONG = 14, WIDE = 4.8, BORDER = 0.35, EYE = 6.1

const slab = (w: number, h: number, r: number) => {
    const s = new THREE.Shape(), a = w / 2, b = h / 2
    return s.moveTo(0, -b).lineTo(a - r, -b).quadraticCurveTo(a, -b, a, r - b).lineTo(a, b - r).quadraticCurveTo(a, b, a - r, b)
        .lineTo(r - a, b).quadraticCurveTo(-a, b, -a, b - r).lineTo(-a, r - b).quadraticCurveTo(-a, -b, r - a, -b).lineTo(0, -b) as THREE.Shape
}
const arc = (x: number, r: number, from: number, to: number) =>
    new Path(new THREE.EllipseCurve(x, 0, r, r, from, to, false), 240)

export const keychain: Product = {
    title: 'Keychain',
    making: {
        cloth: 'twill', thread: 'Black, 60 weight, trilobal polyester', sizes: { 'One size': 1 },
        room: (x, y) => Math.min(LONG / 2 - Math.abs(x), WIDE / 2 - Math.abs(y), Math.hypot(x - EYE, y) - 0.46), clear: 0.1, small: 'print',
        drawings: { 'trees': { ...trees, letter: 21 }, 'trees, sewn': { ...sewn, letter: 21 }, 'trees, large': { ...large, letter: 25 } },
    },
    * build(S) {
        const metal = (shape: THREE.Shape, puff: number, tone = 1): Piece => ({ shape, weave: 'metal', puff, tone })
        const twill = cut({
            shape: slab(LONG, WIDE, 0.28), weave: 'twill', puff: 0.35, rumple: 0.01,
            folds: [{ points: [[-2.6, -1.8], [-2.1, 0], [-2.7, 1.8]], soft: 1.6, high: 0.07 }, { points: [[3.6, -1.8], [3.1, 0], [3.5, 1.8]], soft: 1.8, high: 0.06 }],
        }, S.foldSeed)
        const edge = new Path(slab(LONG - BORDER * 0.6, WIDE - BORDER * 0.6, 0.22), 1000).stroke(0, BORDER, 0.35)
        // the ring passes through a metal eyelet: over the tag's end on one side, under it on the other
        const ring = EYE + 1.55, eyelet = arc(EYE, 0.36, 0, Math.PI * 2).band(0.2)
        const hole = new THREE.Shape(new THREE.EllipseCurve(EYE, 0, 0.3, 0.3).getPoints(40))
        yield* cut(metal(arc(ring, 1.55, 0, Math.PI * 2).band(0.24), 0.16, 0.8), 1).meshes
        yield* twill.meshes
        yield artwork(S, twill.field, keychain.making)
        // one group, because the artwork is one: loose pieces would be drawn under it whatever their order
        yield new THREE.Group().add(
            ...cord(edge, 0.05, random(S.seed)),
            ...cut({ shape: hole, weave: 'plastic', puff: 0.1, tone: 0.15 }, 1).meshes,
            ...cut(metal(eyelet, 0.12), 1).meshes,
            ...cut(metal(arc(ring, 1.55, Math.PI * 0.35, Math.PI).band(0.24), 0.16), 1).meshes,
            ...cut(metal(arc(ring, 1.4, Math.PI * 0.2, Math.PI * 0.97).band(0.1), 0.08, 0.7), 1).meshes,
        )
    },
}
