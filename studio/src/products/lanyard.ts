import * as THREE from 'three'
import { Path, running, seams } from '../artwork'
import { cut, type Piece } from '../cloth'
import { random } from '../letters'
import type { Product } from '.'

const WIDE = 2
const box = (x: number, y: number, w: number, h: number, r = 0.12) => {
    const s = new THREE.Shape(), [a, b, c, d] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2]
    return s.moveTo(a + r, c).lineTo(b - r, c).quadraticCurveTo(b, c, b, c + r).lineTo(b, d - r).quadraticCurveTo(b, d, b - r, d)
        .lineTo(a + r, d).quadraticCurveTo(a, d, a, d - r).lineTo(a, c + r).quadraticCurveTo(a, c, a + r, c) as THREE.Shape
}
const curve = (...p: [number, number][]) => new THREE.SplineCurve(p.map(q => new THREE.Vector2(...q)))

export const lanyard: Product = {
    title: 'Lanyard',
    build(S) {
        // 90 cm of webbing, dropped on a table: up one side, over, and back down across itself
        const loop = new Path(curve([-0.5, -17.5], [-2.1, -11], [-5.6, -2], [-8, 7.5], [-6.6, 16], [-0.6, 20.4], [5.9, 17], [8.2, 8.5], [6.4, -1.2], [2.5, -10.6], [0.4, -17.5]), 700)
        const r = random(S.seed), strap = cut({ shape: loop.band(WIDE), weave: 'webbing', puff: 0.22, rumple: 0.03 }, S.foldSeed)
        const metal = (shape: THREE.Shape, puff = 0.3, tone = 1): Piece => ({ shape, weave: 'metal', puff, tone })
        const clasp = new Path(curve([0.1, -22], [-0.85, -23], [-1, -24.6], [-0.1, -25.9], [0.95, -25.2], [1, -24.2]), 160)
        const gate = new Path(curve([0.95, -24.1], [0.9, -23], [0.35, -22.1]), 60)
        const parts = [
            metal(box(0, -20.3, 0.55, 1.5), 0.25, 0.7), metal(clasp.band(0.62), 0.32), metal(gate.band(0.3), 0.18, 0.75), metal(box(0.1, -21.7, 0.95, 0.75, 0.25), 0.3),
            metal(box(0, -18.6, 2.7, 2.1), 0.22),
        ]
        const [top, dir] = loop.on(loop.length * 0.5)
        // surfaces are shaded where they lie, so the buckle is cut in place rather than moved there
        const turned = (s: THREE.Shape) => new THREE.Shape(s.getPoints(12).map(p => p.rotateAround(new THREE.Vector2(), Math.atan2(dir.y, dir.x)).add(top)))
        const buckle = [-0.85, 0.85].flatMap(p => cut({ shape: turned(box(p, 0, 1.55, 2.5, 0.2)), weave: 'plastic', puff: 0.3 }, 1).meshes)
        const seam = [0.84, -0.84].map(o => loop.stroke(o, 0.03))
        const hardware = parts.flatMap(p => cut(p, 1).meshes)
        return [...strap.meshes, ...seams(seam, 0.035, r, strap.field), ...running(S, loop, strap.field), ...buckle, ...hardware]
    },
}
