import test from "node:test";
import assert from "node:assert/strict";
import { buildSessionStartResponse } from "../harness/hooks/session-start.mjs";
import { evaluatePreToolUse } from "../harness/hooks/pre-tool-guard.mjs";

test("hooks/session-start: retorna injectSteps com systemMessage no contrato Antigravity", () => {
  const res = buildSessionStartResponse();
  assert.ok(Array.isArray(res.injectSteps));
  assert.equal(res.injectSteps.length, 1);
  assert.ok(res.injectSteps[0].systemMessage?.systemMessage.includes("TATAMER"));
});

test("hooks/pre-tool-guard: bloqueia leitura/escrita em .env* e comandos destrutivos", () => {
  const writeEnv = evaluatePreToolUse({
    toolCall: { name: "write_file", args: { Path: "G:\\Meu Drive\\GitHub-Lucas\\TATAMER\\.env.local" } },
  });
  assert.equal(writeEnv.decision, "deny");

  const readEnv = evaluatePreToolUse({
    toolCall: { name: "run_command", args: { CommandLine: "Get-Content .env.local" } },
  });
  assert.equal(readEnv.decision, "deny");

  const dropDb = evaluatePreToolUse({
    toolCall: { name: "run_command", args: { CommandLine: "psql -c 'DROP DATABASE postgres'" } },
  });
  assert.equal(dropDb.decision, "deny");
});

test("hooks/pre-tool-guard: exige confirmação humana para git commit/push e supabase db push", () => {
  const gitCommit = evaluatePreToolUse({
    toolCall: { name: "run_command", args: { CommandLine: "git commit -m 'test'" } },
  });
  assert.equal(gitCommit.decision, "ask");

  const supaPush = evaluatePreToolUse({
    toolCall: { name: "run_command", args: { CommandLine: "supabase db push" } },
  });
  assert.equal(supaPush.decision, "ask");
});

test("hooks/pre-tool-guard: permite comandos seguros de validação e leitura", () => {
  const safeTest = evaluatePreToolUse({
    toolCall: { name: "run_command", args: { CommandLine: "npm run typecheck; npm test" } },
  });
  assert.equal(safeTest.decision, "allow");

  const safeEdit = evaluatePreToolUse({
    toolCall: { name: "edit_file", args: { Path: "G:\\Meu Drive\\GitHub-Lucas\\TATAMER\\README.md" } },
  });
  assert.equal(safeEdit.decision, "allow");
});
