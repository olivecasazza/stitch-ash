<script setup lang="ts">
import { renderOf } from '~/data/products'

const props = defineProps<{
    handle: string
    name: string
    price: number | string
    imageSrc?: string
    imageAlt?: string
}>()

const { locale } = useI18n()
const localePath = useLocalePath()

const picture = computed(() => renderOf(props.handle) ?? (props.imageSrc ? { src: props.imageSrc, alt: props.imageAlt ?? '' } : undefined))
// '' for a blank amount, so a card never shows a bare "$"
const amount = computed(() => formatPriceAmount(props.price, locale.value))
</script>

<template>
    <NuxtLink
        :to="localePath(`/product/${handle}`)"
        class="product-card"
    >
        <img
            v-if="picture"
            :src="picture.src"
            :alt="picture.alt"
            width="1400"
            height="1400"
            decoding="async"
        >
        <span class="product-card__line">
            <span>{{ name }}</span>
            <span
                v-if="amount"
                class="product-card__price"
            >${{ amount }}</span>
        </span>
    </NuxtLink>
</template>

<style scoped>
.product-card {
    display: grid;
    align-content: start;
    color: var(--bone);
}

.product-card img {
    width: 100%;
    height: auto;
    aspect-ratio: 1;
    object-fit: cover;
    background: var(--charcoal);
}

.product-card__line {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 56px;
    border-block-end: var(--rule-stitch);
    font-size: var(--text-lg);
    font-weight: 500;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    transition: padding var(--transition-base);
}

.product-card__price {
    color: var(--grey-400);
    font-feature-settings: 'tnum' 1;
    letter-spacing: 0;
}

.product-card:is(:hover, :focus-visible) .product-card__line {
    padding-inline: var(--space-sm);
    color: var(--white);
}
</style>
