import * as manapack from '../../library/dist/index.js'
import { variants } from '../manapack-schemas.mjs'
import { version as libraryVersion } from './manapack.mjs'

export const name = 'manapack (socket state)'
export const kind = 'schema'
export const stateful = true
export const version = libraryVersion
export const notes = 'a state per socket: an id is spelled once, a clock is a step'

export const workloads = variants.state(manapack)
