<script setup lang="ts">
defineProps<{ sizes: string[] }>()
const chosen = defineModel<string>({ default: '' })
const name = useId()
</script>

<template>
  <fieldset class="sizes">
    <legend class="sr-only">Size</legend>
    <label v-for="size in sizes" :key="size">
      <input v-model="chosen" type="radio" :name="name" :value="size" class="sr-only">
      <span>{{ size }}</span>
    </label>
  </fieldset>
</template>

<style scoped>
.sizes {
  display: flex;
  margin: 0 0 0 -0.6rem;
  padding: 0;
  border: 0;
}

.sizes label {
  position: relative;
  display: grid;
  place-items: center;
  min-width: 44px;
  min-height: 48px;
  cursor: pointer;
}

.sizes span {
  padding-block: 0.15em;
  border-block-end: 2px dashed transparent;
  color: var(--grey-400);
  font-size: var(--text-lg);
  transition: color var(--transition-base);
}

.sizes label:hover span,
.sizes input:checked + span {
  color: var(--grey-200);
}

.sizes input:checked + span {
  border-color: var(--grey-200);
}

.sizes input:focus-visible + span {
  outline: 2px solid var(--focus);
  outline-offset: 4px;
}
</style>
