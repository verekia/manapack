// The manapack schemas and sockets of the benchmark, for any copy of the library: the adapters pass the one built in
// library/, versions/ a published one.
import { KINDS, STANCES } from './workloads.mjs'

export const schemas = (manapack, position) => {
  const { bool, byte, delta, float, list, oneOf, optional, str, struct, sym, uint } = manapack
  return {
    snapshot: struct({
      t: uint,
      entities: list(
        struct({
          id: sym(),
          name: str(),
          kind: oneOf(KINDS),
          x: position,
          y: position,
          rot: float,
          health: uint,
          maxHealth: uint,
          mana: uint,
          level: byte,
          alive: bool,
        }),
      ),
    }),
    update: struct({
      t: delta(0),
      ack: delta(1),
      updates: list(
        struct(
          {
            id: sym(),
            x: optional(position),
            y: optional(position),
            rot: optional(float),
            vx: optional(float),
            vy: optional(float),
            health: optional(uint),
            mana: optional(uint),
            stance: optional(oneOf(STANCES)),
          },
          { sparse: true },
        ),
      ),
    }),
    input: struct({
      seq: delta(0),
      t: delta(1),
      x: float,
      y: float,
      vx: float,
      vy: float,
      rot: float,
      zone: sym(),
      actions: list(struct({ ability: sym(), target: optional(sym()) })),
    }),
  }
}

export const sessions = (manapack, position, makeState) =>
  Object.fromEntries(
    Object.entries(schemas(manapack, position)).map(([type, schema]) => {
      const wire = manapack.channel([[type, schema]])
      return [
        type,
        () => {
          const state = makeState()
          const message = { type, payload: undefined }
          return {
            encode: payload => {
              message.payload = payload
              return wire.encode(message, state)
            },
            decode: data => wire.decode(data, state).payload,
          }
        },
      ]
    }),
  )

// The three ways the benchmark runs manapack: no state, a state per socket, and a state with fixed-point positions
export const variants = {
  stateless: manapack => sessions(manapack, manapack.float, () => null),
  state: manapack => sessions(manapack, manapack.float, manapack.createWireState),
  fixed: manapack => {
    const { snapshot, update } = sessions(manapack, manapack.fixed(512), manapack.createWireState)
    return { snapshot, update }
  },
}
