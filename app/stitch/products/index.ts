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
        /** The most the maker takes, across and up, in cm. */
        largest?: [number, number]
        /** The threads there are, by how much light each gives back, and how many one piece may use. Each ring takes the nearest. */
        shades?: { card: Record<string, number>, most: number }
        /** What becomes of a ring whose letters are too small to fill with stitches: printed under the rest, or sewn as a single line. */
        small: 'print' | 'line'
    }
    /** Build the product flat on the table, in cm, back to front. Piece by piece, so a page can breathe in between. */
    build(S: Settings): Iterable<THREE.Object3D>
}

/** Keyed by preset file name. To add a product: one file here, one JSON in studio/presets/. */
export const products = { hoodie, keychain, patch } satisfies Record<string, Product>
export type Model = keyof typeof products
