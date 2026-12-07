import * as manapack from '../../library/dist/index.js'
import { variants } from '../manapack-schemas.mjs'
import { version as libraryVersion } from './manapack.mjs'

export const name = 'manapack (socket state, fixed-point positions)'
export const kind = 'schema'
export const stateful = true
export const version = libraryVersion
export const notes = 'x and y of an entity to 2 mm (fixed(512)) where the rows above send a float32'

export const workloads = variants.fixed(manapack)
