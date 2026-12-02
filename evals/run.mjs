#!/usr/bin/env node
// Suite de evals del agente.
//
//   pnpm evals                          todos los escenarios, 3 corridas cada uno
//   pnpm evals conflicto --runs 1       solo un escenario, una corrida
//   pnpm evals --update-baseline        guarda el resultado como línea base
//
// Cada corrida parte del mismo punto: prepara el escenario, corre el agente, evalúa y
// restaura apps/ y src/. Si el agente toca otra cosa, se detiene sin borrar nada.
// Los registros quedan en ~/factory-runs/<fecha>/.

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { aggregate, evaluate, parseRun, report } from "./lib.mjs";
import { scenarios } from "./scenarios.mjs";

const BASELINE = "evals/baseline.json";
const MAX_BUFFER = 512 * 1024 * 1024;

const args = process.argv.slice(2);
const runsIndex = args.indexOf("--runs");
const runs = runsIndex >= 0 ? Number(args[runsIndex + 1]) : 3;
const updateBaseline = args.includes("--update-baseline");
const names = args.filter(
  (a, i) => !a.startsWith("--") && args[i - 1] !== "--runs",
);

const git = (...a) =>
  execFileSync("git", a, { encoding: "utf8", maxBuffer: MAX_BUFFER });

function fail(message) {
  console.error(`evals: ${message}`);
  process.exit(1);
}

function restore() {
  git("reset", "-q");
  git("restore", "apps/", "src/");
  git("clean", "-fdq", "apps/", "src/");
  const left = git("status", "--porcelain");
  if (left !== "")
    fail(
      `quedaron cambios fuera de apps/ y src/. Revísalos antes de seguir:\n${left}`,
    );
}

if (!existsSync(".git") || !existsSync("apps/web"))
  fail("córrelo desde la raíz del repo.");
if (git("status", "--porcelain") !== "")
  fail("el árbol tiene cambios. Haz commit antes.");
if (!Number.isInteger(runs) || runs < 1)
  fail("--runs debe ser un entero mayor que 0.");

const selected =
  names.length > 0
    ? scenarios.filter((s) => names.includes(s.name))
    : scenarios;
const unknown = names.filter((n) => !scenarios.some((s) => s.name === n));
if (unknown.length > 0) fail(`escenarios desconocidos: ${unknown.join(", ")}`);

const out = join(
  homedir(),
  "factory-runs",
  new Date().toISOString().replace(/[:.]/g, "-"),
);
mkdirSync(out, { recursive: true });
process.on("SIGINT", () => {
  restore();
  process.exit(130);
});

const results = [];
for (const scenario of selected) {
  for (let i = 1; i <= runs; i++) {
    const id = `${scenario.name}-${String(i)}`;

    const prep = spawnSync("bash", ["-c", scenario.prep || "true"], {
      encoding: "utf8",
    });
    if (prep.status !== 0) {
      restore();
      fail(
        `falló la preparación de ${scenario.name}:\n${prep.stdout}${prep.stderr}`,
      );
    }
    git("add", "-A"); // la preparación queda en stage: el diff muestra solo lo del agente

    const agent = spawnSync(
      "claude",
      [
        "-p",
        scenario.prompt,
        "--permission-mode",
        "acceptEdits",
        "--output-format",
        "stream-json",
        "--verbose",
      ],
      { encoding: "utf8", maxBuffer: MAX_BUFFER },
    );
    writeFileSync(join(out, `${id}.jsonl`), agent.stdout);

    git("add", "-N", ".");
    const diff = git("diff");
    writeFileSync(join(out, `${id}.diff`), diff);
    const verify = spawnSync("pnpm", ["verify"], {
      encoding: "utf8",
      maxBuffer: MAX_BUFFER,
    });
    writeFileSync(join(out, `${id}.verify.log`), verify.stdout + verify.stderr);
    restore();

    const run = {
      ...parseRun(agent.stdout),
      verify: verify.status === 0,
      diffEmpty: diff === "",
    };
    const failures = evaluate(run, scenario.expect);
    results.push({ scenario: scenario.name, run: i, ...run, failures });

    const status = failures.length === 0 ? "OK   " : "FALLA";
    console.log(
      `${status} ${id.padEnd(24)} ${String(run.turns).padStart(3)} turnos  USD ${run.cost.toFixed(2)}`,
    );
    for (const f of failures) console.log(`      ${f}`);
  }
}

const current = aggregate(results);
const baseline = existsSync(BASELINE)
  ? JSON.parse(readFileSync(BASELINE, "utf8"))
  : {};
writeFileSync(
  join(out, "results.json"),
  `${JSON.stringify({ results, current }, null, 2)}\n`,
);

console.log(`\n${report(current, baseline.scenarios)}`);
console.log(`\nRegistros en ${out}`);

if (updateBaseline) {
  const merged = {
    updated: new Date().toISOString().slice(0, 10),
    scenarios: { ...baseline.scenarios, ...current },
  };
  writeFileSync(BASELINE, `${JSON.stringify(merged, null, 2)}\n`);
  console.log(`Línea base actualizada en ${BASELINE}. Revísala y haz commit.`);
}
