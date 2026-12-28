import { artwork } from '../../app/stitch/artwork'
import { products as shop, type Product } from '../../app/stitch/products'

/** What the shop sells, plus the homepage study: no table or camera, the circle sits behind the shop text. */
export const products: Record<string, Omit<Product, 'making'> & Partial<Pick<Product, 'making'>> & { page?: true }> = {
    ...shop,
    homepage: { title: 'Homepage circle', page: true, build: S => [artwork(S)] },
}
