<script setup lang="ts">
const props = defineProps<{ circle?: boolean }>()
const route = useRoute()

/** Quiet pages get the circle behind them. Pages with pictures or a cart stay plain. */
const circle = computed(() => props.circle || route.meta.circle === true)
</script>

<template>
    <div class="page-shell">
        <a
            href="#main-content"
            class="skip-link"
        >Skip to content</a>
        <StitchCircle
            v-if="circle"
            :class="{ 'stitch-circle--behind': route.meta.landing && route.params.handle }"
        />
        <Header />
        <div
            id="main-content"
            class="page-main"
            tabindex="-1"
        >
            <slot />
        </div>
    </div>
</template>

<style>
.page-shell {
    position: relative;
    display: flex;
    flex-direction: column;
    min-height: 100svh;
    overflow-x: clip;
}

.page-main {
    position: relative;
    display: grid;
    flex: 1;
}

.page-main:focus {
    outline: none;
}

.skip-link {
    position: absolute;
    top: -100%;
    left: var(--gutter);
    z-index: 100;
    padding: var(--space-md) var(--space-lg);
    background: var(--white);
    color: var(--ink-black);
    font-size: var(--text-sm);
}

.skip-link:focus {
    top: var(--space-md);
}
</style>
