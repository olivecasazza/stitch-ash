<script setup lang="ts">
/** The name as written with the pen. Takes the text colour and fills the width it is given. */
</script>

<template>
    <span class="written">
        <span class="sr-only">Stitch &amp; Ash</span>
        <span
            class="written__ink"
            aria-hidden="true"
        />
    </span>
</template>

<style scoped>
.written {
    display: block;
}

.written__ink {
    display: block;
    aspect-ratio: 2115 / 661;
    background: currentColor;
    mask: url('~/assets/name.svg') center / contain no-repeat;
}
</style>
