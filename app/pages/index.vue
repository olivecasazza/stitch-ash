<script setup lang="ts">
import { PRODUCTS } from '~/data/products'
import { resolveNotFoundCopy } from '~/utils/not-found'

definePageMeta({
    circle: true,
    landing: true,
    // opening and closing a piece happens in place
    scrollToTop: (_to, from) => !from.meta.landing,
})

const route = useRoute()
const { locale, t } = useI18n()
const localePath = useLocalePath()

/** The piece that is open, from /product/<handle>. */
const open = computed(() => route.params.handle as string | undefined)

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
      edges {
        node {
          handle
          title
          descriptionHtml
          images(first: 10) {
            edges {
              node {
                url
                altText
              }
            }
          }
          variants(first: 50) {
            edges {
              node {
                id
                title
                availableForSale
                price {
                  amount
                }
              }
            }
          }
        }
      }
    }
  }
`, {
    // The root `products` field has no COLLECTION_DEFAULT order (src/catalog/root-product-sort-keys.test.ts).
    variables: computed(() => productListInputSchema.parse({ first: 20, sortKey: 'TITLE', reverse: false })),
    transform: data => data?.products,
    cache: 'long',
})

/** Shopify first. The repo's copy only stands in while the store cannot be reached. */
const pieces = computed<Piece[]>(() => {
    const live = flattenConnection(connection.value)
    if (!live.length) {
        return PRODUCTS.map(p => ({ ...p, price: String(p.price), sizes: p.sizes.map(s => s.label), pictures: p.renders, rendered: true, variants: [] }))
    }
    return live.map((p) => {
        const known = PRODUCTS.find(k => k.handle === p.handle), variants = flattenConnection(p.variants), renders = known?.renders ?? []
        return {
            handle: p.handle,
            name: p.title,
            price: formatPriceAmount(variants[0]?.price.amount, locale.value),
            about: known?.about ?? specAbout(p.descriptionHtml),
            // facts are written in this repo; the store's copy lags until the next catalog:apply
            details: known?.details ?? specSections(p.descriptionHtml),
            sizes: resolveSizeValues({ variantTitles: variants.map(v => v.title), staticLabels: known?.sizes.map(s => s.label) ?? [] }),
            // the Studio renderings, until app/data/products.ts drops them for photographs
            pictures: renders.length ? renders : flattenConnection(p.images).map(i => ({ src: i.url as string, alt: i.altText ?? p.title })),
            rendered: renders.length > 0,
            model: renders.length ? known?.model : undefined,
            variants,
        }
    })
})

const piece = computed(() => pieces.value.find(p => p.handle === open.value))

const missing = () => {
    const { statusText } = resolveNotFoundCopy({ resource: 'product', translate: t })
    return createError({ statusCode: 404, statusMessage: statusText, message: statusText })
}
if (open.value && !piece.value) throw missing()
watch(open, handle => handle && !piece.value && showError(missing()))

// so a picture is there the moment its piece opens
onMounted(() => pieces.value.forEach((p) => {
    if (p.pictures[0]) new Image().src = p.pictures[0].src
}))

/** Closing a tall piece above can pull the one just opened off the top of a phone. */
function keepInView(el: Element) {
    const row = el.previousElementSibling
    if (row && row.getBoundingClientRect().top < 0) row.scrollIntoView()
}

useSeoMeta({
    title: () => piece.value ? `${piece.value.name} — Stitch & Ash` : 'Stitch & Ash',
    description: () => piece.value?.about || 'Embroidered hoodies, keychains and patches.',
})
</script>

<template>
    <main class="home wrap--wide">
        <div class="home__column">
            <Breadcrumbs
                v-if="piece"
                :page="piece.name"
            />
            <h1>
                <NuxtLink
                    v-if="piece"
                    :to="localePath('/')"
                ><WrittenName /></NuxtLink>
                <WrittenName v-else />
            </h1>
            <ul
                class="home__rows"
                aria-label="Shop"
            >
                <li
                    v-for="p in pieces"
                    :key="p.handle"
                >
                    <NuxtLink
                        :to="localePath(p.handle === open ? '/' : `/product/${p.handle}`)"
                        :aria-expanded="p.handle === open"
                        class="home__row"
                    >
                        {{ p.name }} <span v-if="p.price">${{ p.price }}</span>
                    </NuxtLink>
                    <Transition
                        name="home__open"
                        @after-enter="keepInView"
                    >
                        <div
                            v-if="p.handle === open"
                            class="home__open"
                        >
                            <ProductSection :piece="p" />
                        </div>
                    </Transition>
                </li>
            </ul>
        </div>
        <NuxtPage />
    </main>
</template>

<style scoped>
/* The whole shop in one screen: the name, and what there is. A piece opens where it stands. */
.home {
    --row: clamp(44px, 7.2svh, 64px);
    --picture: min(44vw, 100svh - 9rem);

    position: relative;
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

.home__rows li {
    border-block-end: var(--rule-stitch);
}

.home__rows li:first-child {
    border-block-start: var(--rule-stitch);
}

.home__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: var(--row);
    font-size: clamp(1.0625rem, 0.6rem + 0.8svh + 0.25vw, 1.25rem);
    transition: padding var(--transition-base), color var(--transition-base);
}

.home__row span {
    color: var(--grey-400);
}

.home__row:is(:hover, :focus-visible, [aria-expanded='true']),
.home__row:is(:hover, :focus-visible, [aria-expanded='true']) span {
    color: var(--grey-200);
}

.home__row:is(:hover, :focus-visible):not([aria-expanded='true']) {
    padding-inline: clamp(6px, 1vw, 14px);
}

.home__open {
    display: grid;
    grid-template-rows: 1fr;
    transition: grid-template-rows var(--transition-slow), opacity var(--transition-slow);
}

.home__open > * {
    min-height: 0;
    overflow: clip;
    overflow-clip-margin: 6px;
}

.home__open-enter-from,
.home__open-leave-to {
    grid-template-rows: 0fr;
    opacity: 0;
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
