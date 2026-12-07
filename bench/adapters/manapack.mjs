import * as manapack from '../../library/dist/index.js'
import { variants } from '../manapack-schemas.mjs'

export const name = 'manapack'
export const kind = 'schema'
export const version = JSON.parse(
  (await import('node:fs')).readFileSync(new URL('../../library/package.json', import.meta.url)),
).version
export const notes = 'no state: any reader takes any message'

export const workloads = variants.stateless(manapack)
