<script setup lang="ts">
// Posts to /api/bug-report, which saves the message (workers/messages)
// and fails if it could not.

definePageMeta({ circle: true })

useSeoMeta({ title: 'Contact — Stitch & Ash' })

const name = ref('')
const email = ref('')
const message = ref('')

const submitting = ref(false)
const success = ref(false)
const errorMsg = ref('')

const MIN_MESSAGE = 10

async function onSubmit() {
  errorMsg.value = ''
  if (message.value.trim().length < MIN_MESSAGE) {
    errorMsg.value = `Write at least ${MIN_MESSAGE} characters.`
    return
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
    errorMsg.value = 'Check the email address.'
    return
  }
  submitting.value = true
  try {
    const res = await fetch('/api/bug-report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        description: message.value.trim(),
        email: email.value.trim(),
        route: '/contact',
        contactName: name.value.trim(),
      }),
    })
    if (res.ok) {
      success.value = true
      name.value = ''
      email.value = ''
      message.value = ''
      return
    }
    errorMsg.value = `Not sent (${res.status}). Try again.`
  } catch (err) {
    errorMsg.value = 'Not sent. Check your connection and try again.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="contact wrap--wide">
    <Breadcrumbs page="Contact" />
    <h1 class="page-title">Contact</h1>

    <form v-if="!success" class="contact__form" novalidate @submit.prevent="onSubmit">
      <label class="contact__field">
        <span class="contact__label">Name</span>
        <input
          v-model="name"
          type="text"
          name="name"
          autocomplete="name"
          class="contact__input"
        >
      </label>

      <label class="contact__field">
        <span class="contact__label">Email</span>
        <input
          v-model="email"
          type="email"
          name="email"
          autocomplete="email"
          class="contact__input"
          required
        >
      </label>

      <label class="contact__field">
        <span class="contact__label">Message</span>
        <textarea
          v-model="message"
          name="message"
          rows="5"
          maxlength="5000"
          class="contact__input contact__input--area"
          :aria-describedby="errorMsg ? 'contact-error' : undefined"
          required
        />
      </label>

      <p
        v-if="errorMsg"
        id="contact-error"
        class="contact__error"
        role="alert"
      >
        {{ errorMsg }}
      </p>

      <button type="submit" class="btn-primary" :disabled="submitting" :aria-busy="submitting">
        {{ submitting ? 'Sending' : 'Send' }}
      </button>
    </form>
    <p v-else class="contact__sent" role="status">Sent.</p>

    <p class="contact__orders">
      Shipping, sizes and returns are on <NuxtLink to="/about">About</NuxtLink>.
      Already ordered? <NuxtLink to="/account">Check the status</NuxtLink>.
    </p>
  </main>
</template>

<style scoped>
.contact {
  align-content: center;
  gap: var(--space-xl);
  padding-block-end: var(--section-lg);
}

.contact > * {
  max-width: 30rem;
}

.contact__form {
  display: grid;
  gap: var(--space-lg);
}

.contact__field {
  display: grid;
  gap: var(--space-xs);
}

.contact__label {
  color: var(--grey-400);
  font-size: var(--text-sm);
}

.contact__input {
  width: 100%;
  min-height: 44px;
  padding: var(--space-sm) var(--space-md);
  border: var(--rule-control);
  background: var(--charcoal);
  color: var(--grey-200);
  font: inherit;
}

/* Below 16px, iOS zooms the page when a field is tapped. */
@media (max-width: 720px) {
  .contact__input {
    font-size: 1rem;
  }
}

.contact__input--area {
  min-height: 9rem;
  resize: vertical;
}

.contact__error {
  margin: 0;
  color: var(--grey-200);
  text-decoration: underline;
  text-underline-offset: 0.25em;
}

.contact__sent,
.contact__orders {
  margin: 0;
}

.contact__orders {
  color: var(--grey-400);
}

.contact__orders a {
  color: var(--grey-200);
  text-decoration: underline;
  text-underline-offset: 0.25em;
}
</style>
