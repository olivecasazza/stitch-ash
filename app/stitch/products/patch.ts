import * as THREE from 'three'
import { artwork, cord, Path } from '../artwork'
import { cut } from '../cloth'
import { random } from '../letters'
import type { Product } from '.'

const W = 9, BORDER = 0.35 // cm across, corded edge included

const round = (d: number) => new THREE.Shape().absarc(0, 0, d / 2, 0, Math.PI * 2)

export const patch: Product = {
    title: 'Patch',
    making: {
        cloth: 'twill', thread: 'Dark grey, 60 weight, trilobal polyester', sizes: { 'One size': 1 },
        room: (x, y) => W / 2 - BORDER - Math.hypot(x, y), clear: 0.1, small: 'print',
    },
    * build(S) {
        const twill = cut({ shape: round(W), weave: 'twill', puff: 0.35, rumple: 0.01 }, S.foldSeed)
        const edge = new Path(round(W - BORDER * 0.6), 600).stroke(0, BORDER, 0.35)
        yield* twill.meshes
        yield artwork(S, twill.field, patch.making)
        yield* cord(edge, 0.05, random(S.seed))
    },
}
