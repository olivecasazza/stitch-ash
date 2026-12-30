import '@fontsource/jetbrains-mono/latin-400.css'
import '@fontsource/jetbrains-mono/latin-500.css'
import './studio.css'
import GUI from 'lil-gui'
import * as THREE from 'three'
import { artwork } from '../../app/stitch/artwork'
import { fetchFont } from '../../app/stitch/letters'
import { aimAtPage } from '../../app/stitch/circle'
import { look } from '../../app/stitch/look'
import { table } from '../../app/stitch/cloth'
import { relight, swung } from '../../app/stitch/material'
import { aimAtProduct } from '../../app/stitch/view'
import { products } from './products'
import { controls, LINES_ONLY, NEUTRAL, NOT_LINES, RING_ONLY, type NumberKey, type Settings } from '../../app/stitch/settings'
import { measure, type Finding } from '../../app/stitch/sewable'

const presets = Object.fromEntries(Object.entries(import.meta.glob<Partial<Settings>>('../presets/*.json', { eager: true, import: 'default' }))
    .map(([path, preset]) => [path.match(/(\w+)\.json$/)![1]!, preset]))

const id = location.hash.slice(1) in products ? location.hash.slice(1) : Object.keys(products)[0]!
const product = products[id]!, preset = presets[id]!, KEY = `studio:${id}`
/** Unsaved changes to a product: only what was changed by hand, so they outlive a preset that moves on underneath. */
function edits(product: string): Partial<Settings> {
    try {
        const kept = JSON.parse(localStorage.getItem(`studio:${product}`) ?? '{}')
        const from = JSON.parse(kept.from ?? '{}')
        return Object.fromEntries(Object.entries(kept.now ?? {}).filter(([key, value]) => value !== from[key]))
    }
    catch { return {} }
}
const S: Settings = { ...NEUTRAL, ...preset, ...edits(id) }
/** What a save writes: only the settings this product declares. */
const current = () => Object.fromEntries(Object.keys(preset).map(k => [k, S[k as keyof Settings]])) as Partial<Settings>
addEventListener('hashchange', () => location.reload())
if ('font' in preset) await fetchFont('trees') // here every design is a click away

// ---- stage
const canvas = document.querySelector('canvas')!, overlay = document.querySelector<HTMLElement>('.sheet')!
document.title = `${product.title} — studio`
overlay.hidden = !product.page
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: false })
const scene = new THREE.Scene(), stage = new THREE.Group(), ground = table(), camera = new THREE.PerspectiveCamera(16, 1, 1, 5000)
scene.add(ground, stage)
const phone = matchMedia('(max-width: 720px)'), still = matchMedia('(prefers-reduced-motion: reduce)').matches
const aim = new THREE.Vector2(S.lx, S.ly), light = aim.clone(), at = new THREE.Vector2()
let carried = false // the pointer has the lamp; over the panel it goes back to where it rests
let stale = true, loose = false // the product, or just its artwork, is out of date

const number = () => {
    let order = 0
    stage.traverse(o => o.renderOrder = ++order)
}
let unpicked: THREE.Object3D | undefined // the last artwork, until its replacement has been drawn
/** Sew the artwork again on the product that is already there. */
function resew() {
    const old = stage.getObjectByName('artwork')!, parent = old.parent!, at = parent.children.indexOf(old)
    unpicked = old
    old.removeFromParent()
    parent.add(artwork(S, old.userData.field, product.making))
    parent.children.splice(at, 0, parent.children.pop()!)
    number()
    loose = false
    recheck()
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
    recheck()
}

function place(w: number, h: number) {
    if (!product.page) return aimAtProduct(camera, S, w, h)
    aimAtPage(camera, S, light, w, h, phone.matches)
    camera.updateProjectionMatrix()
}

/** The part of the window the panel leaves free; the page study runs underneath it, as on the site. */
const free = () => innerWidth - (product.page || phone.matches || gui._hidden || gui._closed ? 0 : gui.domElement.offsetWidth + 15)

function draw(w = free(), h = innerHeight) {
    if (stale) rebuild()
    else if (loose) resew()
    ground.visible = !product.page
    ground.material.uniforms.uFade!.value = Number(shot.faded)
    relight(S, light, product.page ? undefined : shooting ? SITE : Math.min(w, h) * renderer.getPixelRatio())
    place(w, h)
    renderer.render(scene, camera)
    // thrown away any sooner, the shaders would go with it and be compiled afresh at every step of a slider
    unpicked?.traverse(o => {
        if (!(o instanceof THREE.Mesh)) return
        o.geometry.dispose()
        ;(o.material as THREE.Material).dispose()
    })
    unpicked = undefined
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

// ---- can it be sewn? the answer in the panel, the trouble spots over the design
const verdict = document.querySelector<HTMLElement>('.verdict')!, spots = box.querySelector('canvas')!, INK = [0, 0xff4040ff, 0xffff9040, 0xff40d0ff] // as ABGR
let checking = 0
const rules = Object.assign(document.createElement('ul'), { className: 'verdict' })
const list = (ul: Element, findings: Finding[]) => ul.replaceChildren(...findings.map(({ verdict, say }) => Object.assign(document.createElement('li'), { className: verdict, textContent: say })))
/** Another writing of the same design. Nothing but `seed` changes, and only one that keeps every rule is shown. */
function rewrite() {
    const fine = (f: Finding) => f.verdict !== 'fix', { making } = product, now = S.seed, late = performance.now() + 3000
    let kept = 0
    for (let i = 0; i < 998 && !kept && performance.now() < late; i++) {
        const seed = 1 + (now + i) % 999, T = { ...S, seed }, art = artwork(T, undefined, making)
        if (!look(art, T, !product.page).every(fine)) continue
        const sewn = making ? measure(art, making).findings : []
        // letters too small at this size are too small in any writing, so that is not held against it
        if (sewn.every(fine) || !fine(sewn[0]!)) kept = seed
    }
    if (!kept) return again.name('None found: see what is marked FIX')
    S.seed = kept
    dials.get('seed')?.updateDisplay()
    change('artwork')
}
/** Both checks take far longer than a frame, so they wait for the sliders to rest, and only run while their folder is open. */
function recheck() {
    clearTimeout(checking)
    const { making } = product
    again.name('Write it again')
    looking.title('Is it still our ring?')
    sewing.title('Can it be sewn?')
    spots.hidden = true
    if (looking._closed && sewing._closed) return
    checking = window.setTimeout(() => {
        if (!looking._closed) {
            const shape = look(stage.getObjectByName('artwork') as THREE.Group, S, !product.page), broken = shape.filter(f => f.verdict === 'fix').length
            looking.title(shape.length ? `Is it still our ring? ${broken ? `${broken} broken` : 'Yes'}` : 'Writing')
            list(rules, shape)
        }
        if (!making || sewing._closed) return
        const { sizes, findings, marks } = measure(stage.getObjectByName('artwork') as THREE.Group, making)
        const count = (kind: string) => findings.filter(f => f.verdict === kind).length, wrong = count('fix'), open = count('ask')
        sewing.title(`Can it be sewn? ${wrong ? `${wrong} to fix` : open ? `Yes, ${open} to ask` : 'Yes'}`)
        list(verdict.querySelector('ul')!, findings)
        verdict.querySelector('tbody')!.replaceChildren(...sizes.map(({ name, width, height, letter, stitches }) => {
            const row = document.createElement('tr')
            for (const cell of [name, `${width.toFixed(0)} × ${height.toFixed(0)}`, letter.toFixed(1), stitches.toLocaleString('en')]) row.insertCell().textContent = cell
            return row
        }))
        const picture = new ImageData(marks.w, marks.h), dots = new Uint32Array(picture.data.buffer)
        for (let i = 0; i < dots.length; i++) dots[i] = INK[marks.data[i]!]!
        Object.assign(spots, { width: marks.w, height: marks.h }).getContext('2d')!.putImageData(picture, 0, 0)
        const past = (n: number) => `${-100 * marks.pad / (n - 2 * marks.pad)}%`
        Object.assign(spots.style, { left: past(marks.w), top: past(marks.h), width: `${100 * marks.w / (marks.w - 2 * marks.pad)}%`, height: `${100 * marks.h / (marks.h - 2 * marks.pad)}%` })
        spots.hidden = false
    }, 800) // a whole hoodie takes a second to measure
}

// ---- pictures
const shot = { pixels: 2048, faded: true }, SITE = 1280 // about how many pixels wide the shop draws a product
let shooting = false
/** Render the framed square off to the side and hand back a PNG. */
function picture(): Promise<Blob> {
    const px = Math.min(shot.pixels, renderer.capabilities.maxTextureSize)
    renderer.setPixelRatio(1)
    renderer.setSize(px, px, false)
    light.set(S.lx, S.ly)
    shooting = true
    if (product.page) { // just the artwork, whole
        const { wide, cx, cy, mwide, mcx, mcy } = S
        Object.assign(S, { wide: 100, cx: 50, cy: 50, mwide: 100, mcx: 50, mcy: 50 })
        draw(px, px)
        Object.assign(S, { wide, cx, cy, mwide, mcx, mcy })
    }
    else draw(px, px)
    shooting = false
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
const others = Object.keys(products).filter(k => k !== id && !products[k]!.page)
const keep = () => localStorage.setItem(KEY, JSON.stringify({ from: JSON.stringify(preset), now: current() }))
gui.add({ id }, 'id', Object.fromEntries(Object.entries(products).map(([k, p]) => [p.title, k]))).name('Product').onChange((k: string) => location.hash = k)
const looking = gui.addFolder('Is it still our ring?').close(), again = looking.add({ go: rewrite }, 'go').name('Write it again')
const sewing = gui.addFolder('Can it be sewn?').close()
const folders = new Map<string, GUI>(), dials = new Map<NumberKey, ReturnType<GUI['add']>>()
const folder = (name: string) => folders.get(name) ?? folders.set(name, gui.addFolder(name)).get(name)!
if (!product.page) {
    const looks: Record<string, Partial<Settings>> = {
        'Desk lamp': { exposure: 2.4, key: 2.6, amb: 0.06, lx: -0.7, ly: 1, lz: 0.8, soft: 0.15, near: 0.7, swing: 0.6, lag: 0.3 },
        'Soft window': { exposure: 2.4, key: 2.4, amb: 0.15, lx: -1, ly: 0.8, lz: 1.4, soft: 0.45, near: 0.25, swing: 0.35, lag: 0.6 },
        'Bare bulb': { exposure: 2.2, key: 2.4, amb: 0.02, lx: -0.5, ly: 0.8, lz: 0.75, soft: 0, near: 1, swing: 0.85, lag: 0.2 },
        'Low and dark': { exposure: 2.2, key: 2.6, amb: 0.02, lx: -1.1, ly: 1, lz: 0.5, soft: 0.1, near: 0.5, swing: 0.45, lag: 0.5 },
    }
    folder('Light').add({ look: '' }, 'look', { 'Choose…': '', ...Object.fromEntries(Object.keys(looks).map(k => [k, k])) }).name('Start from').onChange((k: string) => {
        Object.assign(S, looks[k])
        dials.forEach(dial => dial.updateDisplay())
        change()
    })
}
const drawings = product.making?.drawings ?? {}
if ('art' in preset) folder('Artwork').add(S, 'art', { 'Nested circle': 'circle', 'One line': 'name', 'Two lines': 'stack', ...drawings.trees && { 'Trees, as drawn': 'trees', 'Trees, to be sewn': 'trees, sewn', 'Trees, larger': 'trees, large' } }).name('Design').onChange(() => change(true))
/** What suits trees: upright and close, so neighbours share their wood. The pen goes back to what is saved. */
const GROVE = { gap: -0.5, space: 0.1, weight: 1.05, slant: 0, tall: 1, loose: 0.3, flourish: 1 } satisfies Partial<Settings>
if ('font' in preset) folder('Lettering').add(S, 'font', { 'Pen': 'pen', 'Trees': 'trees' }).name('Letters').onChange((font: Settings['font']) => {
    for (const key of Object.keys(GROVE) as (keyof typeof GROVE)[]) S[key] = font === preset.font || font === 'pen' ? preset[key] ?? NEUTRAL[key] : GROVE[key]
    dials.forEach(dial => dial.updateDisplay())
    change('artwork')
})
const fit = () => {
    const hidden = S.art === 'circle' ? LINES_ONLY : S.art in drawings ? [...LINES_ONLY, ...RING_ONLY] : NOT_LINES
    dials.forEach((dial, key) => dial.show(!hidden.includes(key)))
    folders.get('Lettering')?.show(!(S.art in drawings)) // a drawing has no letters to space or slant
    rules.hidden = S.art !== 'circle' || S.font !== 'pen'
}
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
if (!product.page) {
    const all = folder('Light').add({
        go() {
            const lit = Object.fromEntries(controls.filter(([, group]) => group === 'Light').map(([key]) => [key, S[key as NumberKey]]))
            for (const k of others) localStorage.setItem(`studio:${k}`, JSON.stringify({ from: JSON.stringify(presets[k]), now: { ...presets[k], ...edits(k), ...lit } }))
            keep()
            all.name('Done')
        },
    }, 'go').name('Use this light on every product')
}
for (const [name, f] of folders) if (name !== (product.page ? 'Artwork' : 'Light') || phone.matches) f.close()
folder('Artwork').domElement.after(looking.domElement, sewing.domElement)
looking.$children.append(rules)
sewing.$children.append(verdict)
sewing.show(!!product.making)
/** The frame is only in the way while the light is being judged. */
function framed() {
    box.hidden = !!product.page || gui._hidden || folder('Artwork')._closed && sewing._closed
    box.classList.toggle('checked', !sewing._closed)
}
for (const f of [folder('Artwork'), looking, sewing]) {
    f.onOpenClose(() => {
        framed()
        redraw()
        if (f !== folder('Artwork')) recheck()
    })
}
framed()

const picturing = gui.addFolder('Picture')
picturing.add(shot, 'pixels', { '2048 square': 2048, '4096 square': 4096 }).name('Size')
if (!product.page) picturing.add(shot, 'faded').name('As on the site').onChange(() => redraw())
picturing.add({ async go() { download(await picture(), `stitch-ash-${id}-${shot.pixels}.png`) } }, 'go').name('Download PNG')

const text = () => JSON.stringify(current(), null, 2) + '\n'
/** Opened from another computer the browser keeps the clipboard shut, so hand the text over to be copied by hand. */
const clip = (settings: string, button: { name(text: string): unknown }) => navigator.clipboard
    ? navigator.clipboard.writeText(settings).then(() => button.name('Copied'), () => prompt('Copy these settings', settings))
    : prompt('Copy these settings', settings)
if (import.meta.env.DEV) {
    const save = gui.add({
        async go() {
            const res = await fetch(`/presets/${id}`, { method: 'PUT', body: text() })
            if (res.ok) localStorage.removeItem(KEY)
            save.name(res.ok ? 'Saved' : `Not saved: ${res.status}`)
        },
    }, 'go').name(`Save to presets/${id}.json`)
}
const copy = gui.add({ go() { clip(text(), copy) } }, 'go').name('Copy settings')
if (!product.page) {
    const all = gui.add({
        go() {
            keep()
            clip(JSON.stringify(Object.fromEntries([id, ...others].map(k => [k, { ...presets[k], ...edits(k) }]))), all)
        },
    }, 'go').name('Copy settings, all products')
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
        framed()
        resize()
    }
})

// ---- the design: drag moves it, a corner or the wheel resizes it, arrows nudge it
const limits = Object.fromEntries(controls.map(([key, , , min, max]) => [key, [min, max]])) as Record<NumberKey, [number, number]>
function arrange(to: Partial<Record<'size' | 'high' | 'artx' | 'arty', number>>, done = true) {
    const { size, high } = stage.getObjectByName('artwork')!.userData
    if (to.size && (S.art === 'name' || S.art === 'stack')) to.high = high * to.size / size // a corner keeps the shape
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
    const over = !(e.target as Element).closest('.lil-gui')
    if (product.page) {
        if (S.follow && over) aim.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2)
        return
    }
    if (e.buttons && e.pointerType === 'mouse') return // turning the product, or a slider
    carried = over
    const w = free(), h = innerHeight, half = Math.min(w, h) / 2
    if (over) swung(S, ...at.set((e.clientX - w / 2) / half, (h / 2 - e.clientY) / half).rotateAround(new THREE.Vector2(), -THREE.MathUtils.degToRad(S.roll)).toArray(), aim)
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
    if (product.page ? !S.follow : !carried) aim.set(S.lx, S.ly)
    const moving = light.distanceToSquared(aim) > 1e-7, turning = product.page && S.spin && !still
    if (!moving && !turning) return // a still picture costs nothing
    light.lerp(aim, still ? 1 : 1 - Math.exp(-dt / (product.page ? 0.4 : S.lag)))
    if (turning) stage.rotation.z -= dt * S.spin
    draw()
})
