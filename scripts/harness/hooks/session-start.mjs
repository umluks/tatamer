/**
 * ==============================================================================
 * TATAMER — ANTIGRAVITY HOOK: SESSION START (ISOLAMENTO & CONTEXTO VIVO)
 * ==============================================================================
 * Injeta lembrete enxuto de isolamento do workspace e localização da memória
 * viva ao iniciar uma nova conversa.
 */

import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export function buildSessionStartResponse() {
  return {
    injectSteps: [
      {
        systemMessage: {
          systemMessage:
            "[TATAMER Workspace] Isolamento estrito ativo: use exclusivamente arquivos, regras e memória deste repositório (AGENTS.md, src/app/api/AGENTS.md, supabase/AGENTS.md, .agents/skills/, .gemini/memory/active-context.md e .gemini/memory/decisions.md). Valide alterações com npm run typecheck, npm test e npm run harness:gate -- --fast.",
        },
      },
    ],
  };
}

function main() {
  try {
    readFileSync(0, "utf-8");
  } catch {
    // stdin vazio ou indisponível; segue com resposta padrão
  }
  process.stdout.write(JSON.stringify(buildSessionStartResponse()));
}

const isMain =
  Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  main();
}
