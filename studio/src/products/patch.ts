import * as THREE from 'three'
import { artwork, cord, Path } from '../../../app/stitch/artwork'
import { cut } from '../cloth'
import { random } from '../../../app/stitch/letters'
import type { Product } from '.'

const W = 6.6, BORDER = 0.3 // a 6 cm design area inside a corded edge

function square(w: number, round: number) {
    const s = new THREE.Shape(), h = w / 2, k = h - round
    s.moveTo(0, -h).lineTo(k, -h).quadraticCurveTo(h, -h, h, -k).lineTo(h, k).quadraticCurveTo(h, h, k, h)
        .lineTo(-k, h).quadraticCurveTo(-h, h, -h, k).lineTo(-h, -k).quadraticCurveTo(-h, -h, -k, -h).lineTo(0, -h)
    return s
}

export const patch: Product = {
    title: 'Patch',
    build(S) {
        const twill = cut({ shape: square(W, 0.5), weave: 'twill', puff: 0.35, rumple: 0.01 }, S.foldSeed)
        const edge = new Path(square(W - BORDER * 0.6, 0.42), 600).stroke(0, BORDER, 0.35)
        return [...twill.meshes, artwork(S, twill.field), ...cord(edge, 0.05, random(S.seed))]
    },
}
