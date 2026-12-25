<script setup lang="ts">
import { PRODUCTS } from '~/data/products'

definePageMeta({ circle: true })

const { locale } = useI18n()
const localePath = useLocalePath()

const { data: connection } = await useStorefrontData(computed(() => `home-products-${locale.value}`), `#graphql
  query FetchHomeProducts(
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
    // The root `products` field has no COLLECTION_DEFAULT order (src/catalog/root-product-sort-keys.test.ts).
    variables: computed(() => productListInputSchema.parse({ first: 4, sortKey: 'TITLE', reverse: false })),
    transform: data => data?.products,
    cache: 'long',
})

/** Shopify first. The repo's copy only stands in while the store cannot be reached. */
const rows = computed(() => {
    const live = flattenConnection(connection.value).map(p => ({
        handle: p.handle,
        name: p.title,
        price: formatPriceAmount(p.priceRange?.minVariantPrice?.amount, locale.value),
    }))
    return live.length ? live : PRODUCTS.map(p => ({ handle: p.handle, name: p.name, price: String(p.price) }))
})

useSeoMeta({
    title: 'Stitch & Ash',
    description: 'Embroidered hoodies, keychains and patches.',
})
</script>

<template>
    <main class="home wrap--wide">
        <div class="home__column">
            <h1><WrittenName /></h1>
            <ol
                class="home__rows"
                aria-label="Shop"
            >
                <li
                    v-for="row in rows"
                    :key="row.handle"
                >
                    <NuxtLink :to="localePath(`/product/${row.handle}`)">
                        {{ row.name }} <span v-if="row.price">${{ row.price }}</span>
                    </NuxtLink>
                </li>
            </ol>
        </div>
    </main>
</template>

<style scoped>
/* The whole shop in one screen: the name, and what there is. */
.home {
    --row: clamp(44px, 7.6svh, 68px);

    display: grid;
    align-items: center;
    padding-block-end: clamp(1.5rem, 9svh, 5.5rem);
}

.home__column {
    width: min(44vw, 90svh);
}

h1 {
    margin: 0;
}

.home__rows {
    margin: clamp(12px, 3svh, 36px) 0 0;
    padding: 0;
    list-style: none;
}

.home__rows a {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: var(--row);
    border-block-end: var(--rule-stitch);
    font-size: clamp(0.95rem, 0.55rem + 1.1svh + 0.35vw, 1.4rem);
    font-weight: 500;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    transition: padding var(--transition-base), color var(--transition-base);
}

.home__rows li:first-child a {
    border-block-start: var(--rule-stitch);
}

.home__rows span {
    color: var(--grey-400);
    font-feature-settings: 'tnum' 1;
    letter-spacing: 0;
}

.home__rows a:is(:hover, :focus-visible) {
    padding-inline: clamp(6px, 1vw, 14px);
    color: var(--white);
}

.home__rows a:is(:hover, :focus-visible) span {
    color: var(--white);
}

@media (max-width: 720px) {
    .home {
        --row: clamp(48px, 7.4svh, 60px);

        align-items: end;
    }

    .home__column {
        width: 100%;
    }
}
</style>
