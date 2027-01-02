<script setup lang="ts">
/** The way back: Home, any page between, then this one. */
defineProps<{
    page: string
    between?: { name: string, to: string }[]
}>()

const localePath = useLocalePath()
const route = useRoute()
</script>

<template>
    <nav
        class="crumbs"
        :class="{ 'crumbs--first': route.meta.landing }"
        aria-label="Breadcrumb"
    >
        <ol>
            <li><NuxtLink :to="localePath('/')">Home</NuxtLink></li>
            <li
                v-for="b in between"
                :key="b.to"
            >
                <NuxtLink :to="localePath(b.to)">{{ b.name }}</NuxtLink>
            </li>
            <li aria-current="page">{{ page }}</li>
        </ol>
    </nav>
</template>

<style scoped>
.crumbs {
    color: var(--grey-400);
    font-size: var(--text-base);
}

.crumbs ol {
    display: flex;
    flex-wrap: wrap;
    margin: 0;
    padding: 0;
    list-style: none;
}

.crumbs li {
    display: flex;
    align-items: center;
    min-height: 44px;
}

.crumbs li + li::before {
    content: '/' / '';
    margin-inline: var(--space-sm);
}

.crumbs a {
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    min-width: 44px;
    min-height: 44px;
    text-underline-offset: 0.6em;
}

/* the target is wider than the word: line the word up with the page */
.crumbs li:first-child a {
    margin-left: min(0px, 4ch - 44px);
}

.crumbs a:hover {
    color: var(--grey-200);
    text-decoration: underline dashed;
}

/* In the header's row, after the written name. A phone has no room there, so they stay above the title. */
@media (min-width: 721px) {
    nav.crumbs {
        --after: calc(var(--header-name) + var(--space-xl));

        position: absolute;
        inset-block-start: calc(-1 * var(--header-height));
        inset-inline-start: calc(max(0px, (100% - var(--content-wide)) / 2) + var(--gutter) + var(--after));
        z-index: 3;
        display: flex;
        align-items: center;
        width: max-content;
        max-width: 40%;
        height: var(--header-height);
    }

    /* an open piece has the written name on the page, not in the header */
    nav.crumbs--first {
        --after: 0px;
    }

    .crumbs ol {
        flex-wrap: nowrap;
        min-width: 0;
        white-space: nowrap;
    }

    .crumbs li[aria-current] {
        overflow: hidden;
    }
}
</style>
