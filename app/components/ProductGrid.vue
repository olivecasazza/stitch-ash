<script setup lang="ts">
import { PRODUCTS } from '~/data/products'

/** Everything we sell. Shared by /shop, /products, /collections and /collections/all. */
const props = defineProps<{ title: string }>()

const { locale } = useI18n()

const key = computed(() => `all-products-${locale.value}`)

const { data: connection } = await useStorefrontData(key, `#graphql
  query FetchAllProducts(
      $first: Int,
      $sortKey: ProductSortKeys,
      $reverse: Boolean,
      $language: LanguageCode,
      $country: CountryCode
  )
  @inContext(language: $language, country: $country) {
    products(first: $first, sortKey: $sortKey, reverse: $reverse) {
      ...ProductConnectionFields
    }
  }
  ${PRODUCT_CONNECTION_FRAGMENT}
  ${IMAGE_FRAGMENT}
  ${PRICE_FRAGMENT}
`, {
  variables: computed(() => productListInputSchema.parse({
    first: 50,
    sortKey: 'TITLE',
    reverse: false,
  })),
  transform: data => data?.products,
  cache: 'long',
})

/** Shopify first. The repo's copy only stands in while the store cannot be reached. */
const products = computed(() => {
  const live = flattenConnection(connection.value).map(p => ({
    handle: p.handle,
    name: p.title,
    price: p.priceRange?.minVariantPrice?.amount ?? '',
    imageSrc: p.featuredImage?.url,
    imageAlt: p.featuredImage?.altText ?? p.title,
  }))
  return live.length ? live : PRODUCTS.map(p => ({ handle: p.handle, name: p.name, price: p.price }))
})

useSeoMeta({
  title: `${props.title} — Stitch & Ash`,
  description: 'Embroidered hoodies, keychains and patches.',
})
</script>

<template>
  <main class="shop wrap--wide">
    <h1 class="sr-only">{{ title }}</h1>
    <div class="product-tiles">
      <ProductCard
        v-for="p in products"
        :key="p.handle"
        v-bind="p"
      />
    </div>
  </main>
</template>

<style scoped>
.shop {
  align-self: center;
  padding-block: var(--space-lg) var(--section-lg);
}
</style>
