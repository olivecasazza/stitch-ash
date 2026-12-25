import type * as THREE from 'three'
import type { Settings } from '../../../app/stitch/settings'
import { hoodie } from './hoodie'
import { keychain } from './keychain'
import { patch } from './patch'
import { homepage } from './homepage'

export interface Product {
    title: string
    /** Build the product flat on the table, in cm, back to front. */
    build(S: Settings): THREE.Object3D[]
    /** The homepage study: no table or camera, the circle sits behind the shop text. */
    page?: true
}

/** Keyed by preset file name. To add a product: one file here, one JSON in presets/. */
export const products: Record<string, Product> = { hoodie, keychain, patch, homepage }
