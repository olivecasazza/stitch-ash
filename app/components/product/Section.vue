<script setup lang="ts">
/** One piece, opened under its row on the landing. */
const props = defineProps<{ piece: Piece }>()

const localePath = useLocalePath()

const sized = computed(() => props.piece.sizes.length > 1)
const size = ref(props.piece.sizes[0] ?? '')

const variantId = computed(() => resolveVariantId({
    variants: props.piece.variants,
    selectedSize: sized.value ? size.value : null,
}))
const canBuy = computed(() => props.piece.variants.find(v => v.id === variantId.value)?.availableForSale === true)

const { add, open: cartOpen } = useCart()

async function buy() {
    if (!variantId.value || !canBuy.value) return
    // the cart panel opening is the feedback; a toast would cover its Checkout button
    await add(variantId.value, 1, { notify: false })
    cartOpen.value = true
}
</script>

<template>
    <section
        class="piece"
        :aria-label="piece.name"
    >
        <ProductGallery
            :pictures="piece.pictures"
            :note="piece.rendered ? 'Rendering' : undefined"
            :model="piece.model"
            class="piece__pictures"
        />
        <p
            v-if="piece.about"
            class="piece__about"
        >
            {{ piece.about }}
        </p>
        <dl class="piece__facts">
            <div
                v-for="d in piece.details"
                :key="d.label"
            >
                <dt>{{ d.label }}</dt>
                <dd>{{ d.lines.join(' ') }}</dd>
            </div>
            <div>
                <dt>Shipping &amp; Returns</dt>
                <dd><NuxtLink :to="localePath('/about#shipping')">Details on About</NuxtLink></dd>
            </div>
        </dl>
        <div class="piece__buy">
            <SizeSelector
                v-if="sized"
                v-model="size"
                :sizes="piece.sizes"
            />
            <button
                type="button"
                class="btn-primary"
                :disabled="!canBuy"
                @click="buy"
            >
                {{ canBuy ? 'Add to cart' : variantId ? 'Sold out' : 'Unavailable' }}
            </button>
        </div>
    </section>
</template>

<style scoped>
.piece__about {
    margin: 0;
    padding-block: var(--space-xs) var(--space-lg);
    font-size: var(--text-base);
    line-height: 1.55;
}

.piece__facts {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: var(--space-xs) var(--space-xl);
    margin: 0;
    padding-block: var(--space-xs) var(--space-xl);
    color: var(--grey-200);
    font-size: var(--text-base);
    line-height: 1.45;
}

.piece__facts div {
    display: contents;
}

.piece__facts dt {
    color: var(--grey-400);
}

.piece__facts dd {
    margin: 0;
}

/* A 44px target that takes only its line of the table. */
.piece__facts a {
    display: inline-block;
    margin-block: -13px;
    padding-block: 13px;
    text-decoration: underline;
    text-underline-offset: 0.25em;
}

.piece__buy {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-md) var(--space-xl);
    padding-block-end: var(--space-xl);
}

.piece__buy .btn-primary {
    flex: 1 0 9rem;
}

/* The picture takes the place of the circle, beside the column. */
@media (min-width: 721px) {
    .piece__pictures {
        position: absolute;
        inset-block: 0 clamp(1.5rem, 9svh, 5.5rem);
        inset-inline-end: var(--gutter);
        width: var(--picture);
        height: fit-content;
        margin-block: auto;
    }
}

/* On a phone, buying comes before reading. */
@media (max-width: 720px) {
    .piece {
        display: flex;
        flex-direction: column;
    }

    .piece__about,
    .piece__facts {
        order: 1;
    }

    .piece__pictures {
        width: min(100%, 46svh);
        margin-inline: auto;
        padding-block-end: var(--space-lg);
    }
}
</style>
