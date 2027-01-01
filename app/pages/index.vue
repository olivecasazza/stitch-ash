<script setup lang="ts">
import { RENDERED } from '~/data/pictures'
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

const { data: connection, refresh, status } = await useStorefrontData(computed(() => `home-products-${locale.value}`), `#graphql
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
    // never cached: a change in Shopify shows at once, and a failed answer is not remembered
    transform: data => data?.products,
})

/** Everything said about a piece is Shopify's. Only the renderings are ours, until there are photographs. */
const pieces = computed<Piece[]>(() => flattenConnection(connection.value).map((p) => {
    const ours = RENDERED[p.handle], variants = flattenConnection(p.variants)
    return {
        handle: p.handle,
        name: p.title,
        price: formatPriceAmount(variants[0]?.price.amount, locale.value),
        about: specAbout(p.descriptionHtml),
        details: specSections(p.descriptionHtml),
        sizes: resolveSizeValues(variants.map(v => v.title)),
        pictures: ours?.renders ?? flattenConnection(p.images).map(i => ({ src: i.url as string, alt: i.altText ?? p.title })),
        rendered: !!ours,
        model: ours?.model,
        variants,
    }
}))

const piece = computed(() => pieces.value.find(p => p.handle === open.value))

const missing = () => {
    const { statusText } = resolveNotFoundCopy({ resource: 'product', translate: t })
    return createError({ statusCode: 404, statusMessage: statusText, message: statusText })
}
// a piece is only missing if Shopify answered without it
if (connection.value && open.value && !piece.value) throw missing()
watch([open, connection], () => connection.value && open.value && !piece.value && showError(missing()))
onMounted(() => connection.value || refresh())

// so a picture is there the moment its piece opens
onMounted(() => watch(pieces, all => all.forEach((p) => {
    if (p.pictures[0]) new Image().src = p.pictures[0].src
}), { immediate: true }))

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
            <p
                v-if="!connection"
                class="home__closed"
                role="status"
            >
                The shop did not load.
                <button
                    type="button"
                    :disabled="status === 'pending'"
                    @click="refresh()"
                >
                    Try again
                </button>
            </p>
            <ul
                v-else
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
    /* just under half the page, which stops growing before a wide screen does */
    --half: calc((min(100vw, var(--content-wide)) - 2 * var(--gutter)) * 0.48);
    --picture: min(var(--half), 100svh - 9rem);

    position: relative;
    display: grid;
    align-items: center;
    padding-block-end: clamp(1.5rem, 9svh, 5.5rem);
}

.home__column {
    width: min(var(--half), 90svh);
}

h1 {
    margin: 0;
}

.home__rows {
    margin: clamp(12px, 3svh, 36px) 0 0;
    padding: 0;
    list-style: none;
}

.home__closed {
    margin: clamp(12px, 3svh, 36px) 0 0;
    color: var(--grey-400);
}

.home__closed button {
    min-height: 44px;
    color: var(--grey-200);
    text-decoration: underline;
    text-underline-offset: 0.25em;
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
