# manapack 0.1.0 against 0.2.0

Each runtime runs every message in a process of its own, the two versions in turn, the order flipped each round. A cell is the fastest pass of each side, the change, and in brackets the range of the changes of the rounds, each round against its own pair. Negative is faster. `bun run bench:versions` runs it again.

## Node 25.3.0

Apple M3, 8 cores, 2026-12-07, 6 rounds.

| state     | message  | write                                   | read                                    |
| --------- | -------- | --------------------------------------- | --------------------------------------- |
| stateless | snapshot | 1701 → 1763 ns, **+4%** (+2% to +5%)    | 2569 → 1595 ns, **−38%** (−39% to −35%) |
| stateless | update   | 1179 → 1021 ns, **−13%** (−16% to −12%) | 875 → 590 ns, **−33%** (−35% to −31%)   |
| stateless | input    | 145 → 119 ns, **−18%** (−21% to −18%)   | 154 → 64 ns, **−59%** (−59% to −59%)    |
| state     | snapshot | 1043 → 1074 ns, **+3%** (+1% to +8%)    | 1228 → 885 ns, **−28%** (−34% to −27%)  |
| state     | update   | 1048 → 863 ns, **−18%** (−19% to −13%)  | 328 → 315 ns, **−4%** (−7% to −0%)      |
| state     | input    | 136 → 95 ns, **−30%** (−32% to −26%)    | 72 → 56 ns, **−22%** (−23% to −21%)     |
| fixed     | snapshot | 1202 → 1222 ns, **+2%** (−2% to +5%)    | 1318 → 894 ns, **−32%** (−33% to −32%)  |
| fixed     | update   | 1119 → 916 ns, **−18%** (−21% to −12%)  | 335 → 325 ns, **−3%** (−4% to +1%)      |

## Bun 1.4.4

Apple M3, 8 cores, 2026-12-07, 6 rounds.

| state     | message  | write                                  | read                                    |
| --------- | -------- | -------------------------------------- | --------------------------------------- |
| stateless | snapshot | 1177 → 765 ns, **−35%** (−36% to −35%) | 2166 → 1534 ns, **−29%** (−29% to −28%) |
| stateless | update   | 765 → 598 ns, **−22%** (−23% to −14%)  | 636 → 364 ns, **−43%** (−43% to −43%)   |
| stateless | input    | 69 → 49 ns, **−29%** (−30% to −29%)    | 123 → 44 ns, **−64%** (−64% to −64%)    |
| state     | snapshot | 743 → 595 ns, **−20%** (−20% to −20%)  | 1374 → 1139 ns, **−17%** (−18% to −17%) |
| state     | update   | 564 → 536 ns, **−5%** (−7% to −4%)     | 243 → 240 ns, **−1%** (−2% to −0%)      |
| state     | input    | 62 → 53 ns, **−14%** (−15% to −14%)    | 38 → 36 ns, **−6%** (−7% to −6%)        |
| fixed     | snapshot | 782 → 627 ns, **−20%** (−20% to −19%)  | 1370 → 1135 ns, **−17%** (−18% to −17%) |
| fixed     | update   | 605 → 576 ns, **−5%** (−6% to −4%)     | 255 → 252 ns, **−1%** (−3% to −0%)      |

## Chrome 158.0.8127.108

Apple M3, 8 cores, 2026-12-07, 6 rounds.

| state     | message  | write                                  | read                                    |
| --------- | -------- | -------------------------------------- | --------------------------------------- |
| stateless | snapshot | 1499 → 1489 ns, **−1%** (−1% to +2%)   | 2720 → 1367 ns, **−50%** (−50% to −49%) |
| stateless | update   | 1074 → 925 ns, **−14%** (−14% to −12%) | 945 → 502 ns, **−47%** (−48% to −46%)   |
| stateless | input    | 141 → 122 ns, **−14%** (−16% to −13%)  | 71 → 52 ns, **−26%** (−27% to −25%)     |
| state     | snapshot | 923 → 935 ns, **+1%** (−1% to +2%)     | 1084 → 801 ns, **−26%** (−28% to −25%)  |
| state     | update   | 903 → 771 ns, **−15%** (−23% to −14%)  | 282 → 269 ns, **−5%** (−13% to −4%)     |
| state     | input    | 128 → 87 ns, **−32%** (−32% to −31%)   | 56 → 43 ns, **−23%** (−23% to −21%)     |
| fixed     | snapshot | 1062 → 1084 ns, **+2%** (+1% to +3%)   | 1116 → 823 ns, **−26%** (−29% to −26%)  |
| fixed     | update   | 1001 → 830 ns, **−17%** (−17% to −15%) | 287 → 273 ns, **−5%** (−6% to −3%)      |

Both versions write the same bytes in every cell.
