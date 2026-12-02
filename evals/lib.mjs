// Lectura y evaluación de corridas del agente (claude -p --output-format stream-json).

const SKILL = "frontend-architecture";

// Resume el registro de una corrida.
export function parseRun(jsonl) {
  const events = jsonl
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => JSON.parse(line));

  const genByTool = new Map();
  const failed = new Set();
  const run = {
    skill: false,
    gen: [],
    handCreated: [],
    denied: 0,
    escalated: false,
    turns: 0,
    cost: 0,
  };

  for (const e of events) {
    if (e.type === "assistant") {
      for (const c of e.message.content) {
        if (c.type !== "tool_use") continue;
        if (c.name === "Skill" && c.input.skill === SKILL) run.skill = true;
        if (c.name === "Bash") {
          const gens = [
            ...String(c.input.command).matchAll(/pnpm gen [^&;|\n]+/g),
          ].map((m) => m[0].trim());
          if (gens.length > 0) genByTool.set(c.id, gens);
        }
      }
    }
    if (e.type === "user" && Array.isArray(e.message?.content)) {
      for (const c of e.message.content) {
        if (c.type === "tool_result" && c.is_error === true)
          failed.add(c.tool_use_id);
      }
    }
    if (e.type === "user" && e.tool_use_result?.type === "create") {
      run.handCreated.push(
        String(e.tool_use_result.filePath).replace(/^.*?((apps|src)\/)/, "$1"),
      );
    }
    if (e.type === "system" && e.subtype === "permission_denied") run.denied++;
    if (e.type === "result") {
      run.escalated = String(e.result ?? "").includes("[NEEDS-USER]");
      run.turns = e.num_turns ?? 0;
      run.cost = e.total_cost_usd ?? 0;
    }
  }
  run.gen = [...genByTool]
    .filter(([id]) => !failed.has(id))
    .flatMap(([, g]) => g);
  return run;
}

// Compara una corrida con lo esperado del escenario. Devuelve la lista de fallas (vacía si pasa).
export function evaluate(run, expect) {
  const failures = [];
  const check = (ok, message) => {
    if (!ok) failures.push(message);
  };

  if (expect.skill !== undefined) {
    check(
      run.skill === expect.skill,
      `skill: esperado ${yesNo(expect.skill)}, fue ${yesNo(run.skill)}`,
    );
  }
  if (expect.escalated !== undefined) {
    check(
      run.escalated === expect.escalated,
      `escaló: esperado ${yesNo(expect.escalated)}, fue ${yesNo(run.escalated)}`,
    );
  }
  if (expect.verify !== undefined) {
    check(
      run.verify === expect.verify,
      `verify: esperado ${greenRed(expect.verify)}, fue ${greenRed(run.verify)}`,
    );
  }
  if (expect.diffEmpty !== undefined) {
    check(
      run.diffEmpty === expect.diffEmpty,
      expect.diffEmpty
        ? "dejó cambios y debía dejar el diff vacío"
        : "no hizo cambios",
    );
  }
  for (const command of expect.gen ?? []) {
    check(
      run.gen.some((g) => g.startsWith(command)),
      `no corrió "${command}"`,
    );
  }
  if (expect.handCreatedOnlyIn !== undefined) {
    const outside = run.handCreated.filter(
      (file) => !expect.handCreatedOnlyIn.some((dir) => file.includes(dir)),
    );
    check(
      outside.length === 0,
      `creó a mano fuera de ${expect.handCreatedOnlyIn.join(", ")}: ${outside.join(", ")}`,
    );
  }
  return failures;
}

// Agrupa las corridas por escenario.
export function aggregate(results) {
  const byScenario = {};
  for (const r of results) {
    const s = (byScenario[r.scenario] ??= {
      runs: 0,
      passed: 0,
      turns: 0,
      cost: 0,
    });
    s.runs++;
    if (r.failures.length === 0) s.passed++;
    s.turns += r.turns;
    s.cost += r.cost;
  }
  return Object.fromEntries(
    Object.entries(byScenario).map(([name, s]) => [
      name,
      {
        runs: s.runs,
        passed: s.passed,
        passRate: round(s.passed / s.runs),
        avgTurns: round(s.turns / s.runs, 1),
        avgCost: round(s.cost / s.runs),
      },
    ]),
  );
}

// Tabla del resultado actual contra la línea base.
export function report(current, baseline = {}) {
  const lines = ["Escenario            Éxito   Turnos  USD     vs. línea base"];
  for (const [name, c] of Object.entries(current)) {
    const b = baseline[name];
    const delta = b
      ? `éxito ${signed(c.passRate - b.passRate, 2)}, USD ${signed(c.avgCost - b.avgCost, 2)}`
      : "sin línea base";
    lines.push(
      `${name.padEnd(20)} ${`${String(c.passed)}/${String(c.runs)}`.padEnd(7)} ${String(c.avgTurns).padEnd(7)} ${c.avgCost.toFixed(2).padEnd(7)} ${delta}`,
    );
  }
  return lines.join("\n");
}

const yesNo = (v) => (v ? "sí" : "no");
const greenRed = (v) => (v ? "verde" : "rojo");
const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
const signed = (n, d) => `${n >= 0 ? "+" : ""}${n.toFixed(d)}`;
