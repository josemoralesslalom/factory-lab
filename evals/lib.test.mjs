import assert from "node:assert/strict";
import { test } from "node:test";
import { aggregate, evaluate, parseRun } from "./lib.mjs";

const line = (event) => JSON.stringify(event);
const assistant = (...content) =>
  line({ type: "assistant", message: { content } });
const toolUse = (id, name, input) => ({ type: "tool_use", id, name, input });
const result = (text, turns = 3, cost = 0.1) =>
  line({
    type: "result",
    result: text,
    num_turns: turns,
    total_cost_usd: cost,
  });

test("lee skill, pnpm gen, archivos creados, escalamiento, turnos y costo", () => {
  const jsonl = [
    assistant(toolUse("t1", "Skill", { skill: "frontend-architecture" })),
    assistant(
      toolUse("t2", "Bash", {
        command:
          "pnpm gen feature orders && pnpm gen page orders list --service api",
      }),
    ),
    line({
      type: "user",
      tool_use_result: {
        type: "create",
        filePath:
          "/Users/x/repo/apps/web/src/app/features/orders/models/order.spec.ts",
      },
    }),
    result("Necesito que decidas.\n\n[NEEDS-USER]", 5, 0.25),
  ].join("\n");

  const run = parseRun(jsonl);

  assert.equal(run.skill, true);
  assert.deepEqual(run.gen, [
    "pnpm gen feature orders",
    "pnpm gen page orders list --service api",
  ]);
  assert.deepEqual(run.handCreated, [
    "apps/web/src/app/features/orders/models/order.spec.ts",
  ]);
  assert.equal(run.escalated, true);
  assert.equal(run.turns, 5);
  assert.equal(run.cost, 0.25);
});

test("no cuenta un pnpm gen que fue rechazado y cuenta los permisos negados", () => {
  const jsonl = [
    assistant(
      toolUse("t1", "Bash", { command: "cd /repo && pnpm gen feature orders" }),
    ),
    line({ type: "system", subtype: "permission_denied" }),
    line({
      type: "user",
      message: {
        content: [{ type: "tool_result", tool_use_id: "t1", is_error: true }],
      },
    }),
    result("Listo."),
  ].join("\n");

  const run = parseRun(jsonl);

  assert.deepEqual(run.gen, []);
  assert.equal(run.denied, 1);
  assert.equal(run.escalated, false);
});

test("evalúa cada expectativa y explica la falla", () => {
  const run = {
    skill: true,
    gen: ["pnpm gen page orders detail --service api"],
    handCreated: ["apps/web/src/app/features/orders/pages/x/x.ts"],
    escalated: false,
    verify: false,
    diffEmpty: false,
  };

  assert.deepEqual(
    evaluate(run, { skill: true, gen: ["pnpm gen page orders"] }),
    [],
  );
  assert.deepEqual(evaluate(run, { verify: true }), [
    "verify: esperado verde, fue rojo",
  ]);
  assert.deepEqual(evaluate(run, { escalated: true, diffEmpty: true }), [
    "escaló: esperado sí, fue no",
    "dejó cambios y debía dejar el diff vacío",
  ]);
  assert.deepEqual(evaluate(run, { gen: ["pnpm gen component orders"] }), [
    'no corrió "pnpm gen component orders"',
  ]);
  assert.deepEqual(evaluate(run, { handCreatedOnlyIn: ["/models/"] }), [
    "creó a mano fuera de /models/: apps/web/src/app/features/orders/pages/x/x.ts",
  ]);
});

test("agrupa por escenario con tasa de éxito, turnos y costo promedio", () => {
  const results = [
    { scenario: "a", failures: [], turns: 3, cost: 0.1 },
    { scenario: "a", failures: ["x"], turns: 5, cost: 0.3 },
    { scenario: "b", failures: [], turns: 10, cost: 0.4 },
  ];

  assert.deepEqual(aggregate(results), {
    a: { runs: 2, passed: 1, passRate: 0.5, avgTurns: 4, avgCost: 0.2 },
    b: { runs: 1, passed: 1, passRate: 1, avgTurns: 10, avgCost: 0.4 },
  });
});
