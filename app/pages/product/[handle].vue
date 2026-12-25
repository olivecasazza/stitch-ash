<script setup lang="ts">
import { PRODUCTS } from '~/data/products'
import { resolveNotFoundCopy } from '~/utils/not-found'
import { resolvePdpResolution, resolveSizeValues, resolveVariantId } from '~/utils/pdp-product'

definePageMeta({
  validate: route => typeof route.params.handle === 'string',
})

const route = useRoute()
const handle = computed(() => route.params.handle as string)
const staticProduct = computed(() => PRODUCTS.find(p => p.handle === handle.value))

const { t } = useI18n()
const notFoundCopy = resolveNotFoundCopy({ resource: 'product', translate: t })

// 1. Attempt Shopify fetch - fallback gracefully on missing env or errors
const { data } = await useStorefrontData(`product-${handle.value}`, `#graphql
  query FetchProduct($handle: String!) {
    product(handle: $handle) {
      id
      title
      descriptionHtml
      images(first: 20) {
        edges {
          node {
            id
            url
            altText
            width
            height
          }
        }
      }
      variants(first: 50) {
        edges {
          node {
            id
            title
            price {
              amount
              currencyCode
            }
            availableForSale
            image {
              id
              url
              altText
              width
              height
            }
          }
        }
      }
    }
  }
`, {
  variables: computed(() => ({ handle: handle.value })),
  cache: 'long',
})

const productExistsInShopify = computed(() => !!data.value?.product)

// STI-579 follow-on: this gate used to sit ABOVE the Shopify query, which made
// the hardcoded `PRODUCTS` array the authority on which product URLs exist. A
// product added through Shopify Admin — a new SKU, a seasonal drop — would be
// live and sellable everywhere else and 404 on its own PDP. Shopify answers
// first; the static array is enrichment/preview only, never the gate.
// A store error is NOT proof of absence, so it cannot 404 — it falls through to
// the preview badge and whatever data we have.
// See app/utils/pdp-product.ts and src/catalog/pdp-provenance.test.ts.
const resolution = resolvePdpResolution({
  hasShopifyProduct: productExistsInShopify.value,
  hasStaticProduct: Boolean(staticProduct.value),
})

if (resolution === 'not_found') {
  // STI-444: no `fatal: true`, matching the sibling collection/blog routes —
  // it makes nitro's prod handler replace the real message with "Server Error".
  //
  // STI-556: this route also hardcoded the English "Product not found" instead
  // of the `error.product` key the other three routes translate, and it
  // interpolated `route.fullPath` into what the customer reads. Both are fixed
  // by resolving the string through the shared not-found copy.
  throw createError({
    statusCode: 404,
    statusMessage: notFoundCopy.statusText,
    message: notFoundCopy.statusText,
  })
}

// 2. Resolve display values
const displayName = computed(() => data.value?.product?.title ?? staticProduct.value?.name ?? '')
// DESIGN.md "Product copy": there is no description block on the PDP. Every
// product fact lives in the expander, so Shopify's description is parsed into
// sections; the static mirror covers a product with no description yet.
const displaySections = computed(() => {
  const live = specSections(data.value?.product?.descriptionHtml)
  return live.length ? live : staticProduct.value?.details ?? []
})

// The Shipping & Returns panel is where a customer asks about an order, so it
// carries the only link inside the expander.
const accordionSections = computed(() =>
  displaySections.value.map(section =>
    section.label === 'Shipping & Returns'
      ? { ...section, link: { to: '/contact', text: 'Contact' } }
      : section,
  ),
)
const { locale } = useI18n()
const displayPrice = computed(() =>
  formatPriceAmount(resolvedVariants.value[0]?.price?.amount ?? staticProduct.value?.price, locale.value))

const resolvedVariants = computed(() => {
  return (data.value?.product?.variants?.edges || []).map((edge: any) => edge.node)
})

const sizeValues = computed(() =>
  resolveSizeValues({
    variantTitles: resolvedVariants.value.map((v: any) => v?.title),
    staticLabels: (staticProduct.value?.sizes || []).map(s => s.label),
  }),
)

const hasRealSizes = computed(() => sizeValues.value.length > 1)

const selectedSize = ref(sizeValues.value[0] || 'One size')

// Keep the selection valid when the option list changes under it.
watch(sizeValues, sizes => {
  if (!sizes.includes(selectedSize.value)) selectedSize.value = sizes[0] || 'One size'
})

// The selected size must select THAT variant. Taking the first purchasable
// variant regardless of the selection silently served the wrong size — a
// customer picking XXL was sent the S. See resolveVariantId's test.
const variantId = computed(() =>
  resolveVariantId({
    variants: resolvedVariants.value,
    selectedSize: hasRealSizes.value ? selectedSize.value : null,
  }),
)

const canBuy = computed(() => resolvedVariants.value.find((v: any) => v.id === variantId.value)?.availableForSale === true)

// The Studio renderings, labelled as such, until app/data/products.ts drops them for photographs.
const renders = computed(() => staticProduct.value?.renders ?? [])
const photos = computed(() => (data.value?.product?.images?.edges ?? []).map((edge: any) => ({
  src: edge.node.url as string,
  alt: (edge.node.altText ?? displayName.value) as string,
})))
const pictures = computed(() => renders.value.length ? renders.value : photos.value)

// 3. Cart addition via reactive composable
const { add: addToCart, open: openCart } = useCart()

const handleAddToCart = async () => {
  if (!variantId.value || !canBuy.value) return
  // The panel opens the moment the mutation lands, so it is the feedback:
  // a toast here would double up over the subtotal and Checkout.
  await addToCart(variantId.value, 1, { notify: false })
  openCart.value = true
}

useSeoMeta({
  title: computed(() => `${displayName.value} — Stitch & Ash`),
  description: computed(() => displaySections.value.flatMap(s => s.lines).join(' '))
})
</script>

<template>
  <main class="pdp wrap--wide">
    <ProductGallery
      :pictures="pictures"
      :note="renders.length ? 'Rendering' : undefined"
      class="pdp__pictures"
    />

    <div class="pdp__info">
      <h1 class="pdp__name">{{ displayName }}</h1>
      <p v-if="displayPrice" class="pdp__price">${{ displayPrice }}</p>

      <SizeSelector v-if="hasRealSizes" v-model="selectedSize" :sizes="sizeValues" />

      <button type="button" class="btn-primary pdp__add" :disabled="!canBuy" @click="handleAddToCart">
        {{ canBuy ? 'Add to cart' : variantId ? 'Sold out' : 'Unavailable' }}
      </button>

      <template v-if="accordionSections.length">
        <h2 class="sr-only">Details</h2>
        <DetailsAccordion :sections="accordionSections" />
      </template>
    </div>
  </main>
</template>

<style scoped>
.pdp {
  display: grid;
  gap: var(--space-2xl) clamp(2rem, 5vw, 5rem);
  align-content: start;
  padding-block: var(--space-sm) var(--section-lg);
}

.pdp__info {
  display: grid;
  align-content: start;
  gap: var(--space-xl);
}

.pdp__name {
  margin: 0;
  font-size: var(--text-2xl);
  font-weight: 500;
  letter-spacing: 0.1em;
  line-height: 1.1;
  text-transform: uppercase;
}

.pdp__price {
  margin: calc(-1 * var(--space-md)) 0 0;
  color: var(--grey-200);
  font-size: var(--text-xl);
  font-weight: 500;
  line-height: 1.15;
}

.pdp__add {
  width: 100%;
}

/* Side by side, the picture is sized so it and its thumbnails fit under the header. */
@media (min-width: 768px) {
  .pdp {
    grid-template-columns: min(52vw, 100svh - 13rem) minmax(0, 28rem);
    justify-content: center;
    align-content: center;
    padding-block-end: var(--space-2xl);
  }
}
</style>
