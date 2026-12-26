import type * as THREE from 'three'
import type { Settings } from '../settings'
import { hoodie } from './hoodie'
import { keychain } from './keychain'
import { patch } from './patch'

export interface Product {
    title: string
    /** Build the product flat on the table, in cm, back to front. Piece by piece, so a page can breathe in between. */
    build(S: Settings): Iterable<THREE.Object3D>
}

/** Keyed by preset file name. To add a product: one file here, one JSON in studio/presets/. */
export const products = { hoodie, keychain, patch } satisfies Record<string, Product>
export type Model = keyof typeof products
