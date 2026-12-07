// Two copies of manapack on the benchmark's workloads, each run in a process of its own, A then B in one round and B
// then A in the next so that a machine that drifts moves both alike. Keeps every round, checks that both write the
// same bytes, and writes RESULTS.json (the runtimes run replace theirs) and RESULTS.md.
//   node run.mjs [--versions=0.1.0,0.2.0] [--runtimes=node,bun,chrome] [--rounds=4] [--variants=state]
//     [--workloads=update]
// A version is one installed here as manapack-<version> (see package.json), or `local` for the build in library/.
// chrome is the installed Google Chrome, headless, driven by playwright-core: the code path of a browser.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { cpus } from 'node:os'

import { variants } from '../manapack-schemas.mjs'
import { WORKLOADS } from '../workloads.mjs'

const option = name =>
  process.argv
    .find(argument => argument.startsWith(`--${name}=`))
    ?.slice(name.length + 3)
    .split(',')

const here = new URL('.', import.meta.url).pathname
const versions = option('versions') ?? ['0.1.0', '0.2.0']
const [before, after] = versions
const command = runtime => (runtime === 'chrome' ? ['node', 'chrome.mjs'] : [runtime, 'harness.mjs'])
const chromeVersion = () => {
  const script = `import('playwright-core').then(async ({ chromium }) => {
    const browser = await chromium.launch({ channel: 'chrome', headless: true })
    console.log(browser.version())
    await browser.close()
  })`
  const result = spawnSync('node', ['--input-type=module', '-e', script], { cwd: here, encoding: 'utf8' })
  return result.status === 0 ? result.stdout.trim() : null
}
const versionOf = runtime => {
  if (runtime === 'chrome') return chromeVersion()
  const result = spawnSync(runtime, ['--version'], { encoding: 'utf8' })
  return result.status === 0 ? result.stdout.trim().replace(/^v/, '') : null
}
const runtimes = (option('runtimes') ?? ['node', 'bun', 'chrome'])
  .map(runtime => ({ runtime, version: versionOf(runtime) }))
  .filter(({ runtime, version }) => {
    if (!version) console.error(`${runtime} is not available: skipped`)
    return version
  })
const rounds = Number(option('rounds')?.[0] ?? 4)
const cells = (option('variants') ?? Object.keys(variants)).flatMap(variant =>
  (option('workloads') ?? WORKLOADS)
    .filter(workload => variant !== 'fixed' || workload !== 'input')
    .map(workload => ({ variant, workload })),
)

const run = (runtime, version, { variant, workload }) => {
  const [executable, script] = command(runtime)
  const result = spawnSync(executable, [script, version, variant, workload], {
    cwd: here,
    encoding: 'utf8',
    timeout: 120_000,
  })
  if (result.status !== 0) {
    console.error(result.stderr || result.error?.message)
    process.exit(1)
  }
  return JSON.parse(result.stdout.trim().split('\n').at(-1))
}

const rows = []
for (let round = 0; round < rounds; round++) {
  const order = round % 2 === 0 ? [before, after] : [after, before]
  for (const { runtime } of runtimes) {
    for (const cell of cells) {
      for (const version of order) {
        const row = { ...run(runtime, version, cell), round }
        rows.push(row)
        console.log(
          `${round + 1}/${rounds} ${runtime.padEnd(6)} ${version.padEnd(6)} ${cell.variant.padEnd(9)} ` +
            `${cell.workload.padEnd(8)} write ${row.encodeNs.toFixed(0).padStart(5)} ns, ` +
            `read ${row.decodeNs.toFixed(0).padStart(5)} ns`,
        )
      }
    }
  }
}

// The runtimes run here replace theirs in RESULTS.json, if it compared the same two versions
const resultsPath = `${here}RESULTS.json`
const previous = existsSync(resultsPath) ? JSON.parse(readFileSync(resultsPath, 'utf8')) : null
const kept = previous && previous.versions.join() === versions.join() ? previous.runtimes : {}
const cpu = `${cpus()[0]
  .model.replace(/\(R\)|\(TM\)/g, '')
  .replace(/\s+/g, ' ')
  .trim()}, ${cpus().length} cores`
const date = new Date().toISOString().slice(0, 10)
const results = {
  versions,
  runtimes: {
    ...kept,
    ...Object.fromEntries(
      runtimes.map(({ runtime, version }) => [
        runtime,
        { version, cpu, date, rounds, rows: rows.filter(row => row.runtime === runtime) },
      ]),
    ),
  },
}
writeFileSync(resultsPath, `${JSON.stringify(results, null, 2)}\n`)

const percent = (from, to) => `${to < from ? '−' : '+'}${Math.abs((to / from - 1) * 100).toFixed(0)}%`
// The fastest of each side and its change, then the range of the changes round by round, each against its pair
const change = (list, key) => {
  const fastest = version => Math.min(...list.filter(row => row.version === version).map(row => row[key]))
  const paired = [...new Set(list.map(row => row.round))].map(round => {
    const of = version => list.find(row => row.round === round && row.version === version)[key]
    return of(after) / of(before) - 1
  })
  const range = `${percent(1, 1 + Math.min(...paired))} to ${percent(1, 1 + Math.max(...paired))}`
  return `${fastest(before).toFixed(0)} → ${fastest(after).toFixed(0)} ns, **${percent(fastest(before), fastest(after))}** (${range})`
}
const names = { node: 'Node', bun: 'Bun', chrome: 'Chrome' }
const lines = [
  `# manapack ${before} against ${after}`,
  '',
  'Each runtime runs every message in a process of its own, the two versions in turn, the order flipped each round. ' +
    'A cell is the fastest pass of each side, the change, and in brackets the range of the changes of the rounds, ' +
    'each round against its own pair. Negative is faster. `bun run bench:versions` runs it again.',
]
const mismatches = []
for (const [runtime, { version, cpu, date, rounds, rows }] of Object.entries(results.runtimes)) {
  lines.push(
    '',
    `## ${names[runtime] ?? runtime} ${version}`,
    '',
    `${cpu}, ${date}, ${rounds} rounds.`,
    '',
    '| state | message | write | read |',
    '| --- | --- | --- | --- |',
  )
  for (const { variant, workload } of cells) {
    const list = rows.filter(row => row.variant === variant && row.workload === workload)
    if (list.length === 0) continue
    if (new Set(list.map(row => row.hash)).size > 1) mismatches.push(`${runtime} ${variant} ${workload}`)
    lines.push(`| ${variant} | ${workload} | ${change(list, 'encodeNs')} | ${change(list, 'decodeNs')} |`)
  }
}
lines.push(
  '',
  mismatches.length === 0
    ? 'Both versions write the same bytes in every cell.'
    : `**The bytes differ** in: ${mismatches.join(', ')}.`,
)
writeFileSync(`${here}RESULTS.md`, `${lines.join('\n')}\n`)
console.log(`\n${lines.join('\n')}`)
