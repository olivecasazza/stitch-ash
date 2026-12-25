<script setup lang="ts">
/** The stitched circle, turning behind the page. Decoration: no WebGL or no JavaScript just means plain black. */
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
let stop: (() => void) | undefined
let gone = false

onMounted(async () => {
    try {
        const [{ mountCircle }, { default: preset }] = await Promise.all([
            import('~/stitch/circle'),
            import('~~/studio/presets/homepage.json'),
        ])
        if (!gone && canvas.value) stop = mountCircle(canvas.value, preset)
    }
    catch (error) {
        console.warn('[circle] not drawn', error)
    }
})
onBeforeUnmount(() => {
    gone = true
    stop?.()
})
</script>

<template>
    <canvas
        ref="canvas"
        class="stitch-circle"
        aria-hidden="true"
    />
</template>

<style scoped>
.stitch-circle {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    pointer-events: none;
    transition: opacity var(--transition-slow), filter var(--transition-slow);
}

/* An open piece stands in front of it. */
.stitch-circle--behind {
    filter: opacity(0.4);
}
</style>
