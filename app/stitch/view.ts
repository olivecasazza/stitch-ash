import { Group, MathUtils, PerspectiveCamera, Scene, Vector2, WebGLRenderer } from 'three'
import { table } from './cloth'
import { relight } from './material'
import { products, type Model } from './products'
import { NEUTRAL, type Settings } from './settings'

/** The part of a product to look at, in cm. */
export type View = Pick<Settings, 'frame' | 'panx' | 'pany'>

/** Aim the camera at a product so its framed square always fits, whatever shape the picture is. */
export function aimAtProduct(camera: PerspectiveCamera, S: Settings, w: number, h: number) {
    const { degToRad } = MathUtils, yaw = degToRad(S.yaw), tilt = degToRad(S.pitch3d), roll = degToRad(S.roll)
    const far = S.frame / 2 / Math.tan(degToRad(camera.fov / 2)) / Math.min(1, w / h)
    camera.aspect = w / h
    camera.position.set(S.panx + far * Math.sin(yaw) * Math.cos(tilt), S.pany - far * Math.sin(tilt), far * Math.cos(yaw) * Math.cos(tilt))
    camera.up.set(Math.sin(roll), Math.cos(roll), 0)
    camera.lookAt(S.panx, S.pany, 0)
    camera.updateProjectionMatrix()
}

/**
 * Draw a product live, lit by a lamp the pointer carries. Until the pointer moves the light rests where Studio left it.
 * `look` moves the camera to another part of the product; `stop` takes it all down.
 */
export async function mountProduct(canvas: HTMLCanvasElement, model: Model, preset: Partial<Settings>, stopped = () => false) {
    const whole: Settings = { ...NEUTRAL, ...preset }, S = { ...whole }, to: View = { frame: S.frame, panx: S.panx, pany: S.pany }
    const stage = new Group(), ground = table()
    stage.add(ground)
    for (const piece of products[model].build(S)) {
        stage.add(piece)
        await new Promise(done => setTimeout(done)) // cutting cloth is slow on a phone: let the page answer between pieces
        if (stopped()) return
    }
    const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
    const scene = new Scene(), camera = new PerspectiveCamera(16, 1, 1, 5000)
    ground.material.uniforms.uFade!.value = 1
    scene.add(stage)
    let order = 0
    stage.traverse(o => o.renderOrder = ++order)

    const aim = new Vector2(S.lx, S.ly), light = aim.clone(), roll = MathUtils.degToRad(S.roll), gone = new AbortController()
    let near = 0, held = 0
    const draw = () => {
        relight(S, light, near)
        aimAtProduct(camera, S, canvas.width, canvas.height)
        renderer.render(scene, camera)
    }
    const fit = new ResizeObserver(() => {
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
        renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
        draw()
    })
    fit.observe(canvas)

    const still = matchMedia('(prefers-reduced-motion: reduce)')
    addEventListener('pointermove', (e: PointerEvent) => {
        if (still.matches) return
        const r = canvas.getBoundingClientRect()
        // held a little off the picture's edge at most, so the piece never goes fully dark
        aim.set((e.clientX - r.x) / r.width * 2 - 1, 1 - (e.clientY - r.y) / r.height * 2).clampLength(0, 1.5).rotateAround(new Vector2(), -roll)
        held = 1
    }, { passive: true, signal: gone.signal })

    let last = performance.now()
    renderer.setAnimationLoop((now) => {
        const dt = Math.min(now - last, 100) / 1000, zoom = Math.abs(S.frame - to.frame) + Math.abs(S.panx - to.panx) + Math.abs(S.pany - to.pany)
        last = now
        if (light.distanceToSquared(aim) < 1e-6 && held - near < 1e-3 && zoom < 1e-3) return // a still picture costs nothing
        const ease = 1 - Math.exp(-dt * 6), move = still.matches ? 1 : 1 - Math.exp(-dt * 9)
        light.lerp(aim, ease)
        near += (held - near) * ease
        for (const k of ['frame', 'panx', 'pany'] as const) S[k] += (to[k] - S[k]) * move
        draw()
    })
    return {
        look(view: Partial<View> = {}) {
            const { frame, panx, pany } = { ...whole, ...view }
            Object.assign(to, { frame, panx, pany })
        },
        stop() {
            gone.abort()
            fit.disconnect()
            renderer.setAnimationLoop(null)
            renderer.dispose()
            renderer.forceContextLoss()
        },
    }
}
