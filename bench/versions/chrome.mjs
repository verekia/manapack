// One copy of manapack on one workload in a page of a fresh headless Chrome (the installed one): no Buffer there, so
// the standard TextEncoder and TextDecoder paths run, as in a game client (see measure.mjs).
//   node chrome.mjs <version> <variant> <workload>
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const [version, variant, workload] = process.argv.slice(2)
const root = new URL('../../', import.meta.url)
// localhost is a secure context, which cross-origin isolation needs: no server answers, the route does
const origin = 'http://localhost:9'

const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage()
  // The repository served as files, cross-origin isolated so that performance.now() is fine to 5 µs
  await page.route(`${origin}/**`, async route => {
    const path = new URL(route.request().url()).pathname
    const isolated = { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' }
    if (path.endsWith('.html'))
      return route.fulfill({ body: '<!doctype html>', contentType: 'text/html', headers: isolated })
    const body = await readFile(new URL(`.${path}`, root))
    return route.fulfill({ body, contentType: 'text/javascript', headers: isolated })
  })
  await page.goto(`${origin}/bench/versions/page.html`)
  const result = await page.evaluate(
    async ([version, variant, workload]) => {
      const { measure } = await import('/bench/versions/measure.mjs')
      const path =
        version === 'local'
          ? '/library/dist/index.js'
          : `/bench/versions/node_modules/manapack-${version}/dist/index.js`
      const manapack = await import(path)
      if (!crossOriginIsolated) throw new Error('the page is not cross-origin isolated')
      const now = () => performance.now() * 1e6
      return measure({ manapack, variant, workload, now, batchNs: 2e6 })
    },
    [version, variant, workload],
  )
  console.log(JSON.stringify({ version, variant, workload, runtime: 'chrome', ...result }))
} finally {
  await browser.close()
}
