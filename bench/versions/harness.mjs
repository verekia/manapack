// One copy of manapack on one workload in Node or Bun, in a process of its own (see measure.mjs).
//   node harness.mjs <version> <variant> <workload>
// <version> is a published version installed here as manapack-<version>, or `local` for the build in library/.
import { measure } from './measure.mjs'

const [version, variant, workload] = process.argv.slice(2)
const path = version === 'local' ? '../../library/dist/index.js' : `./node_modules/manapack-${version}/dist/index.js`
const manapack = await import(new URL(path, import.meta.url))
const now = () => Number(process.hrtime.bigint())
const runtime = typeof Bun === 'undefined' ? 'node' : 'bun'

console.log(JSON.stringify({ version, variant, workload, runtime, ...measure({ manapack, variant, workload, now }) }))
