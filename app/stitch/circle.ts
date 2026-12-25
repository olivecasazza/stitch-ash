import { Group, MathUtils, PerspectiveCamera, Scene, Vector2, WebGLRenderer } from 'three'
import { artwork } from './artwork'
import { relight } from './material'
import { NEUTRAL, type Settings } from './settings'

/** Aim the camera so the circle sits where the page settings put it, as if drawn on its own larger square. */
export function aimAtPage(camera: PerspectiveCamera, S: Settings, light: Vector2, w: number, h: number, phone: boolean) {
    const d = (phone ? S.mwide : S.wide) / 100 * Math.max(w, h), r = S.size / 2
    camera.aspect = 1
    camera.setViewOffset(d, d, d / 2 - (phone ? S.mcx : S.cx) / 100 * w, d / 2 - (phone ? S.mcy : S.cy) / 100 * h, w, h)
    camera.position.set(light.x * S.parallax * r, light.y * S.parallax * r, 1.03 * r / Math.tan(MathUtils.degToRad(camera.fov / 2)))
    camera.up.set(0, 1, 0)
    camera.lookAt(0, 0, 0)
}

/** Draw the stitched circle behind a page and keep it turning. Returns a function that takes it down. */
export function mountCircle(canvas: HTMLCanvasElement, preset: Partial<Settings>): () => void {
    const S: Settings = { ...NEUTRAL, ...preset }
    const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
    const scene = new Scene(), stage = new Group(), camera = new PerspectiveCamera(16, 1, 1, 5000)
    stage.add(artwork(S))
    scene.add(stage)
    let order = 0
    stage.traverse(o => o.renderOrder = ++order)

    const aim = new Vector2(S.lx, S.ly), light = aim.clone(), gone = new AbortController()
    const phone = matchMedia('(max-width: 720px)'), still = matchMedia('(prefers-reduced-motion: reduce)')
    const draw = () => {
        relight(S, light)
        aimAtPage(camera, S, light, canvas.clientWidth, canvas.clientHeight, phone.matches)
        renderer.render(scene, camera)
    }
    const fit = new ResizeObserver(() => {
        renderer.setPixelRatio(Math.min(devicePixelRatio, phone.matches ? 1.5 : 2))
        renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
        draw()
    })
    fit.observe(canvas)
    if (S.follow) {
        addEventListener('pointermove', (e: PointerEvent) => aim.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), { passive: true, signal: gone.signal })
    }
    let last = performance.now()
    renderer.setAnimationLoop((now) => {
        if (now - last < 30) return // it turns too slowly for more than 30 frames a second to show
        const dt = Math.min(now - last, 100) / 1000
        last = now
        if (still.matches) return
        light.lerp(aim, 1 - Math.exp(-dt * 2.5))
        stage.rotation.z -= dt * S.spin
        draw()
    })
    canvas.style.opacity = String(S.fade)
    return () => {
        gone.abort()
        fit.disconnect()
        renderer.setAnimationLoop(null)
        renderer.dispose()
        renderer.forceContextLoss()
    }
}
