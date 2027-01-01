<script setup lang="ts">
import { ABOUT, QUESTIONS } from '~/data/faq'

const localePath = useLocalePath()

// a question about a piece goes when the piece is not for sale
const { data: handles } = await useStorefrontData('about-products', `#graphql
  query FetchAboutProducts($first: Int) {
    products(first: $first) {
      nodes {
        handle
      }
    }
  }
`, {
    variables: { first: 50 },
    transform: data => data?.products?.nodes.map(p => p.handle),
})
const questions = computed(() => QUESTIONS.filter(q => !q.about || handles.value?.includes(q.about)))

useSeoMeta({ title: 'About — Stitch & Ash', description: ABOUT[0] })
</script>

<template>
    <main class="about wrap--wide">
        <Breadcrumbs page="About" />
        <h1 class="page-title">About</h1>
        <p
            v-for="line in ABOUT"
            :key="line"
        >
            {{ line }}
        </p>

        <h2>Questions</h2>
        <section
            v-for="q in questions"
            :id="q.id"
            :key="q.id"
        >
            <h3>{{ q.ask }}</h3>
            <p
                v-for="(line, i) in q.answer"
                :key="line"
            >
                {{ line }}
                <NuxtLink
                    v-if="q.link && i === q.answer.length - 1"
                    :to="localePath(q.link.to)"
                >{{ q.link.name }}</NuxtLink>
            </p>
            <dl v-if="q.figures">
                <div
                    v-for="[name, value] in q.figures"
                    :key="name"
                >
                    <dt>{{ name }}</dt>
                    <dd>{{ value }}</dd>
                </div>
            </dl>
        </section>
    </main>
</template>

<style scoped>
.about {
    align-content: start;
    padding-block: var(--space-xl) var(--section-lg);
    color: var(--grey-200);
    font-size: var(--text-base);
    line-height: 1.6;
}

.about > * {
    max-width: 36rem;
}

.about p {
    margin: var(--space-md) 0 0;
}

h2 {
    margin: var(--space-3xl) 0 var(--space-lg);
    font-size: var(--text-xl);
    font-weight: 400;
}

section {
    padding-block: var(--space-lg);
    border-block-start: var(--rule-stitch);
}

h3 {
    margin: 0;
    font-size: inherit;
    font-weight: 500;
}

section p,
dt {
    color: var(--grey-400);
}

section p {
    margin-block-start: var(--space-xs);
}

section a {
    display: inline-block;
    margin-block: -12px;
    padding-block: 12px;
    color: var(--grey-200);
    text-decoration: underline;
    text-underline-offset: 0.25em;
}

dl {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: var(--space-xs) var(--space-xl);
    margin: var(--space-md) 0 0;
}

dl div {
    display: contents;
}

dd {
    margin: 0;
}
</style>
