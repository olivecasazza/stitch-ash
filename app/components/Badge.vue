<script setup lang="ts">
const props = withDefaults(defineProps<{
  variant?: 'embroidered' | 'limited-run' | 'low-stock' | 'made-to-order'
}>(), {
  variant: 'embroidered'
})

const labels: Record<string, string> = {
  'embroidered':    'Embroidered',
  'limited-run':    'Limited run',
  'low-stock':      'Low stock',
  'made-to-order':  'Made to order',
}

const label = computed(() => labels[props.variant] ?? props.variant)
</script>

<template>
  <span class="badge" :class="`badge--${variant}`">{{ label }}</span>
</template>

<style scoped>
.badge {
  display: inline-block;
  font-size: var(--text-xs);
  line-height: 1.3;
  white-space: nowrap;
  padding: 0px 8px;
  font-feature-settings: "tnum" 1;
  background: transparent;
  color: var(--grey-400);
  border: 1px solid var(--primary);
}
</style>
