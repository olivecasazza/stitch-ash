<script setup lang="ts">
// Orders live in Shopify's hosted account; this site keeps no login of its own
// (docs/decisions/2026-07-21-shopify-as-system-of-record.md).
import { CUSTOMER_ACCOUNT_URL } from '~/utils/customer-account'

definePageMeta({ circle: true })

useSeoMeta({ title: 'Orders — Stitch & Ash' })
</script>

<template>
  <main class="account wrap--wide">
    <h1 class="account__title">Orders</h1>
    <p>Sign in with the email from checkout to see status and tracking.</p>
    <a :href="CUSTOMER_ACCOUNT_URL" class="btn-primary">Open orders</a>
    <p class="account__help">Can’t find it? <NuxtLink to="/contact">Get in touch</NuxtLink>.</p>
  </main>
</template>

<style scoped>
.account {
  align-content: center;
  justify-items: start;
  gap: var(--space-xl);
  padding-block-end: var(--section-xl);
}

.account > p {
  max-width: 30rem;
  margin: 0;
}

.account__title {
  margin: 0;
  font-size: var(--text-2xl);
  font-weight: 500;
  letter-spacing: 0.1em;
  line-height: 1.1;
  text-transform: uppercase;
}

.account__help {
  color: var(--grey-400);
}

.account__help a {
  color: var(--bone);
  text-decoration: underline;
  text-underline-offset: 0.25em;
}
</style>
