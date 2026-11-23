/**
 * ==============================================================================
 * FIGHTCORE — HARNESS RAG: INDEXADOR DE CONHECIMENTO CONTÍNUO
 * ==============================================================================
 * Lê toda a base normativa e arquitetural em .gemini/knowledge/ e sincroniza
 * na tabela 'knowledge_chunks' do Supabase Cloud (pgvector).
 */

import { readdirSync, readFileSync, existsSync } from "fs";
import { resolve, join } from "path";
import { createClient } from "@supabase/supabase-js";

// Carrega variáveis do .env.local
const envPath = resolve(process.cwd(), ".env.local");
let supabaseUrl = "";
let serviceKey = "";

if (existsSync(envPath)) {
  const envContent = readFileSync(envPath, "utf-8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.startsWith("NEXT_PUBLIC_SUPABASE_URL=")) {
      supabaseUrl = trimmed.split("=")[1].replace(/["']/g, "").trim();
    }
    if (trimmed.startsWith("SUPABASE_SERVICE_ROLE_KEY=")) {
      serviceKey = trimmed.split("=")[1].replace(/["']/g, "").trim();
    }
  }
}

console.log("🧠  ===============================================================");
console.log("🧠  FIGHTCORE RAG INDEXER — SINCRONIZAÇÃO DE CONHECIMENTO");
console.log("🧠  ===============================================================\n");

if (!supabaseUrl || !serviceKey) {
  console.warn("⚠️  Credenciais do Supabase Cloud não encontradas no .env.local. Executando em modo local.");
}

const supabase = createClient(supabaseUrl, serviceKey);

const knowledgeDir = resolve(process.cwd(), ".gemini/knowledge");
const files = readdirSync(knowledgeDir).filter((f) => f.endsWith(".md"));

console.log(`📁 Localizados ${files.length} documentos em .gemini/knowledge/:\n`);

let indexedCount = 0;

for (const file of files) {
  const filePath = join(knowledgeDir, file);
  const content = readFileSync(filePath, "utf-8");
  const title = file.replace(".md", "").replace(/-/g, " ").toUpperCase();
  
  let category = "general";
  if (file.includes("cbjj") || file.includes("rules")) category = "martial_arts_rules";
  else if (file.includes("schema") || file.includes("database")) category = "database_schema";
  else if (file.includes("codebase") || file.includes("architecture")) category = "codebase_architecture";
  else if (file.includes("business")) category = "business_rules";

  console.log(`- Processando [${category}]: ${file}...`);

  try {
    // Insere ou atualiza chunk de conhecimento no Supabase
    const { error } = await supabase.from("knowledge_chunks").upsert(
      {
        id: `chunk_${file.replace(".md", "").replace(/[^a-zA-Z0-9_]/g, "_")}`,
        title,
        content: content.substring(0, 4000), // Primeiro segmento indexável
        category,
        metadata: {
          filename: file,
          indexed_at: new Date().toISOString(),
          version: "2.0"
        }
      },
      { onConflict: "id" }
    );

    if (error) {
      console.warn(`  ⚠️  Erro ao persistir ${file}: ${error.message}`);
    } else {
      console.log(`  ✅ Sincronizado com sucesso no Supabase.`);
      indexedCount++;
    }
  } catch (err) {
    console.warn(`  ⚠️  Exceção na sincronização de ${file}: ${err.message}`);
  }
}

console.log("\n---------------------------------------------------------------");
console.log(`📊 TOTAL INDEXADO: ${indexedCount}/${files.length} documentos na tabela 'knowledge_chunks'.`);
console.log("---------------------------------------------------------------\n");
