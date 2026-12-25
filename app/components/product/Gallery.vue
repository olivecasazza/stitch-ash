<script setup lang="ts">
const props = defineProps<{
    pictures: { src: string, alt: string }[]
    /** Printed under the picture, e.g. to say it is a rendering. */
    note?: string
}>()

const shown = ref(0)
const current = computed(() => props.pictures[shown.value] ?? props.pictures[0])
watch(() => props.pictures, () => shown.value = 0)
</script>

<template>
    <figure
        v-if="current"
        class="gallery"
    >
        <img
            :src="current.src"
            :alt="current.alt"
            class="gallery__main"
            width="1400"
            height="1400"
            fetchpriority="high"
        >
        <figcaption class="gallery__foot">
            <span
                v-if="pictures.length > 1"
                class="gallery__picks"
            >
                <button
                    v-for="(picture, i) in pictures"
                    :key="picture.src"
                    type="button"
                    :aria-label="`Picture ${i + 1}`"
                    :aria-pressed="i === shown"
                    @click="shown = i"
                >
                    <img
                        :src="picture.src"
                        alt=""
                        width="56"
                        height="56"
                    >
                </button>
            </span>
            <span
                v-if="note"
                class="gallery__note"
            >{{ note }}</span>
        </figcaption>
    </figure>
</template>

<style scoped>
.gallery {
    margin: 0;
}

.gallery__main {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 1;
    object-fit: cover;
    background: var(--charcoal);
}

.gallery__foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-block-start: var(--space-sm);
}

.gallery__picks {
    display: flex;
    gap: var(--space-sm);
}

.gallery__picks button {
    display: block;
    padding: 0;
    border-block-end: 2px solid transparent;
    cursor: pointer;
}

.gallery__picks button[aria-pressed='true'] {
    border-color: var(--bone);
}

.gallery__picks img {
    display: block;
    width: 56px;
    height: 56px;
    object-fit: cover;
}

.gallery__note {
    margin-inline-start: auto;
    color: var(--grey-400);
    font-size: var(--text-sm);
}
</style>
