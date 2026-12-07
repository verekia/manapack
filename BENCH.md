# Benchmark results

<!-- Generated from BENCH.json by bench/benchmd.mjs — do not edit by hand. -->

The same game messages packed by manapack and by 41 other ways to pack them: libraries with a schema,
libraries without one, JSON and the serializer of V8. Every library is given the plain objects a game holds, at the
best settings its documentation names, and returns bytes it does not write over. Before anything is timed, each
of the 256 messages of a sequence is written, read back and compared with the original: a whole number exact, a
fraction to 2 mm. A float is a float32 wherever a library has one.

A size is the average of the 256 messages. A time is the fastest pass over them, each library in a process of its
own, the best of 3 runs. The last three columns say how manapack compares to the library of the row: 🟢 manapack
is smaller or faster, 🔴 manapack is larger or slower, ⚪ within 5% (the run noise of a time).

A library that keeps a state per socket needs its messages read in order on one connection: it is compared with
manapack with its socket state, in a table of its own. Any reader takes a message of the other libraries, in any
order: they are compared with manapack without a state.

- Date: 2026-12-07
- Node: 22.23.5 (V8)
- Bun: 1.4.4 (JavaScriptCore)
- CPU: Intel Xeon Processor @ 2.30GHz, 4 cores

`bun run bench` runs it all again.

## A state update — Node (V8)

What changed in one tick of 50 ms: 14 entities on average, a few fields of each.

Without a state:

| library                              | schema |    size |     write |     read | manapack size    | manapack write    | manapack read    |
| ------------------------------------ | ------ | ------: | --------: | -------: | ---------------- | ----------------- | ---------------- |
| **manapack**                         | yes    |   607 B |   1.20 µs |  0.70 µs |                  |                   |                  |
| @hpx7/delta-pack                     | yes    |   591 B |   3.23 µs |  2.43 µs | ⚪ even          | 🟢 2.70x faster   | 🟢 3.47x faster  |
| @timeleap/sia                        | yes    |   595 B |   1.66 µs |  1.01 µs | ⚪ even          | 🟢 1.39x faster   | 🟢 1.45x faster  |
| restructure                          | yes    |   596 B |  38.87 µs | 20.54 µs | ⚪ even          | 🟢 32.42x faster  | 🟢 29.38x faster |
| schemapack                           | yes    |   659 B |   2.97 µs |  1.46 µs | 🟢 1.09x smaller | 🟢 2.47x faster   | 🟢 2.08x faster  |
| kiwi-schema                          | yes    |   660 B |   3.57 µs |  2.34 µs | 🟢 1.09x smaller | 🟢 2.98x faster   | 🟢 3.35x faster  |
| @javelin/pack                        | yes    |   673 B |  23.21 µs | 15.03 µs | 🟢 1.11x smaller | 🟢 19.35x faster  | 🟢 21.50x faster |
| @geckos.io/typed-array-buffer-schema | yes    |   679 B |  54.84 µs | 57.23 µs | 🟢 1.12x smaller | 🟢 45.73x faster  | 🟢 81.89x faster |
| @bufbuild/protobuf                   | yes    |   691 B |   8.72 µs |  5.25 µs | 🟢 1.14x smaller | 🟢 7.28x faster   | 🟢 7.52x faster  |
| pbf                                  | yes    |   691 B |   2.80 µs |  1.46 µs | 🟢 1.14x smaller | 🟢 2.34x faster   | 🟢 2.08x faster  |
| protobufjs                           | yes    |   691 B |   4.03 µs |  2.27 µs | 🟢 1.14x smaller | 🟢 3.36x faster   | 🟢 3.25x faster  |
| avsc                                 | yes    |   692 B |   3.45 µs |  2.02 µs | 🟢 1.14x smaller | 🟢 2.88x faster   | 🟢 2.89x faster  |
| packcat                              | yes    |   692 B |   4.24 µs |  1.75 µs | 🟢 1.14x smaller | 🟢 3.53x faster   | 🟢 2.50x faster  |
| sirdez                               | yes    |   692 B |   1.76 µs |  0.79 µs | 🟢 1.14x smaller | 🟢 1.46x faster   | 🟢 1.14x faster  |
| tinybuf                              | yes    |   692 B |   7.34 µs |  2.12 µs | 🟢 1.14x smaller | 🟢 6.12x faster   | 🟢 3.03x faster  |
| @bare-ts/lib                         | yes    |   693 B |   3.12 µs |  2.44 µs | 🟢 1.14x smaller | 🟢 2.60x faster   | 🟢 3.49x faster  |
| @apache-fory/core                    | yes    |   698 B |   2.41 µs |  1.54 µs | 🟢 1.15x smaller | 🟢 2.01x faster   | 🟢 2.21x faster  |
| typed-binary                         | yes    |   698 B |   7.38 µs | 10.24 µs | 🟢 1.15x smaller | 🟢 6.15x faster   | 🟢 14.65x faster |
| seqproto                             | yes    |   699 B |   2.23 µs |  0.86 µs | 🟢 1.15x smaller | 🟢 1.86x faster   | 🟢 1.23x faster  |
| superbuffer                          | yes    |   701 B |  26.23 µs | 18.49 µs | 🟢 1.16x smaller | 🟢 21.88x faster  | 🟢 26.46x faster |
| @zorsh/zorsh                         | yes    |   741 B |  12.29 µs |  6.06 µs | 🟢 1.22x smaller | 🟢 10.25x faster  | 🟢 8.67x faster  |
| borsh                                | yes    |   741 B |  27.88 µs | 30.18 µs | 🟢 1.22x smaller | 🟢 23.25x faster  | 🟢 43.18x faster |
| bebop                                | yes    |   783 B |   3.26 µs |  1.92 µs | 🟢 1.29x smaller | 🟢 2.72x faster   | 🟢 2.74x faster  |
| cbor2                                | no     |   924 B | 942.81 µs | 57.01 µs | 🟢 1.52x smaller | 🟢 786.28x faster | 🟢 81.58x faster |
| cborg                                | no     |   924 B |  18.23 µs | 10.57 µs | 🟢 1.52x smaller | 🟢 15.20x faster  | 🟢 15.13x faster |
| cbor-x                               | no     |   924 B |   4.10 µs |  4.58 µs | 🟢 1.52x smaller | 🟢 3.42x faster   | 🟢 6.55x faster  |
| @msgpack/msgpack                     | no     |   924 B |   5.22 µs |  5.07 µs | 🟢 1.52x smaller | 🟢 4.35x faster   | 🟢 7.26x faster  |
| msgpackr                             | no     |   924 B |   3.72 µs |  4.36 µs | 🟢 1.52x smaller | 🟢 3.11x faster   | 🟢 6.23x faster  |
| @jsonjoy.com/json-pack (CBOR)        | no     |   943 B |   3.22 µs |  4.11 µs | 🟢 1.55x smaller | 🟢 2.69x faster   | 🟢 5.88x faster  |
| js-binary                            | yes    |   948 B |   8.27 µs |  2.06 µs | 🟢 1.56x smaller | 🟢 6.89x faster   | 🟢 2.95x faster  |
| lib0                                 | no     |   962 B |  10.45 µs | 11.76 µs | 🟢 1.59x smaller | 🟢 8.71x faster   | 🟢 16.82x faster |
| flatbuffers (object API)             | yes    |   983 B |   7.92 µs |  2.85 µs | 🟢 1.62x smaller | 🟢 6.60x faster   | 🟢 4.07x faster  |
| flatbuffers (read in place)          | yes    |   983 B |   8.64 µs |  2.56 µs | 🟢 1.62x smaller | 🟢 7.21x faster   | 🟢 3.66x faster  |
| msgpack-lite                         | no     | 1,160 B |   7.26 µs | 21.72 µs | 🟢 1.91x smaller | 🟢 6.06x faster   | 🟢 31.07x faster |
| notepack.io                          | no     | 1,160 B |   8.28 µs |  4.70 µs | 🟢 1.91x smaller | 🟢 6.90x faster   | 🟢 6.72x faster  |
| @jsonjoy.com/json-pack (MessagePack) | no     | 1,175 B |   2.98 µs |  4.07 µs | 🟢 1.94x smaller | 🟢 2.48x faster   | 🟢 5.83x faster  |
| node:v8 serialize                    | no     | 1,341 B |   2.73 µs |  4.30 µs | 🟢 2.21x smaller | 🟢 2.27x faster   | 🟢 6.15x faster  |
| bson                                 | no     | 1,385 B |   6.59 µs |  5.98 µs | 🟢 2.28x smaller | 🟢 5.49x faster   | 🟢 8.56x faster  |
| JSON                                 | no     | 1,971 B |  10.69 µs |  6.77 µs | 🟢 3.25x smaller | 🟢 8.91x faster   | 🟢 9.68x faster  |

With a state per socket:

| library                                            | schema |  size |   write |    read | manapack size    | manapack write  | manapack read    |
| -------------------------------------------------- | ------ | ----: | ------: | ------: | ---------------- | --------------- | ---------------- |
| **manapack (socket state)**                        | yes    | 305 B | 1.14 µs | 0.40 µs |                  |                 |                  |
| **manapack (socket state, fixed-point positions)** | yes    | 278 B | 1.26 µs | 0.41 µs |                  |                 |                  |
| @colyseus/schema                                   | yes    | 356 B | 4.97 µs | 6.76 µs | 🟢 1.17x smaller | 🟢 4.37x faster | 🟢 16.91x faster |
| msgpackr (records, float32)                        | no     | 650 B | 4.31 µs | 1.64 µs | 🟢 2.13x smaller | 🟢 3.79x faster | 🟢 4.10x faster  |
| cbor-x (records, float32)                          | no     | 695 B | 4.92 µs | 1.80 µs | 🟢 2.28x smaller | 🟢 4.32x faster | 🟢 4.50x faster  |

## A state update — Bun (JavaScriptCore)

What changed in one tick of 50 ms: 14 entities on average, a few fields of each.

Without a state:

| library                              | schema |    size |     write |     read | manapack size    | manapack write    | manapack read    |
| ------------------------------------ | ------ | ------: | --------: | -------: | ---------------- | ----------------- | ---------------- |
| **manapack**                         | yes    |   607 B |   0.77 µs |  0.51 µs |                  |                   |                  |
| @hpx7/delta-pack                     | yes    |   591 B |   2.83 µs |  2.33 µs | ⚪ even          | 🟢 3.70x faster   | 🟢 4.57x faster  |
| @timeleap/sia                        | yes    |   595 B |   0.91 µs |  1.48 µs | ⚪ even          | 🟢 1.19x faster   | 🟢 2.90x faster  |
| restructure                          | yes    |   596 B |  15.06 µs | 10.25 µs | ⚪ even          | 🟢 19.69x faster  | 🟢 20.10x faster |
| schemapack                           | yes    |   659 B |   2.42 µs |  0.82 µs | 🟢 1.09x smaller | 🟢 3.16x faster   | 🟢 1.60x faster  |
| kiwi-schema                          | yes    |   660 B |   2.64 µs |  1.86 µs | 🟢 1.09x smaller | 🟢 3.44x faster   | 🟢 3.65x faster  |
| @javelin/pack                        | yes    |   673 B |   7.88 µs |  5.27 µs | 🟢 1.11x smaller | 🟢 10.30x faster  | 🟢 10.33x faster |
| @geckos.io/typed-array-buffer-schema | yes    |   679 B |  45.30 µs | 35.02 µs | 🟢 1.12x smaller | 🟢 59.21x faster  | 🟢 68.69x faster |
| @bufbuild/protobuf                   | yes    |   691 B |   7.06 µs |  5.06 µs | 🟢 1.14x smaller | 🟢 9.23x faster   | 🟢 9.92x faster  |
| pbf                                  | yes    |   691 B |   1.58 µs |  1.55 µs | 🟢 1.14x smaller | 🟢 2.07x faster   | 🟢 3.04x faster  |
| protobufjs                           | yes    |   691 B |   2.87 µs |  2.27 µs | 🟢 1.14x smaller | 🟢 3.76x faster   | 🟢 4.45x faster  |
| avsc                                 | yes    |   692 B |   3.09 µs |  3.12 µs | 🟢 1.14x smaller | 🟢 4.04x faster   | 🟢 6.12x faster  |
| packcat                              | yes    |   692 B |   3.19 µs |  1.64 µs | 🟢 1.14x smaller | 🟢 4.17x faster   | 🟢 3.22x faster  |
| sirdez                               | yes    |   692 B |   1.08 µs |  0.93 µs | 🟢 1.14x smaller | 🟢 1.41x faster   | 🟢 1.82x faster  |
| tinybuf                              | yes    |   692 B |   3.14 µs |  2.19 µs | 🟢 1.14x smaller | 🟢 4.11x faster   | 🟢 4.29x faster  |
| @bare-ts/lib                         | yes    |   693 B |   2.40 µs |  1.45 µs | 🟢 1.14x smaller | 🟢 3.14x faster   | 🟢 2.85x faster  |
| @apache-fory/core                    | yes    |   698 B |   1.50 µs |  0.92 µs | 🟢 1.15x smaller | 🟢 1.96x faster   | 🟢 1.80x faster  |
| typed-binary                         | yes    |   698 B |   6.40 µs |  8.06 µs | 🟢 1.15x smaller | 🟢 8.36x faster   | 🟢 15.81x faster |
| seqproto                             | yes    |   699 B |   1.59 µs |  1.41 µs | 🟢 1.15x smaller | 🟢 2.08x faster   | 🟢 2.76x faster  |
| superbuffer                          | yes    |   701 B |  15.37 µs | 15.33 µs | 🟢 1.16x smaller | 🟢 20.09x faster  | 🟢 30.06x faster |
| @zorsh/zorsh                         | yes    |   741 B |  10.24 µs | 10.50 µs | 🟢 1.22x smaller | 🟢 13.39x faster  | 🟢 20.58x faster |
| borsh                                | yes    |   741 B |  16.95 µs | 21.93 µs | 🟢 1.22x smaller | 🟢 22.15x faster  | 🟢 43.01x faster |
| bebop                                | yes    |   783 B |   2.20 µs |  1.44 µs | 🟢 1.29x smaller | 🟢 2.88x faster   | 🟢 2.83x faster  |
| cbor2                                | no     |   924 B | 289.32 µs | 41.70 µs | 🟢 1.52x smaller | 🟢 378.13x faster | 🟢 81.79x faster |
| cborg                                | no     |   924 B |  14.67 µs | 14.61 µs | 🟢 1.52x smaller | 🟢 19.17x faster  | 🟢 28.65x faster |
| cbor-x                               | no     |   924 B |   3.13 µs |  4.51 µs | 🟢 1.52x smaller | 🟢 4.09x faster   | 🟢 8.84x faster  |
| @msgpack/msgpack                     | no     |   924 B |   4.58 µs |  5.23 µs | 🟢 1.52x smaller | 🟢 5.99x faster   | 🟢 10.25x faster |
| msgpackr                             | no     |   924 B |   3.84 µs |  4.12 µs | 🟢 1.52x smaller | 🟢 5.02x faster   | 🟢 8.07x faster  |
| @jsonjoy.com/json-pack (CBOR)        | no     |   943 B |   2.75 µs |  3.90 µs | 🟢 1.55x smaller | 🟢 3.60x faster   | 🟢 7.65x faster  |
| js-binary                            | yes    |   948 B |   4.35 µs |  2.63 µs | 🟢 1.56x smaller | 🟢 5.69x faster   | 🟢 5.16x faster  |
| lib0                                 | no     |   962 B |   8.57 µs | 13.77 µs | 🟢 1.59x smaller | 🟢 11.21x faster  | 🟢 27.01x faster |
| flatbuffers (object API)             | yes    |   983 B |   4.19 µs |  2.22 µs | 🟢 1.62x smaller | 🟢 5.47x faster   | 🟢 4.36x faster  |
| flatbuffers (read in place)          | yes    |   983 B |   4.06 µs |  1.79 µs | 🟢 1.62x smaller | 🟢 5.30x faster   | 🟢 3.52x faster  |
| msgpack-lite                         | no     | 1,160 B |   6.33 µs | 11.58 µs | 🟢 1.91x smaller | 🟢 8.28x faster   | 🟢 22.71x faster |
| notepack.io                          | no     | 1,160 B |   7.38 µs |  2.64 µs | 🟢 1.91x smaller | 🟢 9.64x faster   | 🟢 5.18x faster  |
| @jsonjoy.com/json-pack (MessagePack) | no     | 1,175 B |   3.23 µs |  3.62 µs | 🟢 1.94x smaller | 🟢 4.22x faster   | 🟢 7.10x faster  |
| bson                                 | no     | 1,385 B |   6.50 µs | 10.53 µs | 🟢 2.28x smaller | 🟢 8.49x faster   | 🟢 20.65x faster |
| node:v8 serialize                    | no     | 1,593 B |  12.06 µs |  3.59 µs | 🟢 2.63x smaller | 🟢 15.76x faster  | 🟢 7.03x faster  |
| JSON                                 | no     | 1,971 B |   4.76 µs |  3.19 µs | 🟢 3.25x smaller | 🟢 6.22x faster   | 🟢 6.26x faster  |

With a state per socket:

| library                                            | schema |  size |   write |    read | manapack size    | manapack write  | manapack read    |
| -------------------------------------------------- | ------ | ----: | ------: | ------: | ---------------- | --------------- | ---------------- |
| **manapack (socket state)**                        | yes    | 305 B | 0.69 µs | 0.35 µs |                  |                 |                  |
| **manapack (socket state, fixed-point positions)** | yes    | 278 B | 0.71 µs | 0.36 µs |                  |                 |                  |
| @colyseus/schema                                   | yes    | 356 B | 4.08 µs | 6.23 µs | 🟢 1.17x smaller | 🟢 5.96x faster | 🟢 17.96x faster |
| msgpackr (records, float32)                        | no     | 650 B | 3.89 µs | 3.74 µs | 🟢 2.13x smaller | 🟢 5.67x faster | 🟢 10.79x faster |
| cbor-x (records, float32)                          | no     | 695 B | 3.10 µs | 3.43 µs | 🟢 2.28x smaller | 🟢 4.53x faster | 🟢 9.88x faster  |

## A snapshot — Node (V8)

Everything about 32 entities: what a client is sent when it joins.

Without a state:

| library                              | schema |    size |      write |      read | manapack size    | manapack write     | manapack read     |
| ------------------------------------ | ------ | ------: | ---------: | --------: | ---------------- | ------------------ | ----------------- |
| **manapack**                         | yes    | 1,660 B |    2.04 µs |   1.77 µs |                  |                    |                   |
| @hpx7/delta-pack                     | yes    | 1,581 B |    9.86 µs |   6.58 µs | ⚪ even          | 🟢 4.85x faster    | 🟢 3.71x faster   |
| kiwi-schema                          | yes    | 1,627 B |    7.66 µs |   7.95 µs | ⚪ even          | 🟢 3.77x faster    | 🟢 4.48x faster   |
| packcat                              | yes    | 1,629 B |    7.75 µs |   4.42 µs | ⚪ even          | 🟢 3.81x faster    | 🟢 2.49x faster   |
| schemapack                           | yes    | 1,629 B |    6.13 µs |   3.54 µs | ⚪ even          | 🟢 3.01x faster    | 🟢 2.00x faster   |
| sirdez                               | yes    | 1,629 B |    2.59 µs |   2.16 µs | ⚪ even          | 🟢 1.27x faster    | 🟢 1.22x faster   |
| tinybuf                              | yes    | 1,629 B |   31.54 µs |   6.80 µs | ⚪ even          | 🟢 15.50x faster   | 🟢 3.83x faster   |
| avsc                                 | yes    | 1,634 B |    8.19 µs |   3.35 µs | ⚪ even          | 🟢 4.03x faster    | 🟢 1.89x faster   |
| @bare-ts/lib                         | yes    | 1,635 B |    6.99 µs |   6.87 µs | ⚪ even          | 🟢 3.44x faster    | 🟢 3.87x faster   |
| @timeleap/sia                        | yes    | 1,637 B |    3.21 µs |   2.78 µs | ⚪ even          | 🟢 1.58x faster    | 🟢 1.56x faster   |
| restructure                          | yes    | 1,638 B |  110.23 µs |  55.96 µs | ⚪ even          | 🟢 54.16x faster   | 🟢 31.54x faster  |
| typed-binary                         | yes    | 1,640 B |   11.67 µs |  19.78 µs | ⚪ even          | 🟢 5.73x faster    | 🟢 11.15x faster  |
| @apache-fory/core                    | yes    | 1,642 B |    2.84 µs |   2.78 µs | ⚪ even          | 🟢 1.39x faster    | 🟢 1.57x faster   |
| superbuffer                          | yes    | 1,704 B |   66.98 µs |  38.68 µs | ⚪ even          | 🟢 32.91x faster   | 🟢 21.80x faster  |
| @javelin/pack                        | yes    | 1,708 B |   55.21 µs |  41.69 µs | ⚪ even          | 🟢 27.12x faster   | 🟢 23.50x faster  |
| @geckos.io/typed-array-buffer-schema | yes    | 1,714 B |  124.36 µs | 116.69 µs | ⚪ even          | 🟢 61.10x faster   | 🟢 65.77x faster  |
| @zorsh/zorsh                         | yes    | 1,832 B |   56.89 µs |  17.62 µs | 🟢 1.10x smaller | 🟢 27.95x faster   | 🟢 9.93x faster   |
| bebop                                | yes    | 1,832 B |    6.08 µs |   5.68 µs | 🟢 1.10x smaller | 🟢 2.99x faster    | 🟢 3.20x faster   |
| borsh                                | yes    | 1,832 B |   60.88 µs |  85.61 µs | 🟢 1.10x smaller | 🟢 29.91x faster   | 🟢 48.25x faster  |
| js-binary                            | yes    | 2,013 B |   23.64 µs |   5.41 µs | 🟢 1.21x smaller | 🟢 11.62x faster   | 🟢 3.05x faster   |
| @bufbuild/protobuf                   | yes    | 2,024 B |   22.52 µs |  20.72 µs | 🟢 1.22x smaller | 🟢 11.07x faster   | 🟢 11.68x faster  |
| pbf                                  | yes    | 2,024 B |    6.65 µs |   6.80 µs | 🟢 1.22x smaller | 🟢 3.27x faster    | 🟢 3.83x faster   |
| protobufjs                           | yes    | 2,024 B |    9.69 µs |   7.29 µs | 🟢 1.22x smaller | 🟢 4.76x faster    | 🟢 4.11x faster   |
| seqproto                             | yes    | 2,355 B |    3.46 µs |   3.38 µs | 🟢 1.42x smaller | 🟢 1.70x faster    | 🟢 1.90x faster   |
| flatbuffers (object API)             | yes    | 2,693 B |   46.17 µs |   8.76 µs | 🟢 1.62x smaller | 🟢 22.69x faster   | 🟢 4.94x faster   |
| flatbuffers (read in place)          | yes    | 2,693 B |   35.23 µs |   8.41 µs | 🟢 1.62x smaller | 🟢 17.31x faster   | 🟢 4.74x faster   |
| @msgpack/msgpack                     | no     | 3,783 B |   23.21 µs |  20.65 µs | 🟢 2.28x smaller | 🟢 11.40x faster   | 🟢 11.64x faster  |
| msgpackr                             | no     | 3,783 B |   15.50 µs |  18.14 µs | 🟢 2.28x smaller | 🟢 7.61x faster    | 🟢 10.22x faster  |
| cbor2                                | no     | 3,806 B | 3685.85 µs | 210.73 µs | 🟢 2.29x smaller | 🟢 1810.97x faster | 🟢 118.77x faster |
| cborg                                | no     | 3,806 B |   52.92 µs |  45.39 µs | 🟢 2.29x smaller | 🟢 26.00x faster   | 🟢 25.58x faster  |
| cbor-x                               | no     | 3,807 B |   15.28 µs |  20.11 µs | 🟢 2.29x smaller | 🟢 7.51x faster    | 🟢 11.34x faster  |
| @jsonjoy.com/json-pack (CBOR)        | no     | 3,951 B |   13.96 µs |  16.18 µs | 🟢 2.38x smaller | 🟢 6.86x faster    | 🟢 9.12x faster   |
| lib0                                 | no     | 3,966 B |   36.30 µs |  45.01 µs | 🟢 2.39x smaller | 🟢 17.83x faster   | 🟢 25.37x faster  |
| msgpack-lite                         | no     | 4,167 B |   31.74 µs |  79.37 µs | 🟢 2.51x smaller | 🟢 15.60x faster   | 🟢 44.73x faster  |
| notepack.io                          | no     | 4,167 B |   33.84 µs |  25.04 µs | 🟢 2.51x smaller | 🟢 16.63x faster   | 🟢 14.11x faster  |
| @jsonjoy.com/json-pack (MessagePack) | no     | 4,260 B |   13.45 µs |  15.34 µs | 🟢 2.57x smaller | 🟢 6.61x faster    | 🟢 8.64x faster   |
| node:v8 serialize                    | no     | 4,742 B |    8.16 µs |  11.34 µs | 🟢 2.86x smaller | 🟢 4.01x faster    | 🟢 6.39x faster   |
| bson                                 | no     | 5,277 B |   22.66 µs |  29.95 µs | 🟢 3.18x smaller | 🟢 11.13x faster   | 🟢 16.88x faster  |
| JSON                                 | no     | 6,367 B |   22.77 µs |  15.37 µs | 🟢 3.84x smaller | 🟢 11.19x faster   | 🟢 8.66x faster   |

With a state per socket:

| library                                            | schema |    size |    write |     read | manapack size    | manapack write   | manapack read    |
| -------------------------------------------------- | ------ | ------: | -------: | -------: | ---------------- | ---------------- | ---------------- |
| **manapack (socket state)**                        | yes    |   992 B |  1.44 µs |  1.06 µs |                  |                  |                  |
| **manapack (socket state, fixed-point positions)** | yes    |   923 B |  1.54 µs |  1.09 µs |                  |                  |                  |
| msgpackr (records, float32)                        | no     | 2,018 B | 10.17 µs |  4.29 µs | 🟢 2.03x smaller | 🟢 7.06x faster  | 🟢 4.06x faster  |
| cbor-x (records, float32)                          | no     | 2,135 B | 10.78 µs |  4.89 µs | 🟢 2.15x smaller | 🟢 7.49x faster  | 🟢 4.63x faster  |
| @colyseus/schema                                   | yes    | 2,153 B | 24.86 µs | 58.15 µs | 🟢 2.17x smaller | 🟢 17.27x faster | 🟢 55.04x faster |

## A snapshot — Bun (JavaScriptCore)

Everything about 32 entities: what a client is sent when it joins.

Without a state:

| library                              | schema |    size |      write |      read | manapack size    | manapack write     | manapack read    |
| ------------------------------------ | ------ | ------: | ---------: | --------: | ---------------- | ------------------ | ---------------- |
| **manapack**                         | yes    | 1,660 B |    1.08 µs |   2.12 µs |                  |                    |                  |
| @hpx7/delta-pack                     | yes    | 1,581 B |    9.30 µs |   7.58 µs | ⚪ even          | 🟢 8.61x faster    | 🟢 3.58x faster  |
| kiwi-schema                          | yes    | 1,627 B |    5.66 µs |   5.76 µs | ⚪ even          | 🟢 5.24x faster    | 🟢 2.72x faster  |
| packcat                              | yes    | 1,629 B |    6.83 µs |   5.65 µs | ⚪ even          | 🟢 6.32x faster    | 🟢 2.67x faster  |
| schemapack                           | yes    | 1,629 B |    7.26 µs |   3.49 µs | ⚪ even          | 🟢 6.72x faster    | 🟢 1.65x faster  |
| sirdez                               | yes    | 1,629 B |    2.09 µs |   3.05 µs | ⚪ even          | 🟢 1.93x faster    | 🟢 1.44x faster  |
| tinybuf                              | yes    | 1,629 B |   14.84 µs |  13.98 µs | ⚪ even          | 🟢 13.73x faster   | 🟢 6.61x faster  |
| avsc                                 | yes    | 1,634 B |    5.68 µs |   4.60 µs | ⚪ even          | 🟢 5.26x faster    | 🟢 2.17x faster  |
| @bare-ts/lib                         | yes    | 1,635 B |    5.43 µs |   5.33 µs | ⚪ even          | 🟢 5.03x faster    | 🟢 2.52x faster  |
| @timeleap/sia                        | yes    | 1,637 B |    1.74 µs |   5.03 µs | ⚪ even          | 🟢 1.61x faster    | 🟢 2.38x faster  |
| restructure                          | yes    | 1,638 B |   30.16 µs |  30.67 µs | ⚪ even          | 🟢 27.92x faster   | 🟢 14.49x faster |
| typed-binary                         | yes    | 1,640 B |   21.61 µs |  25.55 µs | ⚪ even          | 🟢 20.00x faster   | 🟢 12.07x faster |
| @apache-fory/core                    | yes    | 1,642 B |    2.21 µs |   3.67 µs | ⚪ even          | 🟢 2.05x faster    | 🟢 1.73x faster  |
| superbuffer                          | yes    | 1,704 B |   30.00 µs |  31.49 µs | ⚪ even          | 🟢 27.77x faster   | 🟢 14.88x faster |
| @javelin/pack                        | yes    | 1,708 B |   19.43 µs |  19.93 µs | ⚪ even          | 🟢 17.99x faster   | 🟢 9.41x faster  |
| @geckos.io/typed-array-buffer-schema | yes    | 1,714 B |  121.91 µs | 100.21 µs | ⚪ even          | 🟢 112.85x faster  | 🟢 47.34x faster |
| @zorsh/zorsh                         | yes    | 1,832 B |   27.76 µs |  33.14 µs | 🟢 1.10x smaller | 🟢 25.69x faster   | 🟢 15.66x faster |
| bebop                                | yes    | 1,832 B |    4.28 µs |   5.42 µs | 🟢 1.10x smaller | 🟢 3.96x faster    | 🟢 2.56x faster  |
| borsh                                | yes    | 1,832 B |   52.09 µs |  66.66 µs | 🟢 1.10x smaller | 🟢 48.22x faster   | 🟢 31.49x faster |
| js-binary                            | yes    | 2,013 B |   16.36 µs |   9.57 µs | 🟢 1.21x smaller | 🟢 15.15x faster   | 🟢 4.52x faster  |
| @bufbuild/protobuf                   | yes    | 2,024 B |   18.59 µs |  21.04 µs | 🟢 1.22x smaller | 🟢 17.21x faster   | 🟢 9.94x faster  |
| pbf                                  | yes    | 2,024 B |    3.70 µs |   6.62 µs | 🟢 1.22x smaller | 🟢 3.43x faster    | 🟢 3.13x faster  |
| protobufjs                           | yes    | 2,024 B |    6.40 µs |   7.21 µs | 🟢 1.22x smaller | 🟢 5.93x faster    | 🟢 3.40x faster  |
| seqproto                             | yes    | 2,355 B |    3.14 µs |   5.16 µs | 🟢 1.42x smaller | 🟢 2.91x faster    | 🟢 2.44x faster  |
| flatbuffers (object API)             | yes    | 2,693 B |   13.03 µs |   7.23 µs | 🟢 1.62x smaller | 🟢 12.07x faster   | 🟢 3.42x faster  |
| flatbuffers (read in place)          | yes    | 2,693 B |   12.86 µs |   6.18 µs | 🟢 1.62x smaller | 🟢 11.90x faster   | 🟢 2.92x faster  |
| @msgpack/msgpack                     | no     | 3,783 B |   15.48 µs |  29.36 µs | 🟢 2.28x smaller | 🟢 14.33x faster   | 🟢 13.87x faster |
| msgpackr                             | no     | 3,783 B |   12.88 µs |  24.74 µs | 🟢 2.28x smaller | 🟢 11.92x faster   | 🟢 11.69x faster |
| cbor2                                | no     | 3,806 B | 1386.76 µs | 188.28 µs | 🟢 2.29x smaller | 🟢 1283.70x faster | 🟢 88.94x faster |
| cborg                                | no     | 3,806 B |   48.27 µs |  71.57 µs | 🟢 2.29x smaller | 🟢 44.69x faster   | 🟢 33.81x faster |
| cbor-x                               | no     | 3,807 B |   11.30 µs |  26.62 µs | 🟢 2.29x smaller | 🟢 10.46x faster   | 🟢 12.57x faster |
| @jsonjoy.com/json-pack (CBOR)        | no     | 3,951 B |   12.79 µs |  17.09 µs | 🟢 2.38x smaller | 🟢 11.84x faster   | 🟢 8.07x faster  |
| lib0                                 | no     | 3,966 B |   31.82 µs |  60.28 µs | 🟢 2.39x smaller | 🟢 29.45x faster   | 🟢 28.48x faster |
| msgpack-lite                         | no     | 4,167 B |   28.05 µs |  45.01 µs | 🟢 2.51x smaller | 🟢 25.97x faster   | 🟢 21.26x faster |
| notepack.io                          | no     | 4,167 B |   35.41 µs |  15.39 µs | 🟢 2.51x smaller | 🟢 32.77x faster   | 🟢 7.27x faster  |
| @jsonjoy.com/json-pack (MessagePack) | no     | 4,260 B |   13.18 µs |  16.06 µs | 🟢 2.57x smaller | 🟢 12.20x faster   | 🟢 7.59x faster  |
| node:v8 serialize                    | no     | 5,078 B |   41.74 µs |  11.91 µs | 🟢 3.06x smaller | 🟢 38.64x faster   | 🟢 5.63x faster  |
| bson                                 | no     | 5,277 B |   22.39 µs |  68.74 µs | 🟢 3.18x smaller | 🟢 20.73x faster   | 🟢 32.47x faster |
| JSON                                 | no     | 6,367 B |   10.46 µs |  10.07 µs | 🟢 3.84x smaller | 🟢 9.69x faster    | 🟢 4.76x faster  |

With a state per socket:

| library                                            | schema |    size |    write |     read | manapack size    | manapack write   | manapack read    |
| -------------------------------------------------- | ------ | ------: | -------: | -------: | ---------------- | ---------------- | ---------------- |
| **manapack (socket state)**                        | yes    |   992 B |  0.76 µs |  1.52 µs |                  |                  |                  |
| **manapack (socket state, fixed-point positions)** | yes    |   923 B |  0.87 µs |  1.53 µs |                  |                  |                  |
| msgpackr (records, float32)                        | no     | 2,018 B | 10.94 µs |  5.68 µs | 🟢 2.03x smaller | 🟢 14.40x faster | 🟢 3.74x faster  |
| cbor-x (records, float32)                          | no     | 2,135 B |  9.30 µs |  6.25 µs | 🟢 2.15x smaller | 🟢 12.24x faster | 🟢 4.11x faster  |
| @colyseus/schema                                   | yes    | 2,153 B | 28.13 µs | 52.30 µs | 🟢 2.17x smaller | 🟢 37.03x faster | 🟢 34.43x faster |

## A client input — Node (V8)

What a client sends 20 times a second: its pose and the abilities it used.

Without a state:

| library                              | schema |  size |    write |     read | manapack size    | manapack write    | manapack read     |
| ------------------------------------ | ------ | ----: | -------: | -------: | ---------------- | ----------------- | ----------------- |
| **manapack**                         | yes    |  49 B |  0.15 µs |  0.07 µs |                  |                   |                   |
| avsc                                 | yes    |  47 B |  0.16 µs |  0.14 µs | ⚪ even          | 🟢 1.08x faster   | 🟢 1.97x faster   |
| @hpx7/delta-pack                     | yes    |  47 B |  0.19 µs |  0.19 µs | ⚪ even          | 🟢 1.31x faster   | 🟢 2.60x faster   |
| kiwi-schema                          | yes    |  47 B |  0.58 µs |  0.22 µs | ⚪ even          | 🟢 3.94x faster   | 🟢 3.00x faster   |
| @bare-ts/lib                         | yes    |  48 B |  0.52 µs |  0.17 µs | ⚪ even          | 🟢 3.54x faster   | 🟢 2.34x faster   |
| packcat                              | yes    |  48 B |  0.34 µs |  0.14 µs | ⚪ even          | 🟢 2.27x faster   | 🟢 1.94x faster   |
| sirdez                               | yes    |  48 B |  0.15 µs |  0.08 µs | ⚪ even          | ⚪ even           | 🟢 1.09x faster   |
| tinybuf                              | yes    |  48 B |  0.74 µs |  0.25 µs | ⚪ even          | 🟢 5.02x faster   | 🟢 3.43x faster   |
| schemapack                           | yes    |  49 B |  0.20 µs |  0.14 µs | ⚪ even          | 🟢 1.37x faster   | 🟢 1.88x faster   |
| @timeleap/sia                        | yes    |  50 B |  0.16 µs |  0.10 µs | ⚪ even          | 🟢 1.06x faster   | 🟢 1.40x faster   |
| restructure                          | yes    |  50 B |  2.64 µs |  2.37 µs | ⚪ even          | 🟢 17.84x faster  | 🟢 32.79x faster  |
| @apache-fory/core                    | yes    |  52 B |  0.17 µs |  0.18 µs | ⚪ even          | 🟢 1.18x faster   | 🟢 2.50x faster   |
| typed-binary                         | yes    |  53 B |  0.41 µs |  1.13 µs | 🟢 1.08x smaller | 🟢 2.76x faster   | 🟢 15.60x faster  |
| @bufbuild/protobuf                   | yes    |  55 B |  1.09 µs |  0.58 µs | 🟢 1.11x smaller | 🟢 7.38x faster   | 🟢 7.95x faster   |
| pbf                                  | yes    |  55 B |  0.32 µs |  0.18 µs | 🟢 1.11x smaller | 🟢 2.13x faster   | 🟢 2.54x faster   |
| protobufjs                           | yes    |  55 B |  0.28 µs |  0.21 µs | 🟢 1.11x smaller | 🟢 1.88x faster   | 🟢 2.94x faster   |
| @javelin/pack                        | yes    |  55 B |  1.70 µs |  1.18 µs | 🟢 1.11x smaller | 🟢 11.46x faster  | 🟢 16.29x faster  |
| superbuffer                          | yes    |  56 B |  2.15 µs |  1.49 µs | 🟢 1.13x smaller | 🟢 14.52x faster  | 🟢 20.61x faster  |
| @zorsh/zorsh                         | yes    |  59 B |  1.39 µs |  0.55 µs | 🟢 1.20x smaller | 🟢 9.38x faster   | 🟢 7.55x faster   |
| borsh                                | yes    |  59 B |  2.12 µs |  3.19 µs | 🟢 1.20x smaller | 🟢 14.31x faster  | 🟢 44.07x faster  |
| @geckos.io/typed-array-buffer-schema | yes    |  61 B |  5.79 µs | 19.16 µs | 🟢 1.24x smaller | 🟢 39.08x faster  | 🟢 264.61x faster |
| bebop                                | yes    |  62 B |  0.21 µs |  0.18 µs | 🟢 1.26x smaller | 🟢 1.41x faster   | 🟢 2.53x faster   |
| seqproto                             | yes    |  65 B |  0.37 µs |  0.11 µs | 🟢 1.32x smaller | 🟢 2.52x faster   | 🟢 1.56x faster   |
| js-binary                            | yes    |  68 B |  0.64 µs |  0.18 µs | 🟢 1.39x smaller | 🟢 4.33x faster   | 🟢 2.52x faster   |
| @msgpack/msgpack                     | no     |  96 B |  0.78 µs |  0.56 µs | 🟢 1.95x smaller | 🟢 5.25x faster   | 🟢 7.69x faster   |
| cbor-x                               | no     |  96 B |  0.43 µs |  0.48 µs | 🟢 1.95x smaller | 🟢 2.90x faster   | 🟢 6.64x faster   |
| cbor2                                | no     |  96 B | 89.42 µs |  6.02 µs | 🟢 1.95x smaller | 🟢 603.76x faster | 🟢 83.15x faster  |
| cborg                                | no     |  96 B |  1.89 µs |  1.12 µs | 🟢 1.95x smaller | 🟢 12.78x faster  | 🟢 15.42x faster  |
| msgpackr                             | no     |  96 B |  0.40 µs |  0.34 µs | 🟢 1.95x smaller | 🟢 2.70x faster   | 🟢 4.76x faster   |
| @jsonjoy.com/json-pack (CBOR)        | no     |  98 B |  0.34 µs |  0.39 µs | 🟢 2.00x smaller | 🟢 2.31x faster   | 🟢 5.45x faster   |
| lib0                                 | no     | 101 B |  1.55 µs |  1.15 µs | 🟢 2.04x smaller | 🟢 10.46x faster  | 🟢 15.85x faster  |
| msgpack-lite                         | no     | 116 B |  1.46 µs |  2.21 µs | 🟢 2.36x smaller | 🟢 9.87x faster   | 🟢 30.53x faster  |
| notepack.io                          | no     | 116 B |  0.78 µs |  0.56 µs | 🟢 2.36x smaller | 🟢 5.28x faster   | 🟢 7.77x faster   |
| @jsonjoy.com/json-pack (MessagePack) | no     | 117 B |  0.29 µs |  0.33 µs | 🟢 2.37x smaller | 🟢 1.98x faster   | 🟢 4.62x faster   |
| flatbuffers (object API)             | yes    | 124 B |  1.78 µs |  0.32 µs | 🟢 2.52x smaller | 🟢 11.99x faster  | 🟢 4.48x faster   |
| flatbuffers (read in place)          | yes    | 124 B |  1.43 µs |  0.31 µs | 🟢 2.52x smaller | 🟢 9.66x faster   | 🟢 4.23x faster   |
| node:v8 serialize                    | no     | 137 B |  0.63 µs |  0.66 µs | 🟢 2.78x smaller | 🟢 4.22x faster   | 🟢 9.17x faster   |
| bson                                 | no     | 140 B |  0.75 µs |  0.68 µs | 🟢 2.85x smaller | 🟢 5.06x faster   | 🟢 9.34x faster   |
| JSON                                 | no     | 197 B |  1.28 µs |  0.66 µs | 🟢 4.01x smaller | 🟢 8.63x faster   | 🟢 9.07x faster   |

With a state per socket:

| library                     | schema | size |   write |    read | manapack size    | manapack write  | manapack read   |
| --------------------------- | ------ | ---: | ------: | ------: | ---------------- | --------------- | --------------- |
| **manapack (socket state)** | yes    | 30 B | 0.10 µs | 0.06 µs |                  |                 |                 |
| msgpackr (records, float32) | no     | 57 B | 0.35 µs | 0.16 µs | 🟢 1.88x smaller | 🟢 3.39x faster | 🟢 2.82x faster |
| cbor-x (records, float32)   | no     | 61 B | 0.39 µs | 0.18 µs | 🟢 2.03x smaller | 🟢 3.81x faster | 🟢 3.14x faster |

## A client input — Bun (JavaScriptCore)

What a client sends 20 times a second: its pose and the abilities it used.

Without a state:

| library                              | schema |  size |    write |    read | manapack size    | manapack write    | manapack read     |
| ------------------------------------ | ------ | ----: | -------: | ------: | ---------------- | ----------------- | ----------------- |
| **manapack**                         | yes    |  49 B |  0.07 µs | 0.05 µs |                  |                   |                   |
| avsc                                 | yes    |  47 B |  0.10 µs | 0.13 µs | ⚪ even          | 🟢 1.42x faster   | 🟢 2.39x faster   |
| @hpx7/delta-pack                     | yes    |  47 B |  0.15 µs | 0.23 µs | ⚪ even          | 🟢 2.02x faster   | 🟢 4.42x faster   |
| kiwi-schema                          | yes    |  47 B |  0.51 µs | 0.37 µs | ⚪ even          | 🟢 7.00x faster   | 🟢 7.02x faster   |
| @bare-ts/lib                         | yes    |  48 B |  0.32 µs | 0.12 µs | ⚪ even          | 🟢 4.39x faster   | 🟢 2.26x faster   |
| packcat                              | yes    |  48 B |  0.24 µs | 0.18 µs | ⚪ even          | 🟢 3.26x faster   | 🟢 3.34x faster   |
| sirdez                               | yes    |  48 B |  0.08 µs | 0.10 µs | ⚪ even          | 🟢 1.08x faster   | 🟢 1.80x faster   |
| tinybuf                              | yes    |  48 B |  0.34 µs | 0.26 µs | ⚪ even          | 🟢 4.61x faster   | 🟢 4.95x faster   |
| schemapack                           | yes    |  49 B |  0.22 µs | 0.09 µs | ⚪ even          | 🟢 2.95x faster   | 🟢 1.74x faster   |
| @timeleap/sia                        | yes    |  50 B |  0.10 µs | 0.12 µs | ⚪ even          | 🟢 1.41x faster   | 🟢 2.33x faster   |
| restructure                          | yes    |  50 B |  0.90 µs | 1.17 µs | ⚪ even          | 🟢 12.32x faster  | 🟢 22.12x faster  |
| @apache-fory/core                    | yes    |  52 B |  0.18 µs | 0.15 µs | ⚪ even          | 🟢 2.43x faster   | 🟢 2.86x faster   |
| typed-binary                         | yes    |  53 B |  0.62 µs | 1.03 µs | 🟢 1.08x smaller | 🟢 8.42x faster   | 🟢 19.45x faster  |
| @bufbuild/protobuf                   | yes    |  55 B |  0.67 µs | 0.49 µs | 🟢 1.11x smaller | 🟢 9.20x faster   | 🟢 9.31x faster   |
| pbf                                  | yes    |  55 B |  0.17 µs | 0.18 µs | 🟢 1.11x smaller | 🟢 2.38x faster   | 🟢 3.48x faster   |
| protobufjs                           | yes    |  55 B |  0.26 µs | 0.15 µs | 🟢 1.11x smaller | 🟢 3.58x faster   | 🟢 2.82x faster   |
| @javelin/pack                        | yes    |  55 B |  0.58 µs | 0.39 µs | 🟢 1.11x smaller | 🟢 7.97x faster   | 🟢 7.37x faster   |
| superbuffer                          | yes    |  56 B |  1.19 µs | 1.19 µs | 🟢 1.13x smaller | 🟢 16.30x faster  | 🟢 22.53x faster  |
| @zorsh/zorsh                         | yes    |  59 B |  1.00 µs | 0.90 µs | 🟢 1.20x smaller | 🟢 13.70x faster  | 🟢 17.04x faster  |
| borsh                                | yes    |  59 B |  1.87 µs | 2.72 µs | 🟢 1.20x smaller | 🟢 25.56x faster  | 🟢 51.37x faster  |
| @geckos.io/typed-array-buffer-schema | yes    |  61 B |  4.76 µs | 6.18 µs | 🟢 1.24x smaller | 🟢 64.92x faster  | 🟢 116.67x faster |
| bebop                                | yes    |  62 B |  0.11 µs | 0.13 µs | 🟢 1.26x smaller | 🟢 1.45x faster   | 🟢 2.42x faster   |
| seqproto                             | yes    |  65 B |  0.15 µs | 0.19 µs | 🟢 1.32x smaller | 🟢 2.05x faster   | 🟢 3.66x faster   |
| js-binary                            | yes    |  68 B |  0.41 µs | 0.14 µs | 🟢 1.39x smaller | 🟢 5.65x faster   | 🟢 2.65x faster   |
| @msgpack/msgpack                     | no     |  96 B |  0.37 µs | 0.52 µs | 🟢 1.95x smaller | 🟢 5.02x faster   | 🟢 9.87x faster   |
| cbor-x                               | no     |  96 B |  0.34 µs | 0.79 µs | 🟢 1.95x smaller | 🟢 4.64x faster   | 🟢 15.00x faster  |
| cbor2                                | no     |  96 B | 28.62 µs | 4.13 µs | 🟢 1.95x smaller | 🟢 390.58x faster | 🟢 77.92x faster  |
| cborg                                | no     |  96 B |  1.31 µs | 1.54 µs | 🟢 1.95x smaller | 🟢 17.84x faster  | 🟢 29.00x faster  |
| msgpackr                             | no     |  96 B |  0.43 µs | 0.40 µs | 🟢 1.95x smaller | 🟢 5.89x faster   | 🟢 7.60x faster   |
| @jsonjoy.com/json-pack (CBOR)        | no     |  98 B |  0.29 µs | 0.36 µs | 🟢 2.00x smaller | 🟢 4.00x faster   | 🟢 6.74x faster   |
| lib0                                 | no     | 101 B |  0.89 µs | 1.40 µs | 🟢 2.04x smaller | 🟢 12.08x faster  | 🟢 26.34x faster  |
| msgpack-lite                         | no     | 116 B |  0.79 µs | 1.16 µs | 🟢 2.36x smaller | 🟢 10.72x faster  | 🟢 21.84x faster  |
| notepack.io                          | no     | 116 B |  0.75 µs | 0.35 µs | 🟢 2.36x smaller | 🟢 10.20x faster  | 🟢 6.58x faster   |
| @jsonjoy.com/json-pack (MessagePack) | no     | 117 B |  0.33 µs | 0.33 µs | 🟢 2.37x smaller | 🟢 4.55x faster   | 🟢 6.23x faster   |
| flatbuffers (object API)             | yes    | 124 B |  0.56 µs | 0.30 µs | 🟢 2.52x smaller | 🟢 7.59x faster   | 🟢 5.71x faster   |
| flatbuffers (read in place)          | yes    | 124 B |  0.56 µs | 0.24 µs | 🟢 2.52x smaller | 🟢 7.60x faster   | 🟢 4.62x faster   |
| bson                                 | no     | 140 B |  0.64 µs | 1.11 µs | 🟢 2.85x smaller | 🟢 8.72x faster   | 🟢 20.99x faster  |
| node:v8 serialize                    | no     | 175 B |  1.44 µs | 0.95 µs | 🟢 3.55x smaller | 🟢 19.62x faster  | 🟢 18.00x faster  |
| JSON                                 | no     | 197 B |  0.40 µs | 0.31 µs | 🟢 4.01x smaller | 🟢 5.41x faster   | 🟢 5.89x faster   |

With a state per socket:

| library                     | schema | size |   write |    read | manapack size    | manapack write  | manapack read   |
| --------------------------- | ------ | ---: | ------: | ------: | ---------------- | --------------- | --------------- |
| **manapack (socket state)** | yes    | 30 B | 0.07 µs | 0.04 µs |                  |                 |                 |
| msgpackr (records, float32) | no     | 57 B | 0.37 µs | 0.29 µs | 🟢 1.88x smaller | 🟢 5.53x faster | 🟢 6.42x faster |
| cbor-x (records, float32)   | no     | 61 B | 0.27 µs | 0.33 µs | 🟢 2.03x smaller | 🟢 4.01x faster | 🟢 7.46x faster |

## Libraries

| library                                        | version        | how it is used                                                                                                                                                                                                                                                                                                                                            |
| ---------------------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| @apache-fory/core                              | 1.7.8          | default config; structs evolving: false (no type meta on the wire); nullable fields; t is varuint64 (BigInt out)                                                                                                                                                                                                                                          |
| @bare-ts/lib                                   | 0.7.0          | BARE, hand-written as bare-ts generates it (safe ints, undefined for none); optional<T> is a bool then T; t is uint                                                                                                                                                                                                                                       |
| @bufbuild/protobuf                             | 2.17.0         | hand-built FileDescriptorProto, no protoc; create() then toBinary; proto3 optional; t is uint64 (BigInt)                                                                                                                                                                                                                                                  |
| @colyseus/schema                               | 5.0.48         | schema() form. snapshot: set 32 entities, encodeAll, read into a fresh state. update: set the changed fields of a map keyed by id, encode, discardChanges: an id travels once and a field set to the value it had is not sent, so the check compares the whole reader state with the messages so far. Enums as uint8, t as uint64, no input (not a state) |
| @geckos.io/typed-array-buffer-schema           | 1.2.1          | Model.toBuffer/fromBuffer; fixed-length strings padded with spaces (id and target 20, name 12, zone and ability 5); no optional fields: a mask and every field; enums as uint8; alive as bool8; t as uint64                                                                                                                                               |
| @hpx7/delta-pack                               | 0.3.1          | interpreter mode: load(schema).encode/decode of whole messages (no SyncSession diffs); optional fields, bools, enums and level are bits; t and the other integers as varints                                                                                                                                                                              |
| @javelin/pack                                  | 1.0.0-alpha.12 | encode/decode on a createModel node; fixed-length string8 padded with zeros (id and target 20, name 12, zone and ability 5); no optional fields: a mask and every field; enums as uint8; t as float64                                                                                                                                                     |
| @jsonjoy.com/json-pack (CBOR)                  | 18.30.0        | reused CborEncoder and CborDecoder; it writes a float as float32 when that loses nothing                                                                                                                                                                                                                                                                  |
| @jsonjoy.com/json-pack (MessagePack)           | 18.30.0        | reused MsgPackEncoderFast and MsgPackDecoderFast; floats are always float64                                                                                                                                                                                                                                                                               |
| @msgpack/msgpack                               | 3.1.3          | reused Encoder and Decoder; forceFloat32 (lossless here: every float is a float32)                                                                                                                                                                                                                                                                        |
| @timeleap/sia                                  | 2.3.0          | hand-written: ids addAscii8, names addUtfz, enums one byte, optional fields behind a mask byte; no float type, so a float32 goes as its bits in addUInt32                                                                                                                                                                                                 |
| @zorsh/zorsh                                   | 0.5.2          | Borsh; b.option needs null for an absent field, so encode fills them in; b.nativeEnum; t is u64 (BigInt)                                                                                                                                                                                                                                                  |
| avsc                                           | 5.7.9          | Avro binary; optional fields are ["null", T] unions; t, ack and seq are long, the other ints are int                                                                                                                                                                                                                                                      |
| bebop                                          | 3.2.3          | code generated by bebopc 3.2.3 from bebop/messages.bop; struct for the dense records, message for the optional fields (a byte per field present); enums from 1, as Bebop asks; t as uint64 (BigInt)                                                                                                                                                       |
| borsh                                          | 2.0.0          | validate: false (the schema is not re-validated on every call); { option }; enums are unit-struct variants; t is u64                                                                                                                                                                                                                                      |
| bson                                           | 7.3.4          | BSON.serialize and BSON.deserialize with default options; floats are float64                                                                                                                                                                                                                                                                              |
| cbor-x                                         | 1.6.9          | plain CBOR maps (useRecords: false), variableMapSize, useFloat32: ALWAYS (lossless here)                                                                                                                                                                                                                                                                  |
| cbor-x (records, float32)                      | 1.6.9          | sequential record structures per socket, read in order; useFloat32: ALWAYS                                                                                                                                                                                                                                                                                |
| cbor2                                          | 2.4.1          | encode and decode with default options: floats in the shortest lossless size                                                                                                                                                                                                                                                                              |
| cborg                                          | 7.0.0          | encode and decode with default options: sorted map keys, floats in the shortest lossless size                                                                                                                                                                                                                                                             |
| flatbuffers (object API)                       | 25.9.23        | written as flatbuffers (read in place); the reader builds objects with unpack(), the object API (--gen-object-api)                                                                                                                                                                                                                                        |
| flatbuffers (read in place)                    | 25.9.23        | code generated by flatc 25.12.19 from flatbuffers/messages.fbs; one Builder, cleared for each message; the reader builds no object: it reads every field through the accessors; optional scalars; t as ulong (BigInt)                                                                                                                                     |
| js-binary                                      | 1.2.0          | Type.encode/decode; 'field?' optionals are a byte per field; floats are 64 bits (no float32); integers and t as uint varints; enums as uint                                                                                                                                                                                                               |
| JSON                                           | built in       | JSON.stringify and TextEncoder                                                                                                                                                                                                                                                                                                                            |
| kiwi-schema                                    | 0.5.0          | compileSchema at run time; structs, and messages (field ids) where a field can be absent; t is uint64 (BigInt)                                                                                                                                                                                                                                            |
| lib0                                           | 0.2.120        | writeAny and readAny; it writes a float as float32 when that loses nothing                                                                                                                                                                                                                                                                                |
| manapack                                       | 0.1.0          | no state: any reader takes any message                                                                                                                                                                                                                                                                                                                    |
| manapack (socket state, fixed-point positions) | 0.1.0          | x and y of an entity to 2 mm (fixed(512)) where the rows above send a float32                                                                                                                                                                                                                                                                             |
| manapack (socket state)                        | 0.1.0          | a state per socket: an id is spelled once, a clock is a step                                                                                                                                                                                                                                                                                              |
| msgpack-lite                                   | 0.2.4          | encode and decode with the default codec; floats are always float64                                                                                                                                                                                                                                                                                       |
| msgpackr                                       | 2.1.4          | plain MessagePack maps (useRecords: false), variableMapSize, useFloat32: ALWAYS (lossless here)                                                                                                                                                                                                                                                           |
| msgpackr (records, float32)                    | 2.1.4          | sequential record structures per socket, read in order; useFloat32: ALWAYS                                                                                                                                                                                                                                                                                |
| node:v8 serialize                              | built in       | structured clone format of the runtime: V8 in Node, JavaScriptCore in Bun                                                                                                                                                                                                                                                                                 |
| notepack.io                                    | 3.0.1          | encode and decode (it has no options); floats are always float64                                                                                                                                                                                                                                                                                          |
| packcat                                        | 0.4.0          | build(schema).pack/unpack; optional() is a byte per field; t as float64 (varuint is 32 bits)                                                                                                                                                                                                                                                              |
| pbf                                            | 5.1.2          | hand-written protobuf readers and writers; a writer over one pre-allocated buffer, copied out; t is a varint                                                                                                                                                                                                                                              |
| protobufjs                                     | 8.8.1          | reflection from a parsed .proto; enum names mapped by hand, not fromObject; proto3 optional; t is uint64 (a Long)                                                                                                                                                                                                                                         |
| restructure                                    | 3.0.2          | r.Optional on a uint8 presence mask that encode computes; no 64-bit int, so t is a double; uint8 string lengths                                                                                                                                                                                                                                           |
| schemapack                                     | 1.4.2          | build(schema, false): validation off; no optional fields: a mask and every field; enums as uint8; t as float64 (varuint is 31 bits)                                                                                                                                                                                                                       |
| seqproto                                       | 0.2.3          | hand-written functions on one reused Ser and Des; every value is a 32-bit word; optional fields: a uint32 mask then the present ones; enums as uint32; t as two uint32                                                                                                                                                                                    |
| sirdez                                         | 0.1.0          | sirdez/eval, use(struct).toBytes/fromBytes; optional() is a byte per field; enums as uint8; t as float64 (usize is 31 bits); usize varints for the other integers                                                                                                                                                                                         |
| superbuffer                                    | 1.1.1          | Model.toBuffer/fromBuffer; no optional fields: a mask and every field; enums as uint8; t as uint64 (read as a BigInt); floats rounded to 7 digits by the library                                                                                                                                                                                          |
| tinybuf                                        | 1.9.2          | headerless formats; encode(data, true) copies out of the shared buffer; encodingBufferMaxSize raised from 1500; optional() is a byte per field; enums as UInt8 through setTransforms; t as UInt (8 bytes)                                                                                                                                                 |
| typed-binary                                   | 4.3.5          | one reused BufferWriter, bytes copied out; optional() is a byte per field; enums as u8; t as f64Array(1), its only 64-bit type                                                                                                                                                                                                                            |

## Left out

- grechabuf: its 64-bit float writes 8 bytes and counts 4, which corrupts the field after it.
- @mysten/bcs: the format has no float type.
- Cap'n Proto, typia and @deepkit/bson: they need a compiler or a build plugin that this benchmark does not run.
