import * as THREE from 'three'
import { artwork, cord, Path } from '../../../app/stitch/artwork'
import { cut } from '../cloth'
import { random } from '../../../app/stitch/letters'
import type { Product } from '.'

const W = 9, BORDER = 0.35 // cm across, corded edge included

const round = (d: number) => new THREE.Shape().absarc(0, 0, d / 2, 0, Math.PI * 2)

export const patch: Product = {
    title: 'Patch',
    build(S) {
        const twill = cut({ shape: round(W), weave: 'twill', puff: 0.35, rumple: 0.01 }, S.foldSeed)
        const edge = new Path(round(W - BORDER * 0.6), 600).stroke(0, BORDER, 0.35)
        return [...twill.meshes, artwork(S, twill.field), ...cord(edge, 0.05, random(S.seed))]
    },
}
