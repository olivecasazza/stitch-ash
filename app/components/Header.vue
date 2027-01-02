<script setup lang="ts">
const { quantity } = useCart()
const localePath = useLocalePath()
const route = useRoute()

/** The landing, with or without a piece open. */
const landing = computed(() => route.meta.landing === true)
const home = computed(() => landing.value && !route.params.handle)
const cartLabel = computed(() => `Cart, ${quantity.value ?? 0} items`)
</script>

<template>
    <header class="site-header wrap--wide">
        <!-- The landing carries the name at full size, so the header leaves it out there. -->
        <NuxtLink
            v-if="!landing"
            :to="localePath('/')"
            class="site-header__name"
        >
            <WrittenName />
        </NuxtLink>

        <nav
            class="site-header__nav"
            aria-label="Site"
        >
            <NuxtLink
                v-if="!home"
                :to="localePath('/')"
            >Shop</NuxtLink>
            <NuxtLink :to="localePath('/about')">About</NuxtLink>
            <NuxtLink :to="localePath('/contact')">Contact</NuxtLink>
            <NuxtLink
                :to="localePath('/cart')"
                :aria-label="cartLabel"
            >
                Cart
                <ClientOnly fallback="0">
                    <span class="site-header__count">{{ quantity ?? 0 }}</span>
                </ClientOnly>
            </NuxtLink>
        </nav>
    </header>

    <CartModal />
</template>

<style scoped>
.site-header {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: var(--space-md);
    min-height: var(--header-height);
}

.site-header__name {
    display: flex;
    align-items: center;
    min-height: 44px;
    color: var(--grey-200);
}

.site-header__name > * {
    width: clamp(4.25rem, 27vw - 1.25rem, var(--header-name));
}

.site-header__nav {
    display: flex;
    gap: clamp(0.5rem, 2vw, 1.75rem);
    margin-inline-start: auto;
    font-size: var(--text-base);
}

.site-header__nav a {
    display: inline-flex;
    align-items: center;
    gap: 0.6em;
    min-width: 44px;
    min-height: 44px;
    color: var(--grey-400);
    text-underline-offset: 0.6em;
}

.site-header__nav a:hover {
    color: var(--grey-200);
}

.site-header__nav a[aria-current='page'] {
    color: var(--grey-200);
    text-decoration: underline dashed;
}

.site-header__count {
    font-feature-settings: 'tnum' 1;
}
</style>
