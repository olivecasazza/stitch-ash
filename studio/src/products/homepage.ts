import { artwork } from '../../../app/stitch/artwork'
import type { Product } from '.'

export const homepage: Product = { title: 'Homepage circle', page: true, build: S => [artwork(S)] }
