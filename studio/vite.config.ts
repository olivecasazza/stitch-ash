import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { text } from 'node:stream/consumers'
import { defineConfig, type Plugin } from 'vite'

/** Lets the panel's Save button write presets/<product>.json. Dev server only. */
const presets = (): Plugin => ({
    name: 'save-presets',
    configureServer(server) {
        server.middlewares.use('/presets/', async (req, res, next) => {
            if (req.method !== 'PUT') return next()
            const name = req.url!.slice(1), file = join(import.meta.dirname, 'presets', `${name}.json`)
            const reply = (status: number) => {
                res.statusCode = status
                res.end()
            }
            if (!/^\w+$/.test(name) || !existsSync(file)) return reply(404)
            try {
                writeFileSync(file, JSON.stringify(JSON.parse(await text(req)), null, 2) + '\n')
                reply(204)
            }
            catch { reply(400) }
        })
    },
})

/** Fold the build into one HTML file that opens straight from disk. */
const oneFile = (): Plugin => ({
    name: 'one-file',
    enforce: 'post',
    generateBundle(_, bundle) {
        const html = bundle['index.html']
        if (html?.type !== 'asset') return
        let page = String(html.source)
        for (const [name, file] of Object.entries(bundle)) {
            if (file === html) continue
            if (file.type === 'chunk') page = page.replace(/<script type="module"[^>]*><\/script>/, '').replace('</body>', () => `<script type="module">${file.code.replaceAll('</script', '<\\/script')}</script>\n</body>`)
            else if (name.endsWith('.css')) page = page.replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${String(file.source)}</style>`)
            delete bundle[name]
        }
        html.source = page
    },
})

export default defineConfig({
    plugins: [presets(), oneFile()],
    // the renderer lives with the storefront in ../app/stitch; it must use this app's copy of three
    resolve: { dedupe: ['three'] },
    server: { fs: { allow: ['..'] } },
    build: { assetsInlineLimit: Infinity, modulePreload: false },
})
