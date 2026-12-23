/**
 * ==============================================================================
 * TATAMER — HARNESS RAG: INDEXADOR INCREMENTAL DE CONHECIMENTO CONTÍNUO
 * ==============================================================================
 * Lê regras normativas (.gemini/knowledge/, .gemini/context/, .gemini/memory/decisions.md),
 * documentação arquitetural (docs/architecture/), migrations (supabase/migrations/) e regras
 * codificadas (src/core/services/) e sincroniza incrementalmente na tabela 'knowledge_chunks'
 * do Supabase Cloud (pgvector 768d + content_hash + limpeza de chunks obsoletos).
 *
 * Uso:
 *   npm run harness:rag
 *   npm run harness:rag -- --dry-run
 *   npm run harness:rag -- --force
 */

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { hasRealSupabaseConfig, loadLocalEnv } from "./env-loader.mjs";

loadLocalEnv(".env.local");

const dryRun = process.argv.includes("--dry-run");
const forceReindex = process.argv.includes("--force");
const ALLOWED_CATEGORIES = new Set([
  "martial_arts_rules",
  "curriculum",
  "saas_architecture",
  "faq",
  "technique",
]);

function sha256(text) {
  return createHash("sha256").update(text).digest("hex");
}

/**
 * Gera um UUID determinístico válido (formato v4/RFC-4122) a partir de uma chave.
 */
function deterministicUuid(key) {
  const hex = sha256(key).slice(0, 32).split("");
  hex[12] = "4";
  hex[16] = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  const s = hex.join("");
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20, 32)}`;
}

/**
 * Divide conteúdo longo em chunks coesos por seções (headings `##`) ou janelas.
 */
function chunkText(content, maxChars = 2200) {
  const normalized = content.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];
  if (normalized.length <= maxChars) return [normalized];

  const sections = normalized.split(/\n(?=##\s+)/);
  const chunks = [];
  let buffer = "";

  for (const section of sections) {
    if (buffer && buffer.length + section.length + 2 > maxChars) {
      chunks.push(buffer.trim());
      buffer = "";
    }

    if (section.length <= maxChars) {
      buffer = buffer ? `${buffer}\n\n${section}` : section;
    } else {
      if (buffer) {
        chunks.push(buffer.trim());
        buffer = "";
      }
      for (let i = 0; i < section.length; i += maxChars - 200) {
        chunks.push(section.slice(i, i + maxChars).trim());
      }
    }
  }

  if (buffer.trim()) {
    chunks.push(buffer.trim());
  }

  return chunks;
}

function resolveCategory(relPath) {
  const lower = relPath.toLowerCase().replace(/\\/g, "/");
  if (lower.includes("curriculum")) return "curriculum";
  if (lower.includes("technique")) return "technique";
  if (lower.includes("cbjj") || lower.includes("martialartsrules")) return "martial_arts_rules";
  if (lower.includes("faq")) return "faq";
  return "saas_architecture";
}

function collectSourceFiles() {
  const root = process.cwd();
  const candidates = [];

  const addDir = (dirRel, extFilter) => {
    const abs = resolve(root, dirRel);
    if (!existsSync(abs)) return;
    for (const file of readdirSync(abs)) {
      if (extFilter(file)) {
        candidates.push(join(abs, file));
      }
    }
  };

  addDir(".gemini/knowledge", (f) => f.endsWith(".md"));
  addDir(".gemini/context", (f) => f.endsWith(".md"));
  addDir("docs/architecture", (f) => f.endsWith(".md"));
  addDir("supabase/migrations", (f) => f.endsWith(".sql"));

  for (const extraRel of [
    ".gemini/memory/decisions.md",
    "src/core/services/cbjjService.ts",
    "src/core/services/martialArtsRulesData.ts",
  ]) {
    const abs = resolve(root, extraRel);
    if (existsSync(abs)) candidates.push(abs);
  }

  return candidates;
}

async function generateEmbedding(text) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const model = process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001";
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    const body = {
      model: `models/${model}`,
      content: { parts: [{ text }] },
    };
    if (model.startsWith("gemini-embedding")) {
      body.outputDimensionality = 768;
    }

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:embedContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify(body),
      }
    );
    clearTimeout(timer);

    if (!res.ok) return null;
    const data = await res.json();
    const values = data?.embedding?.values;
    if (Array.isArray(values) && values.length === 768) {
      return values;
    }
  } catch {
    return null;
  }
  return null;
}

console.log("🧠  ===============================================================");
console.log("🧠  TATAMER RAG INDEXER — SINCRONIZAÇÃO INCREMENTAL DE CONHECIMENTO");
console.log("🧠  ===============================================================\n");

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const canWriteSupabase = !dryRun && hasRealSupabaseConfig() && Boolean(serviceKey);

if (dryRun) {
  console.log("ℹ️  Executando em modo --dry-run (sem gravação no Supabase).\n");
} else if (!canWriteSupabase) {
  console.warn(
    "⚠️  Supabase Cloud ou SUPABASE_SERVICE_ROLE_KEY ausente. Use --dry-run para inspeção local ou configure .env.local.\n"
  );
}

const supabase = canWriteSupabase
  ? createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

const existingHashes = new Map();
const existingManagedIds = new Set();

if (supabase) {
  const { data: existingRows } = await supabase
    .from("knowledge_chunks")
    .select("id, metadata")
    .is("tenant_id", null);

  for (const row of existingRows || []) {
    const meta = row.metadata || {};
    if (meta.managed_by === "index-knowledge-rag" || meta.source_path) {
      existingManagedIds.add(row.id);
      if (meta.content_hash) {
        existingHashes.set(row.id, String(meta.content_hash));
      }
    }
  }
}

const files = collectSourceFiles();
console.log(`📁 Localizados ${files.length} arquivos elegíveis para indexação RAG.\n`);

let totalChunks = 0;
let indexedCount = 0;
let skippedUnchanged = 0;
let embeddedCount = 0;
let deletedStale = 0;
const currentActiveIds = new Set();

for (const absPath of files) {
  const relPath = relative(process.cwd(), absPath).replace(/\\/g, "/");
  const rawContent = readFileSync(absPath, "utf-8");
  const category = resolveCategory(relPath);

  if (!ALLOWED_CATEGORIES.has(category)) {
    console.warn(`⚠️  Categoria inválida '${category}' ignorada para ${relPath}`);
    continue;
  }

  const chunks = chunkText(rawContent, 2200);
  const baseTitle =
    relPath.split("/").pop()?.replace(/\.(md|sql|ts)$/i, "").replace(/[-_]/g, " ").toUpperCase() || relPath;

  for (let idx = 0; idx < chunks.length; idx++) {
    totalChunks++;
    const chunkKey = `${relPath}#part-${idx + 1}`;
    const id = deterministicUuid(chunkKey);
    currentActiveIds.add(id);

    const title = chunks.length > 1 ? `${baseTitle} (Parte ${idx + 1}/${chunks.length})` : baseTitle;
    const content = chunks[idx];
    const contentHash = sha256(`${title}\n${category}\n${content}`);

    if (dryRun || !supabase) {
      indexedCount++;
      continue;
    }

    if (!forceReindex && existingHashes.get(id) === contentHash) {
      skippedUnchanged++;
      indexedCount++;
      continue;
    }

    const embedding = await generateEmbedding(`${title}\n\n${content}`);
    if (embedding) embeddedCount++;

    const payload = {
      id,
      title,
      content,
      category,
      metadata: {
        managed_by: "index-knowledge-rag",
        source_path: relPath,
        part: idx + 1,
        total_parts: chunks.length,
        content_hash: contentHash,
        has_embedding: Boolean(embedding),
        indexed_at: new Date().toISOString(),
        version: "4.0",
      },
      ...(embedding ? { embedding } : {}),
    };

    const { error } = await supabase.from("knowledge_chunks").upsert(payload, { onConflict: "id" });
    if (error) {
      console.warn(`  ⚠️  Erro ao persistir ${chunkKey}: ${error.message}`);
    } else {
      indexedCount++;
    }
  }
}

// Limpeza de chunks órfãos gerenciados pelo indexador quando arquivos foram removidos/encurtados
if (supabase && existingManagedIds.size > 0) {
  const staleIds = [...existingManagedIds].filter((id) => !currentActiveIds.has(id));
  if (staleIds.length > 0) {
    const { error } = await supabase.from("knowledge_chunks").delete().in("id", staleIds);
    if (!error) {
      deletedStale = staleIds.length;
    }
  }
}

console.log("---------------------------------------------------------------");
console.log(
  `📊 CHUNKS PROCESSADOS: ${indexedCount}/${totalChunks} (${files.length} arquivos) | INALTERADOS: ${skippedUnchanged} | EMBEDDINGS 768d: ${embeddedCount} | ÓRFÃOS REMOVIDOS: ${deletedStale}`
);
console.log("---------------------------------------------------------------\n");
