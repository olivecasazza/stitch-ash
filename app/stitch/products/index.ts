import type * as THREE from 'three'
import type { Drawing } from '../artwork'
import type { Settings } from '../settings'
import { hoodie } from './hoodie'
import { keychain } from './keychain'
import { patch } from './patch'

export type Cloth = 'twill' | 'fleece'

export interface Product {
    title: string
    /** What the workshop is given. `pnpm sewable` checks the artwork against it. */
    making: {
        cloth: Cloth
        thread: string
        /** How big each size is next to the one drawn here. The artwork keeps its proportions, so it scales with them. */
        sizes: Record<string, number>
        /** How far a point is inside the seams and edges, in cm. Negative is outside. */
        room(x: number, y: number): number
        /** How far from them the stitching has to stay, in cm. */
        clear: number
        /** Pictures this product can carry instead of the name. Kept here so no other page has to load them. */
        drawings?: Partial<Record<Settings['art'], Drawing>>
    }
    /** Build the product flat on the table, in cm, back to front. Piece by piece, so a page can breathe in between. */
    build(S: Settings): Iterable<THREE.Object3D>
}

/** Keyed by preset file name. To add a product: one file here, one JSON in studio/presets/. */
export const products = { hoodie, keychain, patch } satisfies Record<string, Product>
export type Model = keyof typeof products
