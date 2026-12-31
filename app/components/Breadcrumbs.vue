<script setup lang="ts">
/** The way back: Home, any page between, then this one. */
defineProps<{
    page: string
    between?: { name: string, to: string }[]
}>()

const localePath = useLocalePath()
</script>

<template>
    <nav
        class="crumbs"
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
    margin-left: calc(4ch - 44px);
}

.crumbs a:hover {
    color: var(--grey-200);
    text-decoration: underline dashed;
}
</style>
