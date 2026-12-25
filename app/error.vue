<script setup lang="ts">
import type { NuxtError } from '#app'

import * as locales from '@nuxt/ui/locale'

import { customerVisibleNotFoundMessage } from '~/utils/not-found'

const props = defineProps<{
    error: NuxtError
}>()

const { shopify: { shopName } } = useAppConfig()
const { language } = useLocalization()
const { id, init, get } = useCart()
const localePath = useLocalePath()
const { t } = useI18n()
const route = useRoute()

const lang = computed(() => locales[language.value].code)
const dir = computed(() => locales[language.value].dir)

/**
 * STI-444: the 404 sentence a customer is shown, with the request path removed.
 *
 * `statusMessage` is rendered here, and for a URL that matched no route Nuxt
 * builds it as `Page not found: ${to.fullPath}` in framework code, so every
 * mistyped link echoed the failing URL back at the requester. The path also
 * arrives in `error.url` and the server log, which is where operators want it.
 */
const errorMessage = computed(() => {
    if (props.error.statusCode !== 404) {
        return props.error.statusMessage || props.error.message
    }

    return customerVisibleNotFoundMessage({
        resource: 'page',
        translate: t,
        candidate: props.error.statusMessage || props.error.message,
        requestPath: route.path,
    })
})

useHead({
    htmlAttrs: {
        lang,
        dir,
    },
    title: shopName,
})

watch(id, value => !value ? init().then(get) : get(), { immediate: true })
</script>

<template>
    <UApp :locale="locales[language]">
        <NuxtLayout circle>
            <main class="error-page wrap--wide">
                <h1 class="sr-only">{{ props.error.statusCode }}</h1>
                <p class="error-message">{{ errorMessage }}</p>
                <NuxtLink
                    :to="localePath('/')"
                    class="btn-primary"
                >Home</NuxtLink>
            </main>
        </NuxtLayout>
    </UApp>
</template>

<style scoped>
.error-page {
    align-content: center;
    justify-items: start;
    gap: var(--space-xl);
    padding-block-end: var(--section-xl);
}

.error-message {
    margin: 0;
    font-size: var(--text-2xl);
    font-weight: 500;
    letter-spacing: 0.1em;
    line-height: 1.1;
    text-transform: uppercase;
}
</style>
