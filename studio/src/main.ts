import '@fontsource/jetbrains-mono/latin-400.css'
import '@fontsource/jetbrains-mono/latin-500.css'
import './studio.css'
import GUI from 'lil-gui'
import * as THREE from 'three'
import { artwork } from '../../app/stitch/artwork'
import { aimAtPage } from '../../app/stitch/circle'
import { table } from './cloth'
import { relight } from '../../app/stitch/material'
import { products } from './products'
import { controls, NEUTRAL, RING_ONLY, type NumberKey, type Settings } from '../../app/stitch/settings'

const presets = Object.fromEntries(Object.entries(import.meta.glob<Partial<Settings>>('../presets/*.json', { eager: true, import: 'default' }))
    .map(([path, preset]) => [path.match(/(\w+)\.json$/)![1]!, preset]))

const id = location.hash.slice(1) in products ? location.hash.slice(1) : Object.keys(products)[0]!
const product = products[id]!, preset = presets[id]!, KEY = `studio:${id}`
/** Unsaved changes to a product. They are dropped once its preset has moved on. */
function edits(product: string): Partial<Settings> {
    try {
        const kept = JSON.parse(localStorage.getItem(`studio:${product}`) ?? '{}')
        return kept.from === JSON.stringify(presets[product]) ? kept.now : {}
    }
    catch { return {} }
}
const S: Settings = { ...NEUTRAL, ...preset, ...edits(id) }
/** What a save writes: only the settings this product declares. */
const current = () => Object.fromEntries(Object.keys(preset).map(k => [k, S[k as keyof Settings]])) as Partial<Settings>
addEventListener('hashchange', () => location.reload())

// ---- stage
const canvas = document.querySelector('canvas')!, overlay = document.querySelector<HTMLElement>('.sheet')!
document.title = `${product.title} — studio`
overlay.hidden = !product.page
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: false })
const scene = new THREE.Scene(), stage = new THREE.Group(), ground = table(), camera = new THREE.PerspectiveCamera(16, 1, 1, 5000)
scene.add(ground, stage)
const phone = matchMedia('(max-width: 720px)'), still = matchMedia('(prefers-reduced-motion: reduce)').matches
const aim = new THREE.Vector2(S.lx, S.ly), light = aim.clone()
let stale = true, loose = false // the product, or just its artwork, is out of date

const number = () => {
    let order = 0
    stage.traverse(o => o.renderOrder = ++order)
}
/** Sew the artwork again on the product that is already there. */
function resew() {
    const old = stage.getObjectByName('artwork')!, parent = old.parent!, at = parent.children.indexOf(old)
    old.traverse(o => {
        if (!(o instanceof THREE.Mesh)) return
        o.geometry.dispose()
        ;(o.material as THREE.Material).dispose()
    })
    old.removeFromParent()
    parent.add(artwork(S, old.userData.field))
    parent.children.splice(at, 0, parent.children.pop()!)
    number()
    loose = false
}

function rebuild() {
    stage.traverse(o => {
        if (!(o instanceof THREE.Mesh)) return
        const m = o.material as THREE.ShaderMaterial
        o.geometry.dispose()
        for (const u of ['uField', 'uMask']) (m.uniforms[u]?.value as THREE.Texture | undefined)?.dispose()
        m.dispose()
    })
    stage.clear()
    stage.add(...product.build(S))
    number()
    ground.renderOrder = 0
    stale = loose = false
}

function place(w: number, h: number) {
    if (product.page) {
        aimAtPage(camera, S, light, w, h, phone.matches)
    }
    else {
        // the framed square always fits, whatever shape the window is
        camera.aspect = w / h
        const reach = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), far = S.frame / 2 / reach / Math.min(1, w / h), yaw = THREE.MathUtils.degToRad(S.yaw), tilt = THREE.MathUtils.degToRad(S.pitch3d), roll = THREE.MathUtils.degToRad(S.roll)
        camera.position.set(S.panx + far * Math.sin(yaw) * Math.cos(tilt), S.pany - far * Math.sin(tilt), far * Math.cos(yaw) * Math.cos(tilt))
        camera.up.set(Math.sin(roll), Math.cos(roll), 0)
        camera.lookAt(S.panx, S.pany, 0)
    }
    camera.updateProjectionMatrix()
}

/** The part of the window the panel leaves free; the page study runs underneath it, as on the site. */
const free = () => innerWidth - (product.page || phone.matches || gui._hidden || gui._closed ? 0 : gui.domElement.offsetWidth + 15)

function draw(w = free(), h = innerHeight) {
    if (stale) rebuild()
    else if (loose) resew()
    ground.visible = !product.page && !shot.transparent
    relight(S, light)
    place(w, h)
    renderer.render(scene, camera)
    outline(w, h)
}

let queued = false
const redraw = () => {
    if (queued) return
    queued = true
    requestAnimationFrame(() => {
        queued = false
        draw()
    })
}
function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(free(), innerHeight)
    draw()
}
function page() {
    canvas.style.opacity = product.page ? String(S.fade) : ''
    overlay.classList.toggle('bare', !S.text)
}

/** The frame around the design, laid over the canvas. */
const box = document.querySelector<HTMLElement>('.box')!
box.hidden = !!product.page
function outline(w: number, h: number) {
    if (box.hidden) return
    const px = Math.min(w, h) / S.frame, g = stage.getObjectByName('artwork')!, grown = S.size / g.userData.size
    const bounds = g.userData.box as THREE.Box2, cm = bounds.getSize(new THREE.Vector2()).multiplyScalar(grown)
    const mid = bounds.getCenter(new THREE.Vector2()).multiplyScalar(grown).rotateAround(new THREE.Vector2(), g.rotation.z)
    const at = new THREE.Vector3(S.artx + mid.x, S.arty + mid.y, 0).project(camera)
    Object.assign(box.style, {
        width: `${cm.x * px}px`, height: `${cm.y * px}px`, left: `${(at.x + 1) / 2 * w}px`, top: `${(1 - at.y) / 2 * h}px`,
        rotate: `${-S.roll - S.arta}deg`,
    })
    box.classList.toggle('centred', S.artx === 0)
    box.querySelector('output')!.textContent = `${cm.x.toFixed(1)} × ${cm.y.toFixed(1)} cm`
}

// ---- pictures
const shot = { pixels: 2048, transparent: false }
/** Render the framed square off to the side and hand back a PNG. */
function picture(): Promise<Blob> {
    const px = Math.min(shot.pixels, renderer.capabilities.maxTextureSize)
    renderer.setPixelRatio(1)
    renderer.setSize(px, px, false)
    if (product.page) { // just the artwork, whole
        const { wide, cx, cy, mwide, mcx, mcy } = S
        Object.assign(S, { wide: 100, cx: 50, cy: 50, mwide: 100, mcx: 50, mcy: 50 })
        draw(px, px)
        Object.assign(S, { wide, cx, cy, mwide, mcx, mcy })
    }
    else draw(px, px)
    return new Promise((done, fail) => {
        canvas.toBlob(b => b ? done(b) : fail(new Error('The browser could not make the picture')), 'image/png')
        resize()
    })
}
function download(blob: Blob, name: string) {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name })
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}

// ---- panel
const gui = new GUI({ title: 'Studio  (H hides)', width: 310 })
const keep = () => localStorage.setItem(KEY, JSON.stringify({ from: JSON.stringify(preset), now: current() }))
gui.add({ id }, 'id', Object.fromEntries(Object.entries(products).map(([k, p]) => [p.title, k]))).name('Product').onChange((k: string) => location.hash = k)
const folders = new Map<string, GUI>(), dials = new Map<NumberKey, ReturnType<GUI['add']>>()
const folder = (name: string) => folders.get(name) ?? folders.set(name, gui.addFolder(name)).get(name)!
if ('art' in preset) folder('Artwork').add(S, 'art', { 'Nested circle': 'circle', 'One line': 'name', 'Two lines': 'stack' }).name('Design').onChange(() => change(true))
const fit = () => dials.forEach((dial, key) => dial.show(S.art === 'circle' || !RING_ONLY.includes(key)))
function change(rebuilds?: boolean | 'artwork') {
    if (rebuilds === 'artwork') loose = true
    else stale ||= !!rebuilds
    fit()
    page()
    keep()
    redraw()
}
for (const [key, group, label, min, max, step, rebuilds] of controls) {
    if (key in preset) dials.set(key as NumberKey, folder(group).add(S, key as NumberKey, min, max, step).name(label).onChange(() => change(rebuilds && group !== 'Cloth' ? 'artwork' : !!rebuilds)))
}
if ('follow' in preset) folder('Light').add(S, 'follow').name('Follows pointer').onChange(() => change())
if ('text' in preset) folder('Page').add(S, 'text').name('Show shop text').onChange(() => change())
for (const [name, f] of folders) if (!['Lettering', 'Artwork'].includes(name) || phone.matches) f.close()

const picturing = gui.addFolder('Picture')
picturing.add(shot, 'pixels', { '2048 square': 2048, '4096 square': 4096 }).name('Size')
if (!product.page) picturing.add(shot, 'transparent').name('No background').onChange(() => redraw())
picturing.add({ async go() { download(await picture(), `stitch-ash-${id}-${shot.pixels}.png`) } }, 'go').name('Download PNG')

const text = () => JSON.stringify(current(), null, 2) + '\n'
if (import.meta.env.DEV) {
    const save = gui.add({
        async go() {
            const res = await fetch(`/presets/${id}`, { method: 'PUT', body: text() })
            if (res.ok) localStorage.removeItem(KEY)
            else save.name(`Not saved: ${res.status}`)
        },
    }, 'go').name(`Save to presets/${id}.json`)
}
const copy = gui.add({ go() { navigator.clipboard.writeText(text()).then(() => copy.name('Copied'), () => prompt('Copy these settings', text())) } }, 'go').name('Copy settings')
const placing = ['size', 'artx', 'arty', 'arta'] as const
if (!product.page) {
    const all = gui.add({
        go() {
            keep()
            const placed = Object.fromEntries(Object.entries(products).filter(([, p]) => !p.page).map(([k]) => {
                const s = { ...NEUTRAL, ...presets[k], ...edits(k) }
                return [k, Object.fromEntries(placing.map(key => [key, s[key]]))]
            }))
            const json = JSON.stringify(placed)
            navigator.clipboard.writeText(json).then(() => all.name('Copied'), () => prompt('Copy these', json))
        },
    }, 'go').name('Copy size and place, all products')
}
gui.add({
    go() {
        Object.assign(S, NEUTRAL, preset)
        gui.controllersRecursive().forEach(c => c.updateDisplay())
        change(true)
        localStorage.removeItem(KEY)
    },
}, 'go').name('Back to saved')
if (phone.matches) gui.close()
gui.onOpenClose(g => g === gui && resize())
addEventListener('keydown', e => {
    if (e.key === 'h' && !(e.target as Element).closest('input')) {
        gui.show(gui._hidden)
        box.hidden = gui._hidden || !!product.page
        resize()
    }
})

// ---- the design: drag moves it, a corner or the wheel resizes it, arrows nudge it
const limits = Object.fromEntries(controls.map(([key, , , min, max]) => [key, [min, max]])) as Record<NumberKey, [number, number]>
function arrange(to: Partial<Record<(typeof placing)[number], number>>, done = true) {
    for (const [key, value] of Object.entries(to) as [NumberKey, number][]) {
        S[key] = Math.round(THREE.MathUtils.clamp(value, ...limits[key]) * 10) / 10
        dials.get(key)?.updateDisplay()
    }
    const g = stage.getObjectByName('artwork')!
    g.position.set(S.artx, S.arty, 0)
    g.scale.setScalar(g.userData.scale * S.size / g.userData.size) // stretched while moving, sewn afresh when let go
    if (done) change('artwork')
    else redraw()
}
/** Screen pixels to centimetres on the product, allowing for a rolled camera. */
function toCm(dx: number, dy: number): [number, number] {
    const k = S.frame / Math.min(free(), innerHeight), a = THREE.MathUtils.degToRad(S.roll)
    return [(dx * Math.cos(a) - dy * Math.sin(a)) * k, (-dx * Math.sin(a) - dy * Math.cos(a)) * k]
}
const fingers = new Map<number, [number, number]>()
let grab: { x: number, y: number, artx: number, arty: number, size: number, reach: number, resize: boolean } | undefined
const spread = (x: number, y: number) => {
    const other = [...fingers.values()].find(([a, b]) => a !== x || b !== y)
    if (other && fingers.size > 1) return Math.hypot(x - other[0], y - other[1])
    const r = box.getBoundingClientRect()
    return Math.hypot(x - r.x - r.width / 2, y - r.y - r.height / 2)
}
const take = (e: PointerEvent, resize: boolean) => {
    grab = { x: e.clientX, y: e.clientY, artx: S.artx, arty: S.arty, size: S.size, reach: spread(e.clientX, e.clientY), resize }
}
box.addEventListener('pointerdown', e => {
    box.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, [e.clientX, e.clientY])
    take(e, fingers.size > 1 || (e.target as Element).matches('i'))
})
box.addEventListener('pointermove', e => {
    if (!grab || !fingers.has(e.pointerId)) return
    fingers.set(e.pointerId, [e.clientX, e.clientY])
    if (grab.resize) return arrange({ size: grab.size * spread(e.clientX, e.clientY) / Math.max(1, grab.reach) }, false)
    const [x, y] = toCm(e.clientX - grab.x, e.clientY - grab.y), near = S.frame / Math.min(free(), innerHeight) * 7
    const artx = grab.artx + x
    arrange({ artx: Math.abs(artx) < near ? 0 : artx, arty: grab.arty + y }, false)
})
for (const end of ['pointerup', 'pointercancel'] as const) {
    box.addEventListener(end, e => {
        if (!fingers.delete(e.pointerId)) return
        grab = undefined
        if (!fingers.size) arrange({})
    })
}
let settle = 0
box.addEventListener('wheel', e => {
    e.preventDefault()
    arrange({ size: S.size * Math.exp(-e.deltaY * 0.0008) }, false)
    clearTimeout(settle)
    settle = window.setTimeout(() => arrange({}), 250)
}, { passive: false })
box.addEventListener('keydown', e => {
    const step = e.shiftKey ? 1 : 0.1, [x, y] = ({ ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] } as Record<string, [number, number]>)[e.key] ?? []
    if (x === undefined || y === undefined) return
    e.preventDefault()
    arrange({ artx: S.artx + x, arty: S.arty + y })
})

// ---- the camera, on the product around it: drag turns, shift-drag pans, wheel zooms
const turn = (key: NumberKey, to: number) => dials.get(key)?.setValue(to)
if (!product.page) {
    canvas.addEventListener('pointerdown', e => canvas.setPointerCapture(e.pointerId))
    canvas.addEventListener('pointermove', e => {
        if (!canvas.hasPointerCapture(e.pointerId)) return
        if (e.shiftKey) {
            const k = S.frame / Math.min(free(), innerHeight)
            turn('panx', S.panx - e.movementX * k)
            turn('pany', S.pany + e.movementY * k)
        }
        else {
            turn('yaw', S.yaw - e.movementX * 0.2)
            turn('pitch3d', S.pitch3d - e.movementY * 0.2)
        }
    })
    canvas.addEventListener('wheel', e => {
        e.preventDefault()
        turn('frame', S.frame * Math.exp(e.deltaY * 0.0012))
    }, { passive: false })
}
addEventListener('pointermove', e => {
    if (S.follow && !(e.target as Element).closest('.lil-gui')) aim.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2)
}, { passive: true })

// ---- run
fit()
page()
addEventListener('resize', resize)
resize()
let last = performance.now()
renderer.setAnimationLoop(now => {
    const dt = Math.min(now - last, 100) / 1000
    last = now
    if (!S.follow) aim.set(S.lx, S.ly)
    const moving = light.distanceToSquared(aim) > 1e-7, turning = product.page && S.spin && !still
    if (!moving && !turning) return // a still picture costs nothing
    light.lerp(aim, still ? 1 : 1 - Math.exp(-dt * 2.5))
    if (turning) stage.rotation.z -= dt * S.spin
    draw()
})
