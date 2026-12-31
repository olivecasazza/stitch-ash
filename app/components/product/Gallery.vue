<script setup lang="ts">
import type { ProductPicture } from '~/data/products'
import type { Model } from '~/stitch/products'

const props = defineProps<{
    pictures: ProductPicture[]
    /** Printed under the picture, e.g. to say it is a rendering. */
    note?: string
    /** Drawn live over the pictures, which stay for anyone without WebGL and for screen readers. */
    model?: Model
}>()

const shown = ref(0)
const current = computed(() => props.pictures[shown.value] ?? props.pictures[0])
watch(() => props.pictures, () => shown.value = 0)

const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const live = ref(false)
let scene: Awaited<ReturnType<typeof import('~/stitch/view').mountProduct>>
let gone = false

onMounted(async () => {
    const { model } = props
    if (!model) return
    try {
        const [{ mountProduct }, { default: preset }] = await Promise.all([
            import('~/stitch/view'),
            import(`~~/studio/presets/${model}.json`),
        ])
        // building the piece takes a moment; let the section finish opening first
        await new Promise(done => setTimeout(done, 350))
        if (gone || !canvas.value) return
        scene = await mountProduct(canvas.value, model, preset, () => gone)
        if (!scene) return
        scene.look(current.value?.view)
        live.value = true
    }
    catch (error) {
        console.warn('[product] showing the still picture', error)
    }
})
watch(current, picture => scene?.look(picture?.view))
onBeforeUnmount(() => {
    gone = true
    scene?.stop()
})
</script>

<template>
    <figure
        v-if="current"
        class="gallery"
    >
        <div
            class="gallery__stage"
            :class="{ 'gallery__stage--live': live }"
        >
            <img
                :src="current.src"
                :alt="current.alt"
                width="1400"
                height="1400"
                fetchpriority="high"
            >
            <canvas
                v-if="model"
                ref="canvas"
                aria-hidden="true"
            />
        </div>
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
                        :src="picture.thumb ?? picture.src"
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

.gallery__stage {
    position: relative;
    aspect-ratio: 1;
    /* a finger drawn across it carries the light; up and down still scrolls */
    touch-action: pan-y;
}

.gallery__stage > * {
    display: block;
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
}

.gallery__stage canvas,
.gallery__stage--live img {
    opacity: 0;
}

.gallery__stage--live canvas {
    opacity: 1;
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
    border-color: var(--grey-200);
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
    font-size: var(--text-xs);
}
</style>
