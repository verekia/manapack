import { afterEach, describe, expect, test } from 'bun:test'

import { setWireV8 } from '../codec'
import {
  any,
  bool,
  byte,
  channel,
  createWireState,
  delta,
  fixed,
  float,
  list,
  nullable,
  num,
  oneOf,
  optional,
  record,
  setWireCompiled,
  setWireStrict,
  str,
  struct,
  sym,
  uint,
  union,
} from '../index'

import type { Codec } from '../index'

afterEach(() => {
  setWireStrict(false)
  setWireV8(false)
})

// mulberry32
const createRandom = (seed: number) => {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const lone = <T>(codec: Codec<T>) => channel<{ type: 'm'; payload: T }>([['m', codec]])
const pack = <T>(codec: Codec<T>, value: T) => lone(codec).encode({ type: 'm', payload: value })
const over = <T>(codec: Codec<T>, value: T) => lone(codec).decode(pack(codec, value)).payload
// the payload's bytes, without the message type
const size = <T>(codec: Codec<T>, value: T) => pack(codec, value).length - 1

const utf8 = new TextEncoder()
// a decoder that keeps a leading U+FEFF, as a string read does
const fromUtf8 = new TextDecoder('utf-8', { ignoreBOM: true })
// What a string is on the wire: its length in bytes, then its UTF-8
const spelled = (s: string) => {
  const bytes = utf8.encode(s)
  const length: number[] = []
  let n = bytes.length
  for (; n > 127; n >>>= 7) length.push((n & 127) | 128)
  return [...length, n, ...bytes]
}
const hexOf = (bytes: number[]) => Uint8Array.from(bytes).toHex()
// Strings of every length a write or a read tells apart, all ASCII and with one character that is not
const LENGTHS = [0, 1, 2, 3, 4, 5, 7, 8, 9, 12, 15, 16, 17, 31, 32, 33, 40, 41, 63, 64, 127, 128, 129, 300]
const ODD = ['é', '€', '🗡', '\ud800', '\udc00', '\udc00\ud800', '\ufeff']
const samples = () =>
  LENGTHS.flatMap(length => {
    const ascii = Array.from({ length }, (_, i) => String.fromCharCode(33 + (i % 94))).join('')
    const places = length === 0 ? [] : [0, length >> 1, length - 1]
    return [ascii, ...ODD.flatMap(odd => places.map(at => ascii.slice(0, at) + odd + ascii.slice(at + 1)))]
  })

describe('numbers', () => {
  test('an integer comes back exact, whatever its size', () => {
    const integers = [
      0,
      1,
      27,
      28,
      255,
      8191,
      8192,
      -1,
      -8192,
      -8193,
      65_536,
      2 ** 24,
      2 ** 24 + 1,
      2 ** 31,
      -(2 ** 31),
    ]
    for (const n of [...integers, Date.UTC(2026, 0, 1), Number.MAX_SAFE_INTEGER, -Number.MAX_SAFE_INTEGER])
      expect(over(num, n)).toBe(n)
  })

  test('a fraction comes back as its float32', () => {
    for (const n of [0.1, -77.123456789, 3.3333333, 1e-7, 123456.789, 2.0943951023931953, -1e-12])
      expect(over(num, n)).toBe(Math.fround(n))
  })

  test('a fraction whose float32 is a whole number costs what that number costs', () => {
    expect(over(num, 100.0000001)).toBe(100)
    expect(size(num, 100.0000001)).toBe(2)
    expect(size(num, 1e-60)).toBe(1)
    expect(size(num, -5.00000001)).toBe(2)
    expect(over(num, 9000.0000001)).toBe(9000)
    expect(size(num, 9000.0000001)).toBe(4)
  })

  test('a float is its four bytes, whatever it holds', () => {
    for (const n of [0, 1, -1, 77.5, 0.1, -123456.789, 1e-30, 1e30, Infinity]) {
      expect(over(float, n)).toBe(Math.fround(n))
      expect(size(float, n)).toBe(4)
    }
    expect(over(float, Number.NaN)).toBeNaN()
    setWireStrict(true)
    expect(() => pack(float, '5' as never)).toThrow()
  })

  test('small integers take 1 byte, the ones within ±8192 take 2, a float 4', () => {
    expect(size(num, 0)).toBe(1)
    expect(size(num, 27)).toBe(1)
    expect(size(num, 28)).toBe(2)
    expect(size(num, 8191)).toBe(2)
    expect(size(num, -8192)).toBe(2)
    expect(size(num, 8192)).toBe(4)
    expect(size(num, 77.5)).toBe(4)
    expect(size(num, Date.UTC(2026, 0, 1))).toBe(9)
  })

  test('the values outside the range of a game number still come back', () => {
    for (const n of [1e-30, -1e-30, 1e-45, Infinity, -Infinity]) expect(over(num, n)).toBe(Math.fround(n))
    for (const n of [1e30, -1e30, Math.fround(1e30), -Math.fround(5e18)]) expect(over(num, n)).toBe(n)
    expect(size(num, Math.fround(1e30))).toBe(5)
    expect(size(num, 1e-30)).toBe(5)
    expect(over(num, Number.NaN)).toBeNaN()
    expect(over(num, 1e-60)).toBe(0)
    expect(Object.is(over(num, -0), 0)).toBe(true)
  })

  test('what is not a number is refused', () => {
    setWireStrict(true)
    for (const value of ['5', null, undefined, true, {}]) expect(() => pack(num, value as never)).toThrow()
  })

  test('a byte is a whole number from 0 to 255 and nothing else', () => {
    for (const n of [0, 1, 127, 128, 255]) {
      expect(over(byte, n)).toBe(n)
      expect(size(byte, n)).toBe(1)
    }
    setWireStrict(true)
    for (const value of [-1, 256, 0.5, Number.NaN, '7']) expect(() => pack(byte, value as never)).toThrow()
  })

  test('a fixed number comes back to the nearest step, in 1 to 3 bytes within a million steps of 0', () => {
    const metres = fixed(512)
    for (const value of [0, 1 / 512, -1 / 512, 63 / 512, 12.5, -37.25, 2047.998046875, -2048, 2048, -90_000.5, 1e9])
      expect(over(metres, value)).toBe(value)
    for (const value of [0.001, 3.14159, -417.3331, 1999.9999, 123_456.789]) {
      const read = over(metres, value)
      expect(read * 512).toBe(Math.round(value * 512))
      expect(Math.abs(read - value)).toBeLessThanOrEqual(1 / 1024)
    }
    expect(Object.is(over(metres, -0.0001), 0)).toBe(true)
    expect([0, 0.12, -0.125, 0.126, 15.99, 16, -2048, 2047.99, 2048, 100_000].map(v => size(metres, v))).toEqual([
      1, 1, 1, 2, 2, 3, 3, 3, 4, 4,
    ])
    expect(size(fixed(1024), Math.PI)).toBe(2)
    expect(size(fixed(256), -7.5)).toBe(2)
    expect(() => fixed(100)).toThrow()
    setWireStrict(true)
    for (const value of [Number.NaN, Infinity, -Infinity, 1e300, '5', null, undefined])
      expect(() => pack(metres, value as never)).toThrow()
  })

  test('an unsigned integer takes a byte under 128 and comes back exact up to 2^53', () => {
    for (const n of [0, 127, 128, 16_383, 16_384, 2 ** 32 - 1, 2 ** 32, Date.UTC(2026, 0, 1), Number.MAX_SAFE_INTEGER])
      expect(over(uint, n)).toBe(n)
    expect(size(uint, 127)).toBe(1)
    expect(size(uint, 128)).toBe(2)
    setWireStrict(true)
    for (const value of [-1, 0.5, Number.NaN, Infinity, 2 ** 60]) expect(() => pack(uint, value)).toThrow()
  })
})

describe('strings', () => {
  test('come back whatever they hold', () => {
    for (const s of [
      '',
      'a',
      'kV3xPq9LmT2aZr8WnB5c',
      'héllo wörld',
      '日本語のテキスト',
      '🗡️ mana ⚔️',
      'x'.repeat(70_000),
    ])
      expect(over(str(), s)).toBe(s)
    expect(over(str(), 'é'.repeat(100))).toBe('é'.repeat(100))
  })

  test('a string keeps the U+FEFF it starts with', () => {
    for (const s of ['\ufeff', '\ufeffzone', `\ufeff${'x'.repeat(40)}`, 'a\ufeffb', '\ufeff\ufeff']) {
      expect(over(str(), s)).toBe(s)
      expect(over(sym(), s)).toBe(s)
      expect(over(record(bool), { [s]: true })).toEqual({ [s]: true })
    }
  })

  test('a string is its length in bytes then its UTF-8, whatever its length and wherever it leaves ASCII', () => {
    for (const s of samples()) {
      expect(pack(str(), s).toHex()).toBe(hexOf([0, ...spelled(s)]))
      expect(pack(sym(), s).toHex()).toBe(hexOf([0, 1, ...spelled(s)]))
      // a lone surrogate has no UTF-8: it comes back as U+FFFD
      const back = fromUtf8.decode(utf8.encode(s))
      expect(over(str(), s)).toBe(back)
      expect(over(sym(), s)).toBe(back)
      const writer = createWireState()
      const reader = createWireState()
      const named = lone(list(sym()))
      const first = named.encode({ type: 'm', payload: [s, s] }, writer)
      expect(first.toHex()).toBe(hexOf([0, 2, 0, ...spelled(s), 2]))
      expect(named.decode(first, reader).payload).toEqual([back, back])
    }
  })

  test('a string whose UTF-8 takes a longer length than its characters do is still its length, then its bytes', () => {
    for (const s of [
      'é'.repeat(63),
      'é'.repeat(64),
      `${'x'.repeat(126)}é`,
      `${'x'.repeat(127)}é`,
      '€'.repeat(42),
      '€'.repeat(43),
      '€'.repeat(5461),
      '€'.repeat(5462),
      `${'x'.repeat(16_383)}é`,
      '🗡'.repeat(600_000),
    ]) {
      expect(pack(str(), s).toHex()).toBe(hexOf([0, ...spelled(s)]))
      expect(over(str(), s)).toBe(s)
    }
  })

  test('bytes that are not UTF-8 are read as a TextDecoder reads them', () => {
    const random = createRandom(9)
    const free = lone(str())
    const named = lone(sym())
    for (let round = 0; round < 3000; round++) {
      const length = Math.floor(random() * 48)
      const bytes = Array.from({ length }, () =>
        random() < 0.8 ? 32 + Math.floor(random() * 95) : Math.floor(random() * 256),
      )
      const expected = fromUtf8.decode(Uint8Array.from(bytes))
      expect(free.decode(Uint8Array.from([0, length, ...bytes])).payload).toBe(expected)
      // spelled twice: the second read is the one the reader kept of the first
      expect(named.decode(Uint8Array.from([0, 1, length, ...bytes])).payload).toBe(expected)
      expect(named.decode(Uint8Array.from([0, 1, length, ...bytes])).payload).toBe(expected)
    }
  })

  test('three bytes of any kind UTF-8 tells apart are read as a TextDecoder reads them, wherever they are', () => {
    // the ends of each range the first byte of a character may be in, and the ones after it
    const EDGES = [
      0x00, 0x41, 0x7f, 0x80, 0x8f, 0x90, 0x9f, 0xa0, 0xbf, 0xc0, 0xc1, 0xc2, 0xdf, 0xe0, 0xe1, 0xec, 0xed, 0xee, 0xef,
      0xf0, 0xf1, 0xf3, 0xf4, 0xf5, 0xff,
    ]
    const free = lone(str())
    const named = lone(sym())
    const differing: string[] = []
    // alone, before and after ASCII in a short string, and inside a long one
    for (const [before, after] of [
      [0, 0],
      [0, 4],
      [4, 0],
      [9, 30],
    ] as const) {
      const bytes = new Uint8Array(before + 3 + after).fill(0x61)
      const asFree = Uint8Array.from([0, bytes.length, ...bytes])
      const asNamed = Uint8Array.from([0, 1, bytes.length, ...bytes])
      for (const a of EDGES)
        for (const b of EDGES)
          for (const c of EDGES) {
            bytes.set([a, b, c], before)
            asFree.set(bytes, 2)
            asNamed.set(bytes, 3)
            const expected = fromUtf8.decode(bytes)
            // a named string twice: the second read is the one the reader kept of the first
            if (
              free.decode(asFree).payload !== expected ||
              named.decode(asNamed).payload !== expected ||
              named.decode(asNamed).payload !== expected
            )
              differing.push(bytes.toHex())
          }
    }
    expect(differing).toEqual([])
  })

  test('a named string is spelled once per socket, then is a byte', () => {
    const wire = lone(list(sym()))
    const writer = createWireState()
    const reader = createWireState()
    const id = 'kV3xPq9LmT2aZr8WnB5c'
    const first = wire.encode({ type: 'm', payload: [id, 'other', id] }, writer)
    const second = wire.encode({ type: 'm', payload: [id] }, writer)
    expect(first.length).toBe(1 + 1 + (2 + id.length) + (2 + 5) + 1)
    expect(second.length).toBe(1 + 1 + 1)
    expect(wire.decode(first, reader).payload).toEqual([id, 'other', id])
    expect(wire.decode(second, reader).payload).toEqual([id])
  })

  test('a socket that names more strings than it keeps gives the oldest numbers away, on both ends alike', () => {
    const wire = lone(list(sym()))
    const writer = createWireState()
    const reader = createWireState()
    const random = createRandom(7)
    for (let message = 0; message < 400; message++) {
      const ids = Array.from({ length: 1 + Math.floor(random() * 12) }, () => `id-${Math.floor(random() ** 2 * 900)}`)
      expect(wire.decode(wire.encode({ type: 'm', payload: ids }, writer), reader).payload).toEqual(ids)
    }
  })

  test('with no state a named string is spelled every time, and any reader takes it', () => {
    const wire = lone(list(sym()))
    const packed = wire.encode({ type: 'm', payload: ['abc', 'abc'] })
    expect(packed.length).toBe(1 + 1 + 2 * (2 + 3))
    expect(wire.decode(packed).payload).toEqual(['abc', 'abc'])
    expect(wire.decode(packed, createWireState()).payload).toEqual(['abc', 'abc'])
  })

  test('a string spelled again and again is read right each time, one of its length and ends too', () => {
    const wire = lone(list(sym()))
    const random = createRandom(5)
    const pool = [
      'bG7tP',
      'bG7tQ',
      'cG7tP',
      'bGxtP',
      'x',
      '',
      'é',
      'zoné',
      'a'.repeat(32),
      'a'.repeat(33),
      'kV3xPq9LmT2aZr8WnB5c',
    ]
    for (let round = 0; round < 500; round++) {
      const ids = Array.from({ length: 1 + Math.floor(random() * 8) }, () => pool[Math.floor(random() * pool.length)]!)
      expect(wire.decode(wire.encode({ type: 'm', payload: ids })).payload).toEqual(ids)
    }
  })

  test('a string spelled again is told from one that differs by any one of its bytes', () => {
    const wire = lone(list(sym()))
    for (let length = 1; length <= 34; length++) {
      const one = 'a'.repeat(length)
      for (let at = 0; at < length; at++) {
        const other = `${one.slice(0, at)}b${one.slice(at + 1)}`
        const ids = [one, other, one, other, other, one]
        expect(wire.decode(wire.encode({ type: 'm', payload: ids })).payload).toEqual(ids)
      }
    }
  })

  test('strings spelled again that are alike but for a few bytes are told apart, wherever those are', () => {
    const wire = lone(list(sym()))
    const random = createRandom(21)
    for (const length of [1, 2, 3, 4, 5, 8, 9, 12, 13, 20, 31, 32]) {
      for (const at of new Set([0, Math.max(0, (length >> 1) - 2), Math.max(0, length - 4)])) {
        const span = Math.min(4, length - at)
        // more of them than a reader keeps, so that some take the place of others
        const ids = Array.from({ length: 3000 }, () => {
          const odd = Array.from({ length: span }, () => String.fromCharCode(33 + Math.floor(random() * 94))).join('')
          return 'z'.repeat(at) + odd + 'z'.repeat(length - at - span)
        })
        for (let pass = 0; pass < 2; pass++) {
          for (let from = 0; from < ids.length; from += 60) {
            const some = ids.slice(from, from + 60)
            expect(wire.decode(wire.encode({ type: 'm', payload: some })).payload).toEqual(some)
          }
        }
      }
    }
    // and strings that start and end alike, of one word said a different number of times: the longer ones, then
    // the shorter ones again
    for (let round = 0; round < 3000; round++) {
      const word = Array.from({ length: 4 }, () => String.fromCharCode(33 + Math.floor(random() * 94))).join('')
      const longer = Array.from({ length: 8 }, (_, times) => word.repeat(times + 1))
      const ids = [...longer, ...longer.toReversed()]
      expect(wire.decode(wire.encode({ type: 'm', payload: ids })).payload).toEqual(ids)
    }
  })

  test('a reader with no state refuses a string by its number', () => {
    const wire = lone(sym())
    const writer = createWireState()
    wire.encode({ type: 'm', payload: 'abc' }, writer)
    expect(() => wire.decode(wire.encode({ type: 'm', payload: 'abc' }, writer))).toThrow()
  })
})

test('a delta is the step from the socket last value, and the value itself with no state', () => {
  const wire = lone(delta(0))
  const writer = createWireState()
  const reader = createWireState()
  const t = Date.UTC(2026, 0, 1)
  expect(wire.decode(wire.encode({ type: 'm', payload: t }, writer), reader).payload).toBe(t)
  const next = wire.encode({ type: 'm', payload: t + 50 }, writer)
  expect(next.length).toBe(2)
  expect(wire.decode(next, reader).payload).toBe(t + 50)
  expect(wire.decode(wire.encode({ type: 'm', payload: t - 7 }, writer), reader).payload).toBe(t - 7)
  expect(over(delta(0), t)).toBe(t)
})

test('a whole number of either sign comes back whatever its size, a small one after a large one too', () => {
  const sizes = [0, 1, 2, 63, 64, 127, 128, 8191, 8192, 2 ** 20, 2 ** 28 - 1, 2 ** 28, 2 ** 31 - 1, 2 ** 31, 2 ** 32]
  const large = [2 ** 32 + 1, 2 ** 40 + 3, Date.UTC(2026, 0, 1), 2 ** 52 - 2]
  // -0 is written as 0
  const values = [...sizes, ...large].flatMap(n => [n, n + 1, -n - 1, n === 0 ? 0 : -n])
  // with no state a delta is its value, and a fixed of one step is a whole number
  for (const codec of [delta(0), fixed(1)])
    for (const v of values) {
      expect(over(codec, v)).toBe(v)
      expect(over(codec, 5)).toBe(5)
      expect(over(codec, -6)).toBe(-6)
    }
  expect(over(delta(0), -(2 ** 52))).toBe(-(2 ** 52))
  // and with a state, steps of either sign after a first value that is large
  const wire = lone(delta(0))
  const writer = createWireState()
  const reader = createWireState()
  let t = Date.UTC(2026, 0, 1)
  for (const step of [0, 1, -1, 50, -51, 63, 64, -64, -65, 2 ** 33, -(2 ** 33) - 1, 7, -8]) {
    t += step
    expect(wire.decode(wire.encode({ type: 'm', payload: t }, writer), reader).payload).toBe(t)
  }
})

describe('structs', () => {
  type Update = { alias: number; x?: number; y?: number; name?: string; flag?: boolean; target?: string | null }
  const update = struct<Update>({
    alias: uint,
    x: optional(num),
    y: optional(num),
    name: optional(str()),
    flag: optional(bool),
    target: optional(nullable(str())),
  })

  test('a field left out or undefined is not sent, null and false are values', () => {
    expect(over(update, { alias: 3 })).toEqual({ alias: 3 })
    expect(size(update, { alias: 3, x: undefined, y: 2 })).toBe(size(update, { alias: 3, y: 2 }))
    expect(over(update, { alias: 3, flag: false, target: null })).toEqual({ alias: 3, flag: false, target: null })
    const full = { alias: 3, x: 1.5, y: -2, name: 'n', flag: true, target: 't' }
    expect(over(update, full)).toStrictEqual(full)
  })

  test('an object read always has the first seven optional fields, and the later ones when they were sent', () => {
    const read = over(update, { y: 2, alias: 3 })
    expect(Object.keys(read)).toEqual(['alias', 'x', 'y', 'name', 'flag', 'target'])
    expect(read).toStrictEqual({ alias: 3, x: undefined, y: 2, name: undefined, flag: undefined, target: undefined })

    const keys = Array.from({ length: 10 }, (_, i) => `f${i}`)
    const wide = struct<Record<string, number | undefined>>(
      Object.fromEntries(keys.map(key => [key, optional(num)])) as never,
    )
    expect(Object.keys(over(wide, { f1: 1 }))).toEqual(keys.slice(0, 7))
    expect(Object.keys(over(wide, { f1: 1, f8: 8 }))).toEqual([...keys.slice(0, 7), 'f8'])
  })

  test('an exact struct reads the fields it was sent and no other', () => {
    type Pickup = { id: string; gold?: number; itemId?: string }
    const pickup = struct<Pickup>({ id: str(), gold: optional(num), itemId: optional(str()) }, { exact: true })
    const read = over(pickup, { id: 'p', gold: 5 })
    expect('gold' in read).toBe(true)
    expect('itemId' in read).toBe(false)
    expect(read).toStrictEqual({ id: 'p', gold: 5 })
  })

  test('an update costs its alias, a byte of mask and its values', () => {
    expect(size(update, { alias: 3 })).toBe(2)
    expect(size(update, { alias: 3, x: 77.5, y: 12.25 })).toBe(2 + 4 + 4)
  })

  test('a struct of sixty optional fields keeps each of them apart', () => {
    const keys = Array.from({ length: 56 }, (_, i) => `f${i}`)
    const wide = struct<Record<string, number | undefined>>(
      Object.fromEntries(keys.map(key => [key, optional(num)])) as never,
    )
    const random = createRandom(3)
    for (let round = 0; round < 200; round++) {
      const value: Record<string, number> = {}
      for (const key of keys) if (random() < (round % 3 === 0 ? 0.05 : 0.5)) value[key] = Math.floor(random() * 1000)
      expect(over(wide, value)).toEqual(value)
    }
    expect(over(wide, { f55: 1 })).toEqual({ f55: 1 })
    expect(over(wide, {})).toEqual({})
  })

  test('a field the schema does not know is left out, and fails the write of a test', () => {
    const extra = { alias: 1, x: 2, mystery: 3 } as Update
    expect(over(update, extra)).toEqual({ alias: 1, x: 2 })
    setWireStrict(true)
    expect(() => pack(update, extra)).toThrow('mystery')
    expect(over(update, { alias: 1, mystery: undefined } as Update)).toEqual({ alias: 1 })
  })

  test('a value of the wrong kind is refused, and the error names its field', () => {
    setWireStrict(true)
    expect(() => pack(update, { alias: 1, name: 5 as never })).toThrow('name')
    expect(() => pack(update, { alias: 1, x: 'far' as never })).toThrow('x')
  })
})

describe('closed lists and unions', () => {
  type Action = { name: 'jump' } | { name: 'dash'; rotZ: number } | { name: 'move'; x?: number; y?: number }
  const action = union<Action, 'name'>('name', {
    jump: {},
    dash: { rotZ: num },
    move: { x: optional(num), y: optional(num) },
  })
  const kind = oneOf(['mana', 'speed', 'vitals'])

  test('a variant is a byte and its fields', () => {
    expect(over(action, { name: 'jump' })).toEqual({ name: 'jump' })
    expect(over(action, { name: 'dash', rotZ: 1.5 })).toEqual({ name: 'dash', rotZ: 1.5 })
    expect(over(action, { name: 'move', y: 4 })).toEqual({ name: 'move', y: 4 })
    expect(size(action, { name: 'jump' })).toBe(1)
    expect(size(kind, 'vitals')).toBe(1)
    expect(over(kind, 'speed')).toBe('speed')
  })

  test('a value the schema lacks still goes through on a live server, and fails a test', () => {
    expect(over(kind, 'chaos' as never)).toBe('chaos' as never)
    expect(over(action, { name: 'fly', height: 3 } as never)).toEqual({ name: 'fly', height: 3 } as never)
    setWireStrict(true)
    expect(() => pack(kind, 'chaos' as never)).toThrow()
    expect(() => pack(action, { name: 'fly' } as never)).toThrow()
    expect(over(action, { name: 'dash', rotZ: 1 })).toEqual({ name: 'dash', rotZ: 1 })
  })
})

test('a record keeps its keys and their order', () => {
  const cooldowns = record(struct<{ current: number; max: number }>({ current: num, max: num }))
  const value = { GCD: { current: 0.5, max: 1 }, NBAkW: { current: 12, max: 30 } }
  expect(over(cooldowns, value)).toEqual(value)
  expect(Object.keys(over(cooldowns, value))).toEqual(['GCD', 'NBAkW'])
  expect(over(cooldowns, {})).toEqual({})
})

test('a record of anything is written and read alike by the compiled form and the interpreter', () => {
  type Stat = { level: number; x?: number }
  type Bag = {
    counts: Record<string, number>
    stats: Record<string, Stat | null>
    lists: Record<string, string[]>
    nested?: Record<string, Record<string, boolean>>
  }
  const make = () =>
    lone(
      struct<Bag>({
        counts: record(uint),
        stats: record(nullable(struct<Stat>({ level: uint, x: optional(float) }))),
        lists: record(list(sym())),
        nested: optional(record(record(bool))),
      }),
    )
  const many = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`key-${i}`, i * 40]))
  const bags: Bag[] = [
    { counts: {}, stats: {}, lists: {} },
    {
      counts: many(3),
      stats: { a: { level: 1, x: 0.5 }, b: null, c: { level: 300 } },
      lists: { l: ['a', 'l'], m: [] },
    },
    { counts: many(127), stats: {}, lists: {}, nested: { a: { b: true, c: false }, d: {} } },
    // a size of two bytes, more names than a socket keeps
    { counts: many(300), stats: {}, lists: { l: ['key-1'] }, nested: {} },
    { counts: { gone: undefined as never, there: 2 }, stats: {}, lists: {} },
  ]
  for (const stateful of [false, true]) {
    const [fast, slow] = [make(), make()]
    const states = Array.from({ length: 4 }, () => (stateful ? createWireState() : null))
    for (const payload of [...bags, ...bags]) {
      const packed = fast.encode({ type: 'm', payload }, states[0])
      const read = fast.decode(packed, states[1])
      setWireCompiled(false)
      const packedSlow = slow.encode({ type: 'm', payload }, states[2])
      const readSlow = slow.decode(packedSlow, states[3])
      setWireCompiled(true)
      expect(packedSlow.toHex()).toBe(packed.toHex())
      expect(read).toStrictEqual(readSlow)
      expect(read.payload).toEqual(payload)
      expect('gone' in read.payload.counts).toBe(false)
    }
  }
})

describe('self-described values', () => {
  test('whatever JSON takes comes back, undefined included', () => {
    const value = {
      a: [1, 'two', null, undefined, true, false, [], {}],
      b: { c: { d: [{ e: -1.5 }] } },
      text: 'héllo',
      n: Date.UTC(2026, 0, 1),
      missing: undefined,
    }
    expect(over(any(), value)).toStrictEqual(value)
    for (const scalar of [null, undefined, 0, 'x', false]) expect(over(any(), scalar)).toBe(scalar)
  })

  test('what JSON does not take is refused', () => {
    setWireStrict(true)
    for (const value of [new Date(), new Map(), new Uint8Array(4), 10n, () => 1])
      expect(() => pack(any(), value)).toThrow()
  })

  test('a value nested too deep is refused on the way in', () => {
    let nested: unknown = 1
    for (let i = 0; i < 100; i++) nested = [nested]
    const packed = pack(any(), nested)
    expect(() => lone(any()).decode(packed)).toThrow('deep')
  })
})

describe('a channel', () => {
  type Message = { type: 'a'; payload: { n: number; tags: string[] } } | { type: 'b'; payload?: undefined }
  const body = struct<{ n: number; tags: string[] }>({ n: num, tags: list(sym()) })
  const wire = channel<Message>([['a', body], ['b']])

  test('a message is a byte for its type, then its payload', () => {
    expect(wire.encode({ type: 'b' })).toEqual(new Uint8Array([1]))
    expect(wire.decode(new Uint8Array([1]))).toEqual({ type: 'b' })
    const message: Message = { type: 'a', payload: { n: 5, tags: ['x'] } }
    expect(wire.decode(wire.encode(message))).toEqual(message)
  })

  test('refuses a message cut short, one with bytes to spare, and a type it does not have', () => {
    const packed = wire.encode({ type: 'a', payload: { n: 77.5, tags: ['abc', 'def'] } })
    for (let length = 1; length < packed.length; length++)
      expect(() => wire.decode(packed.subarray(0, length))).toThrow()
    expect(() => wire.decode(new Uint8Array([...packed, 0]))).toThrow()
    expect(() => wire.decode(new Uint8Array([9]))).toThrow()
    expect(() => wire.decode(new Uint8Array(0))).toThrow()
    expect(() => wire.encode({ type: 'c' } as never)).toThrow()
  })

  test('encodeShared hands out the buffer the next write reuses, encode a copy', () => {
    const shared = wire.encodeShared({ type: 'a', payload: { n: 1, tags: [] } })
    const copy = wire.encode({ type: 'a', payload: { n: 1, tags: [] } })
    wire.encode({ type: 'b' })
    expect(shared[0]).toBe(1)
    expect(copy[0]).toBe(0)
  })

  test('encode hands out an array of its own, as long as the message and no longer', () => {
    for (const tags of [[], ['x'], Array.from({ length: 40 }, (_, i) => `tag-${i}`)]) {
      const packed = wire.encode({ type: 'a', payload: { n: 1, tags } })
      expect(packed.constructor).toBe(Uint8Array)
      expect(packed.byteOffset).toBe(0)
      expect(packed.buffer.byteLength).toBe(packed.length)
      expect(packed.toHex()).toBe(wire.encodeShared({ type: 'a', payload: { n: 1, tags } }).toHex())
    }
  })

  test('random bytes are refused or decoded, never followed past their end', () => {
    const random = createRandom(11)
    type Loose = { a: number[]; b?: string[] }
    const loose = lone(list(struct<Loose>({ a: list(num), b: optional(list(sym())) })))
    const free = lone(any())
    for (let round = 0; round < 3000; round++) {
      const bytes = Uint8Array.from({ length: 1 + Math.floor(random() * 60) }, () =>
        random() < 0.3 ? 0 : Math.floor(random() * 256),
      )
      for (const target of [wire, loose, free]) {
        try {
          target.decode(bytes)
        } catch {
          // refused
        }
      }
    }
  })

  test('a small sparse struct is read as the same one that is not', () => {
    type Move = { id: string; x?: number; y?: number; health?: number; stance?: 'idle' | 'run' }
    const fields = {
      id: sym(),
      x: optional(float),
      y: optional(float),
      health: optional(uint),
      stance: optional(oneOf(['idle', 'run'])),
    }
    const dense = lone(list(struct<Move>(fields)))
    const sparse = lone(list(struct<Move>(fields, { sparse: true })))
    const payload: Move[] = [{ id: 'a' }, { id: 'b', health: 300, x: 1.5 }, { stance: 'run', y: -2, id: 'a' }]
    const packed = sparse.encode({ type: 'm', payload })
    expect(packed.toHex()).toBe(dense.encode({ type: 'm', payload }).toHex())
    expect(sparse.decode(packed)).toStrictEqual(dense.decode(packed))
    expect(sparse.decode(packed).payload).toEqual(payload)
  })

  test('two schemas have two fingerprints', () => {
    const other = channel<Message>([['a', struct<{ n: number; tags: string[] }>({ tags: list(sym()), n: num })], ['b']])
    expect(other.fingerprint).not.toBe(wire.fingerprint)
    expect(channel<Message>([['a', body], ['b']]).fingerprint).toBe(wire.fingerprint)
  })
})

describe('a payload its schema refuses', () => {
  type Buff = { id: string; originatorId: string; t: number }
  const wire = lone(list(struct<Buff>({ id: sym(), originatorId: sym(), t: delta(3) })))
  const broken = [
    { id: 'b1', originatorId: 'me', t: 100 },
    { id: 'b2', originatorId: undefined as never, t: 150 },
  ]

  test('fails a test', () => {
    setWireStrict(true)
    expect(() => wire.encode({ type: 'm', payload: broken }, createWireState())).toThrow('originatorId')
  })

  test('still reaches a live client, whole, and leaves the socket in step', () => {
    const errors: unknown[] = []
    const report = console.error
    console.error = (line: unknown) => void errors.push(line)
    const writer = createWireState()
    const reader = createWireState()
    const send = (payload: Buff[]) => wire.decode(wire.encode({ type: 'm', payload }, writer), reader).payload
    try {
      const before = [{ id: 'b0', originatorId: 'me', t: 50 }]
      expect(send(before)).toEqual(before)
      expect(send(broken)).toStrictEqual(broken)
      expect(send(broken)).toStrictEqual(broken)
      const after = [
        { id: 'b1', originatorId: 'me', t: 200 },
        { id: 'b0', originatorId: 'you', t: 210 },
      ]
      expect(send(after)).toEqual(after)
    } finally {
      console.error = report
    }
    expect(errors).toHaveLength(1)
    expect(String(errors[0])).toContain('originatorId')
  })

  test('leaves the numbers a socket has given away as they were, once every one of them has been given', () => {
    const report = console.error
    console.error = () => undefined
    const writer = createWireState()
    const reader = createWireState()
    // every string named, in the order both ends number them: they keep the last 256
    const names: string[] = []
    const known = () => names.slice(-256)
    const name = (...strings: string[]) => {
      for (const s of strings) if (!known().includes(s)) names.push(s)
    }
    const send = (payload: Buff[]) => wire.decode(wire.encode({ type: 'm', payload }, writer), reader).payload
    const sent = (payload: Buff[]) => {
      for (const { id, originatorId } of payload) name(id, originatorId)
      expect(send(payload)).toEqual(payload)
    }
    const pair = (i: number, t: number): Buff => ({ id: `buff-${i}`, originatorId: `player-${i}`, t })
    try {
      for (let i = 0; i < 140; i++) sent([pair(i, i)])
      for (let round = 0; round < 40; round++) {
        // the two oldest names give their numbers to the two of a new pair
        const [gone, goneToo] = known() as [string, string]
        sent([pair(1000 + round, 5)])
        // a write that names nothing, then one refused after it named a string
        sent([pair(1000 + round, 6)])
        const refused = [{ id: `lost-${round}`, originatorId: undefined as never, t: 7 }]
        expect(send(refused)).toStrictEqual(refused)
        // sent self-described, its keys are named as any string of the socket
        name('id', 'originatorId', 't')
        // the oldest names are still the ones both ends know, and the two that gave their numbers are new again
        const [oldest, next] = known() as [string, string]
        sent([
          { id: oldest, originatorId: next, t: 8 },
          { id: gone, originatorId: goneToo, t: 9 },
        ])
        sent([pair(1000 + round, 10)])
      }
    } finally {
      console.error = report
    }
  })
})

describe('the compiled form and the interpreter', () => {
  type Buff = { id: string; kind: 'burn' | 'freeze' | 'stun'; value?: number; left: number }
  type Action = { name: 'jump' } | { name: 'dash'; rotZ: number } | { name: 'say'; text: string; loud?: boolean }
  type Update = {
    alias: number
    x?: number
    y?: number
    hp?: number
    zone?: string
    buffs?: Buff[]
    target?: string | null
    actions?: Action[]
    cooldowns?: Record<string, { current: number; max: number }>
    flag?: boolean
    extra?: unknown
    seat?: 0 | 1
    name?: string
  }
  const buff = struct<Buff>({
    id: sym(),
    kind: oneOf(['burn', 'freeze', 'stun']),
    left: num,
    value: optional(num),
  })
  const action = union<Action, 'name'>('name', {
    jump: {},
    dash: { rotZ: num },
    say: { text: str(), loud: optional(bool) },
  })
  const fields = {
    alias: uint,
    x: optional(num),
    y: optional(num),
    hp: optional(num),
    zone: optional(sym()),
    buffs: optional(list(buff)),
    target: optional(nullable(sym())),
    actions: optional(list(action)),
    cooldowns: optional(record(struct<{ current: number; max: number }>({ current: num, max: num }))),
    flag: optional(bool),
    extra: optional(any()),
    seat: optional(oneOf([0, 1])),
    name: optional(str()),
  }
  type Diff = { t: number; seq?: number; updates: Update[]; sparse?: Update[]; exact?: Update[]; me?: Update }
  type Message = { type: 'diff'; payload: Diff } | { type: 'beat'; payload?: undefined }
  const makeWire = () =>
    channel<Message>([
      [
        'diff',
        struct<Diff>({
          t: delta(0),
          updates: list(struct<Update>(fields)),
          seq: optional(delta(1)),
          sparse: optional(list(struct<Update>(fields, { sparse: true }))),
          exact: optional(list(struct<Update>(fields, { exact: true, sparse: true }))),
          me: optional(struct<Update>(fields)),
        }),
      ],
      ['beat'],
    ])
  const wire = makeWire()

  const random = createRandom(42)
  const pick = <T>(items: readonly T[]) => items[Math.floor(random() * items.length)]!
  const number = () =>
    pick([
      0,
      1,
      27,
      28,
      500,
      -1,
      -9000,
      70_000,
      2 ** 31,
      Math.fround(random() * 200),
      Math.fround(-random()),
      Math.fround(1e-30),
    ])
  const id = () => `id-${Math.floor(random() ** 2 * 400)}`
  const maybe = <T>(make: () => T) => (random() < 0.4 ? make() : undefined)
  const makeBuff = (): Buff => ({
    id: id(),
    kind: pick(['burn', 'freeze', 'stun']),
    left: number(),
    value: maybe(number),
  })
  const makeAction = (): Action =>
    pick<() => Action>([
      () => ({ name: 'jump' }),
      () => ({ name: 'dash', rotZ: number() }),
      () => ({ name: 'say', text: pick(['gg', 'héllo', '']), loud: maybe(() => random() < 0.5) }),
    ])()
  const makeUpdate = (): Update => {
    const update: Update = { alias: Math.floor(random() * 300) }
    const set: { [K in keyof Update]?: () => Update[K] } = {
      x: number,
      y: number,
      hp: number,
      zone: id,
      buffs: () => Array.from({ length: Math.floor(random() * 3) }, makeBuff),
      target: () => (random() < 0.3 ? null : id()),
      actions: () => Array.from({ length: Math.floor(random() * 3) }, makeAction),
      cooldowns: () =>
        Object.fromEntries(
          Array.from({ length: Math.floor(random() * 3) }, () => [id(), { current: number(), max: 30 }]),
        ),
      flag: () => random() < 0.5,
      extra: () => pick([null, 'text', [1, { a: undefined, b: [true] }], { deep: { er: 1.5 } }]),
      seat: () => pick([0, 1] as const),
      name: () => pick(['Ada', 'Ünïcödé', 'x'.repeat(300)]),
    }
    // in a random order: the shapes of updates built a field at a time
    for (const key of Object.keys(set).toSorted(() => random() - 0.5) as (keyof Update)[]) {
      if (random() < 0.3) (update as Record<string, unknown>)[key] = set[key]!()
    }
    return update
  }
  const makeDiff = (i: number): Message =>
    random() < 0.05
      ? { type: 'beat' }
      : {
          type: 'diff',
          payload: {
            t: 1_767_225_600_000 + i * 50,
            seq: maybe(() => i),
            updates: Array.from({ length: Math.floor(random() * 4) }, makeUpdate),
            sparse: maybe(() => Array.from({ length: Math.floor(random() * 6) }, makeUpdate)),
            exact: maybe(() => Array.from({ length: Math.floor(random() * 3) }, makeUpdate)),
            me: maybe(makeUpdate),
          },
        }

  const both = <T>(run: () => T): [T, T] => {
    setWireCompiled(true)
    const fast = run()
    setWireCompiled(false)
    const slow = run()
    setWireCompiled(true)
    return [fast, slow]
  }

  for (const [stateful, asV8] of [
    [true, false],
    [false, false],
    [true, true],
    [false, true],
  ]) {
    const how = `${stateful ? 'with' : 'without'} state${asV8 ? ', read as on V8' : ''}`
    test(`write the same bytes and read the same objects, ${how}`, () => {
      setWireV8(asV8!)
      const wire = makeWire()
      const states = () => (stateful ? createWireState() : null)
      const [fastWriter, slowWriter, fastReader, slowReader] = [states(), states(), states(), states()]
      let bytes = 0
      for (let i = 0; i < 1500; i++) {
        const message = makeDiff(i)
        const fast = wire.encode(message, fastWriter)
        setWireCompiled(false)
        const slow = wire.encode(message, slowWriter)
        setWireCompiled(true)
        expect(slow.toHex()).toBe(fast.toHex())
        const read = wire.decode(fast, fastReader)
        setWireCompiled(false)
        const readSlow = wire.decode(fast, slowReader)
        setWireCompiled(true)
        expect(read).toStrictEqual(readSlow)
        expect(read).toEqual(message)
        bytes += fast.length
      }
      expect(bytes).toBeGreaterThan(50_000)
    })
  }

  test('write and read a fixed number alike, inline in a small struct and by call in a big one', () => {
    type Pose = { x: number; y?: number; rotZ?: number }
    const pose = { x: fixed(512), y: optional(fixed(512)), rotZ: optional(fixed(1024)) }
    const padding = Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`pad${i}`, optional(bool)]))
    const poses = lone(
      struct<{ small: Pose[]; big: Pose[]; sparse: Pose[] }>({
        small: list(struct<Pose>(pose)),
        big: list(struct<Pose>({ ...pose, ...padding } as typeof pose)),
        sparse: list(struct<Pose>({ ...pose, ...padding } as typeof pose, { sparse: true })),
      }),
    )
    const value = () =>
      pick([0, 0.1, -0.1, 0.13, 15.99, 16, -16.01, 2047.99, -2048, 2048, -2048.01, 5e6, -7e9, (random() - 0.5) * 6000])
    const makePose = (): Pose => ({ x: value(), y: maybe(value), rotZ: maybe(() => (random() - 0.5) * 7) })
    const makePoses = () => Array.from({ length: Math.floor(random() * 5) }, makePose)
    const stepped = ({ x, y, rotZ }: Pose): Pose => ({
      x: Math.round(x * 512) / 512,
      y: y === undefined ? undefined : Math.round(y * 512) / 512,
      rotZ: rotZ === undefined ? undefined : Math.round(rotZ * 1024) / 1024,
    })
    for (let i = 0; i < 800; i++) {
      const message = { type: 'm' as const, payload: { small: makePoses(), big: makePoses(), sparse: makePoses() } }
      const [fast, slow] = both(() => poses.encode(message))
      expect(slow.toHex()).toBe(fast.toHex())
      const [read, readSlow] = both(() => poses.decode(fast).payload)
      expect(read).toStrictEqual(readSlow)
      expect(read).toEqual({
        small: message.payload.small.map(stepped),
        big: message.payload.big.map(stepped),
        sparse: message.payload.sparse.map(stepped),
      })
    }
  })

  test('write a struct of more optional fields than a word of its mask holds alike', () => {
    const keys = Array.from({ length: 56 }, (_, i) => `f${i}`)
    const wide = lone(
      struct<Record<string, boolean | undefined>>(Object.fromEntries(keys.map(key => [key, optional(bool)])) as never),
    )
    const sent = (payload: Record<string, boolean>) => {
      const [fast, slow] = both(() => wide.encode({ type: 'm', payload }))
      expect(slow.toHex()).toBe(fast.toHex())
      const [read, readSlow] = both(() => wide.decode(fast).payload)
      expect(read).toStrictEqual(readSlow)
      expect(read).toEqual(payload)
    }
    for (const key of keys) sent({ [key]: true })
    for (let round = 0; round < 200; round++) {
      const payload: Record<string, boolean> = {}
      for (const key of keys) if (random() < (round % 3 === 0 ? 0.05 : 0.5)) payload[key] = random() < 0.5
      sent(payload)
    }
  })

  test('write and read a float alike in a small struct, a big one and a sparse one, and refuse what is not one', () => {
    type Pose = { x: number; y?: number; rot?: number }
    const pose = { x: float, y: optional(float), rot: optional(float) }
    const padding = Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`pad${i}`, optional(bool)]))
    const poses = lone(
      struct<{ small: Pose[]; big: Pose[]; sparse: Pose[] }>({
        small: list(struct<Pose>(pose)),
        big: list(struct<Pose>({ ...pose, ...padding } as typeof pose)),
        sparse: list(struct<Pose>(pose, { sparse: true })),
      }),
    )
    const value = () =>
      pick([0, -0, 0.5, -1.25, 7, 1 / 3, 1e-30, 3.4e38, 1e39, Infinity, -Infinity, NaN, (random() - 0.5) * 6000])
    const makePose = (): Pose => ({ x: value(), y: maybe(value), rot: maybe(value) })
    const makePoses = () => Array.from({ length: Math.floor(random() * 5) }, makePose)
    const rounded = ({ x, y, rot }: Pose): Pose => ({
      x: Math.fround(x),
      y: y === undefined ? undefined : Math.fround(y),
      rot: rot === undefined ? undefined : Math.fround(rot),
    })
    for (let i = 0; i < 500; i++) {
      const message = { type: 'm' as const, payload: { small: makePoses(), big: makePoses(), sparse: makePoses() } }
      const [fast, slow] = both(() => poses.encode(message))
      expect(slow.toHex()).toBe(fast.toHex())
      const [read, readSlow] = both(() => poses.decode(fast).payload)
      expect(read).toStrictEqual(readSlow)
      expect(read).toEqual({
        small: message.payload.small.map(rounded),
        big: message.payload.big.map(rounded),
        sparse: message.payload.sparse.map(rounded),
      })
    }
    setWireStrict(true)
    for (const key of ['small', 'big', 'sparse'] as const) {
      const bad = { type: 'm' as const, payload: { small: [], big: [], sparse: [], [key]: [{ x: 1, rot: 'left' }] } }
      const [fast, slow] = both(() => {
        try {
          poses.encode(bad as never)
          return 'sent'
        } catch (error) {
          return (error as Error).message
        }
      })
      expect(fast).toBe(slow)
      expect(fast).toContain('rot')
    }
  })

  test('refuse the same payloads, and send them self-described the same', () => {
    setWireStrict(true)
    const bad = { type: 'diff', payload: { t: 5, updates: [{ alias: 1, hp: 'full' }] } } as unknown as Message
    const [fast, slow] = both(() => {
      try {
        wire.encode(bad)
        return 'sent'
      } catch (error) {
        return (error as Error).message
      }
    })
    expect(fast).toBe(slow)
    expect(fast).toContain('hp')
    setWireStrict(false)
    const report = console.error
    console.error = () => undefined
    try {
      const [packed, packedSlow] = both(() => wire.encode(bad))
      expect(packed.toHex()).toBe(packedSlow.toHex())
      expect(wire.decode(packed)).toEqual(bad)
    } finally {
      console.error = report
    }
  })

  test('floats past the end of the buffer are written again in a longer one too', () => {
    const points = lone(list(struct<{ id: string; x: number; y: number }>({ id: sym(), x: float, y: float })))
    const writer = createWireState()
    const reader = createWireState()
    const big = Array.from({ length: 300_000 }, (_, i) => ({ id: `p${i % 50}`, x: i + 0.5, y: -i }))
    const packed = points.encode({ type: 'm', payload: big }, writer)
    expect(packed.length).toBeGreaterThan(2_000_000)
    expect(points.decode(packed, reader).payload).toEqual(big)
    const small = [{ id: 'p7', x: 1.5, y: 2 }]
    expect(points.encode({ type: 'm', payload: small }, writer).length).toBe(1 + 1 + 1 + 4 + 4)
  })

  test('floats past the end of the buffer in a sparse struct are written again in a longer one too', () => {
    type Point = { id: string; x?: number; y?: number }
    const points = lone(list(struct<Point>({ id: sym(), x: optional(float), y: optional(float) }, { sparse: true })))
    const writer = createWireState()
    const reader = createWireState()
    const big = Array.from({ length: 450_000 }, (_, i) => ({ id: `p${i % 50}`, x: i + 0.5, y: -i }))
    const packed = points.encode({ type: 'm', payload: big }, writer)
    expect(packed.length).toBeGreaterThan(4_000_000)
    expect(points.decode(packed, reader).payload).toEqual(big)
    const small = [{ id: 'p7', x: 1.5 }]
    expect(points.encode({ type: 'm', payload: small }, writer).length).toBe(1 + 1 + 1 + 1 + 4)
  })

  test('a message longer than the buffer is written again in a longer one, state unharmed', () => {
    const big: Message = {
      type: 'diff',
      payload: { t: 9, updates: Array.from({ length: 6000 }, (_, i) => ({ alias: i, zone: `zone-${i}`, x: i + 0.5 })) },
    }
    const writer = createWireState()
    const reader = createWireState()
    const small: Message = { type: 'diff', payload: { t: 5, updates: [{ alias: 1, zone: 'zone-1' }] } }
    expect(wire.decode(wire.encode(small, writer), reader)).toEqual(small)
    const packed = wire.encode(big, writer)
    expect(packed.length).toBeGreaterThan(64 * 1024)
    expect(wire.decode(packed, reader)).toEqual(big)
    expect(wire.decode(wire.encode(small, writer), reader)).toEqual(small)
  })
})

describe('the path of V8, which reads a message from a copy it keeps', () => {
  type Loose = { type: 'm'; payload: { n: number[]; f: number[]; free: string[]; named: string[]; any: object } }
  const make = () =>
    channel<Loose>([['m', struct({ n: list(num), f: list(float), free: list(str()), named: list(sym()), any: any() })]])
  const messageOf = (n: number): Loose => ({
    type: 'm',
    payload: {
      n: Array.from({ length: n }, (_, i) => Math.fround(i * 1.37 - 5)),
      f: Array.from({ length: n }, (_, i) => Math.fround(i / 7)),
      free: ['', 'gg', 'héllo', 'x'.repeat(n)],
      named: ['zone-1', 'a-rather-long-name-of-a-zone', 'zone-1'],
      any: { a: [1, 0.1, 'text'] },
    },
  })

  test('reads what the other path reads, on either side of the length it keeps', () => {
    const here = make()
    const packed = [1, 200, 400, 500, 3000, 2, 460].map(n => here.encode(messageOf(n)))
    expect(packed.some(data => data.length > 4096) && packed.some(data => data.length < 4096)).toBe(true)
    const expected = packed.map(data => here.decode(data))
    setWireV8(true)
    const there = make()
    for (const compiled of [true, false]) {
      setWireCompiled(compiled)
      for (const [i, data] of packed.entries()) {
        expect(there.decode(data)).toStrictEqual(expected[i]!)
        // in the middle of a longer buffer, as a socket of Node gives it
        const chunk = Buffer.alloc(data.length + 20, 255)
        chunk.set(data, 13)
        expect(there.decode(chunk.subarray(13, 13 + data.length))).toStrictEqual(expected[i]!)
      }
    }
    setWireCompiled(true)
  })

  test('an object read keeps nothing of the copy, which the next message is written over', () => {
    setWireV8(true)
    const wire = make()
    const first = wire.decode(wire.encode(messageOf(20)))
    const kept = structuredClone(first)
    wire.decode(wire.encode(messageOf(35)))
    expect(first).toStrictEqual(kept)
  })

  test('refuses a message cut short, whose missing bytes are still there from the one before', () => {
    setWireV8(true)
    for (const compiled of [true, false]) {
      setWireCompiled(compiled)
      const wire = make()
      for (const n of [3, 480]) {
        const packed = wire.encode(messageOf(n))
        const step = Math.ceil(packed.length / 200)
        for (let length = 0; length < packed.length; length += step) {
          wire.decode(packed)
          expect(() => wire.decode(packed.subarray(0, length))).toThrow()
        }
        wire.decode(packed)
        expect(() => wire.decode(packed.subarray(0, packed.length - 1))).toThrow()
      }
    }
    setWireCompiled(true)
  })

  test('a string cut short gives a socket no byte of the message before', () => {
    setWireV8(true)
    const names = lone(list(sym()))
    names.decode(
      names.encode({ type: 'm', payload: ['a-secret-of-another-socket'] }, createWireState()),
      createWireState(),
    )
    const reader = createWireState()
    // one name, new, of 26 characters, of which one is there
    expect(() => names.decode(Uint8Array.from([0, 1, 0, 26, 97]), reader)).toThrow('string past the end')
    expect(reader.ring).toEqual([])
  })
})

describe('where a runtime has no call of its own for UTF-8, as a browser has none', () => {
  test('strings are written and read as where it has one', async () => {
    // a second copy of the codec, which finds no Buffer as it loads
    const path = '../codec?without-buffer'
    const kept = globalThis.Buffer
    let plain: typeof import('../codec')
    globalThis.Buffer = undefined as never
    try {
      plain = (await import(path)) as typeof import('../codec')
    } finally {
      globalThis.Buffer = kept
    }
    expect(plain.channel).not.toBe(channel)
    type Strings = { type: 'm'; payload: { free: string[]; named: string[] } }
    const here = channel<Strings>([['m', struct({ free: list(str()), named: list(sym()) })]])
    const there = plain.channel<Strings>([
      ['m', plain.struct({ free: plain.list(plain.str()), named: plain.list(plain.sym()) })],
    ])
    expect(there.fingerprint).toBe(here.fingerprint)
    const random = createRandom(13)
    const texts = [
      ...samples(),
      ...Array.from({ length: 400 }, () =>
        Array.from({ length: Math.floor(random() * 60) }, () =>
          String.fromCharCode(random() < 0.9 ? 32 + Math.floor(random() * 95) : Math.floor(random() * 0xffff)),
        ).join(''),
      ),
    ]
    for (const stateful of [false, true]) {
      const writerHere = stateful ? createWireState() : null
      const writerThere = stateful ? plain.createWireState() : null
      const readerHere = stateful ? createWireState() : null
      const readerThere = stateful ? plain.createWireState() : null
      for (const s of texts) {
        const message: Strings = { type: 'm', payload: { free: [s, s], named: [s, 'zone-1', s] } }
        const packed = here.encode(message, writerHere)
        expect(there.encode(message, writerThere).toHex()).toBe(packed.toHex())
        expect(there.decode(packed, readerThere)).toEqual(here.decode(packed, readerHere))
      }
    }
    // and what is not UTF-8 is read alike
    const free = lone(list(sym()))
    const freeThere = plain.channel<{ type: 'm'; payload: string[] }>([['m', plain.list(plain.sym())]])
    for (let round = 0; round < 2000; round++) {
      const length = Math.floor(random() * 48)
      const bytes = Array.from({ length }, () =>
        random() < 0.8 ? 32 + Math.floor(random() * 95) : Math.floor(random() * 256),
      )
      const packed = Uint8Array.from([0, 2, 1, length, ...bytes, 1, length, ...bytes])
      const expected = fromUtf8.decode(Uint8Array.from(bytes))
      expect(freeThere.decode(packed).payload).toEqual([expected, expected])
      expect(free.decode(packed).payload).toEqual([expected, expected])
    }
  })
})
