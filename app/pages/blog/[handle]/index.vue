<script setup lang="ts">
import { resolveNotFoundCopy } from '~/utils/not-found'

definePageMeta({
    validate: route => typeof route.params.handle === 'string',
})

const { shopify: { shopName } } = useAppConfig()
const localePath = useLocalePath()
const { locale, t } = useI18n()
const route = useRoute()

const notFoundCopy = resolveNotFoundCopy({ resource: 'blog', translate: t })

const handle = computed(() => route.params.handle as string)

const { data: blog, error } = await useStorefrontData(`blog-${locale.value}-${handle.value}`, `#graphql
    query FetchBlog($handle: String) {
        blog(handle: $handle) {
            ...BlogFields
        }
    }
    ${BLOG_FRAGMENT}
`, {
    variables: {
        handle: handle.value,
    },
    transform: data => data?.blog,
    cache: 'long',
})

if (!blog.value || error.value) {
    // STI-556: `statusText` no longer carries `route.fullPath`; see
    // app/pages/collection/[handle].vue for the full note.
    throw createError({
        status: 404,
        statusText: notFoundCopy.statusText,
        message: notFoundCopy.statusText,
    })
}

useSeoMeta({
    title: `${blog.value?.seo?.title ?? blog.value?.title} | ${shopName}`,
    description: blog.value?.seo?.description ?? $t('seo.description'),
})
</script>

<template>
  <main class="wrap" style="padding-block: clamp(2rem, 4vw, 3.5rem) clamp(3rem, 8vw, 6rem);">
    <Breadcrumbs :page="blog?.title ?? ''" />

    <h1 class="blog-title">{{ blog?.title }}</h1>

    <div class="blog-posts">
      <article
        v-for="article in flattenConnection(blog?.articles)"
        :key="article.id"
        class="blog-card"
      >
        <NuxtLink
          :to="localePath(`/blog/${handle}/${article.handle}`)"
          class="blog-card__link"
        >
          <h2 class="blog-card__title">{{ article.title }}</h2>
          <time class="blog-card__date">{{ article.publishedAt }}</time>
          <p v-if="article.excerpt" class="blog-card__excerpt">{{ article.excerpt }}</p>
        </NuxtLink>
      </article>
    </div>
  </main>
</template>

<style scoped>
.blog-title {
  margin: 0 0 var(--space-3xl);
  font-weight: 500;
  font-size: clamp(2rem, 4vw, 3rem);
  color: var(--grey-200);
  line-height: 1.05;
}

.blog-posts {
  display: grid;
  gap: var(--space-2xl);
}

.blog-card {
  border-bottom: var(--rule-light);
  padding-block-end: var(--space-2xl);
}

.blog-card__link {
  display: block;
  text-decoration: none;
  color: inherit;
  transition: opacity var(--transition-base);
}

.blog-card__link:hover {
  opacity: 0.85;
}

.blog-card__title {
  margin: 0 0 4px;
  font-weight: 500;
  font-size: var(--text-xl);
  color: var(--grey-200);
}

.blog-card__date {
  display: block;
  font-size: var(--text-xs);
  color: var(--grey-400);
  margin-block-end: 4px;
}

.blog-card__excerpt {
  margin: 0;
  font-size: var(--text-base);
  color: var(--grey-400);
  line-height: 1.5;
}
</style>
