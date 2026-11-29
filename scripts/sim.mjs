// Balance simulator command line. See docs/tools.md for examples.
//   npm run sim -- monster-8                 one stage, every class
//   npm run sim -- monster                   every stage of a portal
//   npm run sim -- rift-5 --class caster --level 27 --runs 1000 --potions 0.35
import { runnerImport } from 'vite';

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? fallback : args[i + 1];
};
const target = args.find(
  (a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'),
);
if (!target || args.includes('--help')) {
  console.log(`Usage: npm run sim -- <stage|portal> [options]

  <stage>          human-1 … human-20, monster-1 … monster-10, rift-1 … rift-5
  <portal>         human, monster or rift: every stage of it
  --class <id>     balanced, warrior, caster or shadow (default: all four)
  --level <n>      player level (default: stage level + 1)
  --offset <n>     with a portal: levels above each stage (default 1)
  --runs <n>       fights per row (default 300)
  --potions <0-1>  drink a potion below this share of Life (default: never)
  --seed <n>       random seed (default 1)
  --gear none      fight with the Old knife only (default: the best gear the
                   shops sold by then, from the gold of every earlier stage)
  --show-gear      list what each row's player wore

Play style: menders first, then the weakest enemy. Each class allocates its
skill tree and chooses from the actions it can use. Results help compare builds
and tuning changes.`);
  process.exit(target ? 0 : 1);
}

const { module: sim } = await runnerImport('/src/dev/simulate.ts', {
  configFile: false,
  logLevel: 'error',
});
const classIds = flag('class') ? [flag('class')] : sim.classIds;
const common = {
  runs: Number(flag('runs', 300)),
  potionBelow: Number(flag('potions', 0)),
  seed: Number(flag('seed', 1)),
  gear: flag('gear') !== 'none',
};
const rows = [];
for (const classId of classIds) {
  if (['human', 'monster', 'rift'].includes(target))
    rows.push(
      ...sim.simulateGate(target, {
        ...common,
        classId,
        levelOffset: Number(flag('offset', 1)),
      }),
    );
  else
    rows.push(
      sim.simulate({
        ...common,
        stage: target,
        classId,
        level: flag('level') ? Number(flag('level')) : undefined,
      }),
    );
}

const pct = (v) => `${Math.round(v * 100)}%`;
const table = [
  ['stage', 'class', 'level', 'win', 'rounds', 'life left', 'potions'],
  ...rows.map((r) => [
    r.stage,
    r.classId,
    String(r.level),
    pct(r.winRate),
    r.rounds.toFixed(1),
    r.winRate ? pct(r.lifeLeft) : '-',
    r.potions.toFixed(1),
  ]),
];
const widths = table[0].map((_, c) =>
  Math.max(...table.map((row) => row[c].length)),
);
for (const row of table)
  console.log(row.map((cell, c) => cell.padEnd(widths[c])).join('  '));
if (args.includes('--show-gear'))
  for (const r of rows)
    console.log(`${r.stage} ${r.classId}: ${r.gear.join(', ') || 'nothing'}`);
console.log(
  `\n${common.runs} fights per row, seed ${common.seed}, ${common.gear ? 'shop gear' : 'no gear'}.`,
);
