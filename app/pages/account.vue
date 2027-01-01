<script setup lang="ts">
// Orders live in Shopify's hosted account; this site keeps no login of its own
// (docs/decisions/2026-07-21-shopify-as-system-of-record.md).
import { CUSTOMER_ACCOUNT_URL } from '~/utils/customer-account'

definePageMeta({ circle: true })

useSeoMeta({ title: 'Orders — Stitch & Ash' })
</script>

<template>
  <main class="account wrap--wide">
    <Breadcrumbs page="Orders" />
    <h1 class="page-title">Orders</h1>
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

.account__help {
  color: var(--grey-400);
}

.account__help a {
  color: var(--grey-200);
  text-decoration: underline;
  text-underline-offset: 0.25em;
}
</style>
