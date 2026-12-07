// One copy of manapack on one workload: checks that every message comes back, hashes the bytes written, then times
// it as ../harness.mjs does. Runs in Node, Bun and a browser page alike.
import { variants } from '../manapack-schemas.mjs'
import { same, workloads } from '../workloads.mjs'

// `now` gives nanoseconds. A pass is timed alone where the clock is fine; where it is coarse (a browser's
// performance.now), passes are timed in batches of at least `batchNs`, each pass on a fresh socket all the same.
export const measure = ({ manapack, variant, workload, now, batchNs = 0 }) => {
  const messages = workloads[workload]
  const session = variants[variant](manapack)[workload]
  if (!session) throw new Error(`no ${variant} session for ${workload}`)

  // The sequence through one socket, in order, read back by another
  const writer = session()
  const packed = messages.map(message => writer.encode(message))
  const reader = session()
  let bytes = 0
  let hash = 0x811c9dc5
  for (let i = 0; i < packed.length; i++) {
    const data = packed[i]
    bytes += data.byteLength
    for (let j = 0; j < data.length; j++) hash = Math.imul(hash ^ data[j], 0x01000193) >>> 0
    const difference = same(reader.decode(data), messages[i], `${workload}[${i}]`)
    if (difference) throw new Error(`${variant}: ${difference}`)
  }

  // How many passes make one timed sample
  const batchOf = pass => {
    let reps = 1
    for (;;) {
      const states = Array.from({ length: reps }, session)
      const t = now()
      for (const state of states) pass(state)
      if (now() - t >= batchNs) return reps
      reps *= 2
    }
  }
  // The fastest pass over the sequence, each on a fresh socket, after `warmMs` of passes and within `runMs` more
  const fastest = (pass, warmMs = 400, runMs = 900) => {
    const reps = batchNs > 0 ? batchOf(pass) : 1
    let best = Infinity
    const startedAt = now()
    for (;;) {
      const states = Array.from({ length: reps }, session)
      const t = now()
      for (const state of states) pass(state)
      const elapsed = (now() - t) / reps
      const sinceStart = (t - startedAt) / 1e6
      if (sinceStart > warmMs && elapsed < best) best = elapsed
      if (sinceStart > warmMs + runMs) return best / messages.length
    }
  }

  let sink = 0
  const encodeNs = fastest(state => {
    for (let i = 0; i < messages.length; i++) sink += state.encode(messages[i]).byteLength
  })
  const decodeNs = fastest(state => {
    for (let i = 0; i < packed.length; i++) sink += state.decode(packed[i]) === undefined ? 0 : 1
  })
  return { bytes: bytes / messages.length, hash: hash.toString(16), encodeNs, decodeNs, sink: sink > 0 }
}
