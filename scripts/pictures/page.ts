// Runs in the browser: draws one product the way the shop does, and measures whether you can see that it is stitched.
import { mountProduct } from '../../app/stitch/view'
import type { Model } from '../../app/stitch/products'
import type { Settings } from '../../app/stitch/settings'

export interface Job { name: string, model: Model, settings: Settings, close: boolean, save: boolean }
export interface Shot { name: string, shown: Record<string, number>, webp?: string, thumb?: string }

/** How wide the shop draws a product on a laptop, in CSS pixels. */
const STAGE = 560
const wait = (ms: number) => new Promise(done => setTimeout(done, ms))

// a picture can only be read back if the browser keeps it
const getContext = HTMLCanvasElement.prototype.getContext as (kind: string, options?: object) => unknown
HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, options?: object) {
    return getContext.call(this, kind, { ...options, preserveDrawingBuffer: true })
} as typeof HTMLCanvasElement.prototype.getContext

async function draw({ model, settings }: Job, size: number, sharp: number) {
    Object.defineProperty(window, 'devicePixelRatio', { value: sharp, configurable: true })
    const canvas = document.body.appendChild(document.createElement('canvas'))
    canvas.style.cssText = `position:fixed;inset:0;width:${size}px;height:${size}px`
    const scene = await mountProduct(canvas, model, settings)
    await wait(500)
    return { canvas, done: () => {
        scene?.stop()
        canvas.remove()
    } }
}

function copy(from: HTMLCanvasElement, size: number) {
    const to = Object.assign(document.createElement('canvas'), { width: size, height: size }), g = to.getContext('2d')!
    g.imageSmoothingQuality = 'high'
    g.drawImage(from, 0, 0, size, size)
    return { to, g }
}

/**
 * The share of the stitching where single threads show. Stitching is what is brighter than the cloth. Threads are fine
 * parallel lines, so the light must change sharply across them and hardly at all along them: a smooth surface fails the
 * first, specks and moire fail the second.
 */
function threadsShown(canvas: HTMLCanvasElement, period: number) {
    const w = canvas.width, { data } = copy(canvas, w).g.getImageData(0, 0, w, w), n = w * w, light = new Float32Array(n)
    for (let i = 0; i < n; i++) light[i] = data[4 * i + 1]! * data[4 * i + 3]! / 255
    const blur = (a: Float32Array, r: number) => {
        const line = (from: Float32Array, step: number, next: number) => {
            const out = new Float32Array(n)
            for (let l = 0; l < w; l++) {
                let sum = 0
                const at = (k: number) => from[l * next + Math.min(w - 1, Math.max(0, k)) * step]!
                for (let k = -r; k <= r; k++) sum += at(k)
                for (let k = 0; k < w; k++) {
                    out[l * next + k * step] = sum / (2 * r + 1)
                    sum += at(k + r + 1) - at(k - r)
                }
            }
            return out
        }
        return line(line(a, 1, w), w, 1)
    }
    const near = Math.max(1, Math.round(period / 2)), wide = Math.round(period * 1.5), mean = blur(light, near), xx = new Float32Array(n), yy = new Float32Array(n), xy = new Float32Array(n)
    for (let y = 1; y < w - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
            const i = y * w + x, d = (a: number) => light[a]! - mean[a]!, gx = (d(i + 1) - d(i - 1)) / 2, gy = (d(i + w) - d(i - w)) / 2
            xx[i] = gx * gx
            yy[i] = gy * gy
            xy[i] = gx * gy
        }
    }
    const [XX, YY, XY, level] = [blur(xx, wide), blur(yy, wide), blur(xy, wide), blur(light, wide)], sorted = Float32Array.from(level).sort()
    const cloth = sorted[Math.floor(n * 0.1)]!, bright = sorted[Math.floor(n * 0.95)]!, least = cloth + (bright - cloth) * 0.35
    let sewn = 0, seen = 0
    for (let i = 0; i < n; i++) {
        if (level[i]! < least) continue
        sewn++
        const energy = XX[i]! + YY[i]!, along = Math.hypot(XX[i]! - YY[i]!, 2 * XY[i]!) / (energy || 1)
        if (Math.sqrt(energy) * period / level[i]! > SHARP && along > PARALLEL) seen++
    }
    return seen / sewn
}
const SHARP = 0.3, PARALLEL = 0.5

export async function run(jobs: Job[]): Promise<Shot[]> {
    const shots: Shot[] = []
    for (const job of jobs) {
        const shot: Shot = { name: job.name, shown: {} }, S = job.settings
        for (const sharp of job.close ? [1, 2] : []) {
            const { canvas, done } = await draw(job, STAGE, sharp)
            shot.shown[`${sharp}x`] = threadsShown(canvas, Math.max(S.thread / 10 / S.frame * canvas.width, S.bold))
            done()
        }
        if (job.save) {
            const { canvas, done } = await draw(job, 700, 2)
            shot.webp = copy(canvas, 1400).to.toDataURL('image/webp', 0.88)
            dispatchEvent(new PointerEvent('pointermove', { clientX: 350, clientY: 350 })) // small pictures are lit from nearer the middle
            await wait(1500)
            shot.thumb = copy(canvas, 640).to.toDataURL('image/webp', 0.85)
            done()
        }
        shots.push(shot)
    }
    return shots
}
