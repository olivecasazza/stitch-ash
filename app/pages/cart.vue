<script setup lang="ts">
/**
 * STI-653: /cart — the addressable cart route.
 *
 * Before this page the cart existed only as `app/components/cart/Modal.vue`,
 * a slideover mounted from the header. There was no URL for it: the header
 * control was a `<button>` that set `open = true`, so the cart could not be
 * bookmarked, shared, opened in a second tab, or recovered after a session
 * drop. The GM ground-truth audit on STI-492 measured four 404s for every cart
 * URL a buyer would guess, and closed STI-624 on a surface it could not
 * reproduce — which is the concrete cost of a modal-only cart.
 *
 * The data is not duplicated here. `app.vue` already runs
 * `watch(id, ... init().then(get) : get(), { immediate: true })` on every
 * route, so the `useCart()` refs this page reads are the same ones the slideover
 * reads, hydrated from the same `shopify-cart-id` cookie. Reload, deep link,
 * new tab and back-button all resolve to the same Shopify cart because the
 * cookie is the only persistence the composable has ever had.
 *
 * Footer totals are deliberately the same shape as the slideover's, and for the
 * same reason: `subtotal` is a `MoneyV2 | undefined` that is TRUTHY at $0.00, so
 * every gate here is on `lines.length` (the footer as a whole) and on `subtotal`
 * (the narrower gate that also narrows the type for `ProductPrice`).
 */

const { loading, lines, quantity, subtotal, checkoutUrl } = useCart()

useSeoMeta({
    title: 'Cart — Stitch & Ash',
})

const localePath = useLocalePath()

// Checkout is a link to the `checkoutUrl` Shopify minted for THIS cart, so it
// is only a link when there is somewhere to go and nothing in flight. When a
// mutation is open the target is a stale URL, so the control becomes a real
// (aria-disabled) <button> instead — `:disabled` on an <a> is inert. Same
// two-branch shape the slideover footer uses, for the same reason.
const checkoutReady = computed(() => !loading.value && lines.value.length > 0)

const hasLines = computed(() => lines.value.length > 0)
</script>

<template>
    <main class="cart wrap--wide">
        <h1 class="cart__title">
            {{ $t('cart.title') }}
        </h1>

        <!-- A count needs vue-i18n's plural forms, not bare `{count}`
         interpolation — the latter renders "1 items". Passing the number (not
         `{ count: n }`) is what selects the plural branch. -->
        <p
            v-if="quantity"
            class="cart__count"
        >
            {{ $t('cart.itemCount', quantity) }}
        </p>

        <!-- Empty state. A real page, not a 404: the route exists whether or not
         there is anything in it, so a shared or reloaded /cart always has
         somewhere to land. -->
        <section
            v-if="!hasLines"
            class="cart__empty"
            aria-labelledby="cart-empty-h"
        >
            <h2
                id="cart-empty-h"
                class="cart__empty-title"
            >
                {{ $t('cart.emptyTitle') }}
            </h2>
            <NuxtLink
                :to="localePath('/shop')"
                class="btn-primary cart__empty-cta"
            >
                {{ $t('cart.emptyAction') }}
            </NuxtLink>
        </section>

        <section
            v-else
            class="cart__panel"
            aria-labelledby="cart-lines-h"
        >
            <h2
                id="cart-lines-h"
                class="cart__sub"
            >
                {{ $t('cart.items') }}
            </h2>

            <ul class="cart__lines">
                <li
                    v-for="line in lines"
                    :key="line.id"
                    class="cart__line"
                >
                    <CartLineItem :line="line" />
                </li>
            </ul>

            <!-- Footer. Gated on lines first and subtotal second — see the header of
           this file; a money object is truthy at $0.00. -->
            <div class="cart__footer">
                <div class="cart__totals">
                    <p class="cart__totals-label">
                        {{ $t('cart.subtotal') }}
                    </p>

                    <div class="cart__totals-value">
                        <ProductPrice
                            v-if="subtotal"
                            :price="subtotal"
                            class="cart__totals-amount"
                        />
                        <span
                            v-else
                            class="cart__totals-amount"
                        >—</span>

                        <Icon
                            v-if="loading"
                            name="i-lucide-loader-circle"
                            class="cart__spinner"
                        />
                    </div>
                </div>

                <p class="cart__note">
                    {{ $t('cart.note') }}
                </p>

                <a
                    v-if="checkoutReady && checkoutUrl"
                    :href="checkoutUrl"
                    class="btn-primary cart__checkout"
                >
                    {{ $t('cart.checkout') }}
                    <Icon
                        name="i-lucide-arrow-right"
                        class="cart__checkout-icon"
                    />
                </a>
                <button
                    v-else
                    type="button"
                    class="btn-primary cart__checkout"
                    aria-disabled="true"
                    :disabled="true"
                >
                    {{ $t('cart.checkout') }}
                </button>
            </div>
        </section>
    </main>
</template>

<style scoped>
.cart {
  align-content: start;
  padding-block: var(--space-2xl) var(--section-xl);
}

.cart > * {
  width: 100%;
  max-width: 40rem;
}

.cart__title {
  margin: 0;
  font-size: var(--text-2xl);
  font-weight: 500;
  letter-spacing: 0.1em;
  line-height: 1.1;
  text-transform: uppercase;
}

.cart__count {
  margin: var(--space-sm) 0 0;
  color: var(--grey-400);
}

.cart__sub {
  position: absolute;
  clip-path: inset(50%);
}

.cart__lines {
  margin: var(--space-2xl) 0 0;
  padding: 0;
  border-block-start: var(--rule-stitch);
  list-style: none;
}

.cart__footer {
  display: grid;
  gap: var(--space-lg);
  margin-block-start: var(--space-xl);
}

.cart__totals {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.cart__totals-label {
  margin: 0;
  color: var(--grey-400);
}

.cart__totals-value {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
}

.cart__totals-amount {
  color: var(--bone);
  font-size: var(--text-lg);
}

.cart__spinner {
  color: var(--grey-400);
}

.cart__note {
  margin: 0;
  color: var(--grey-400);
  font-size: var(--text-sm);
}

.cart__empty {
  display: grid;
  justify-items: start;
  gap: var(--space-xl);
  margin-block-start: var(--space-xl);
}

.cart__empty-title {
  margin: 0;
  color: var(--grey-400);
  font-size: var(--text-lg);
  font-weight: 400;
}
</style>
