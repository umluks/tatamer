# 💻 FIGHTCORE — TECH STACK
**Inventário e Justificativa Tecnológica da Plataforma**

---

## 1. Tabela de Tecnologias

| Categoria | Tecnologia | Versão | Justificativa Técnica |
|---|---|---|---|
| **Framework Fullstack** | Next.js | 16.4.6 | SSR ultra rápido, Turbopack, App Router e rotas de API integradas |
| **Biblioteca de UI** | React | 19.3.0 | Server Components assíncronos e hooks modernos |
| **Estilização** | Tailwind CSS | 4.3.3 | Desempenho de compilação CSS, temas dinâmicos por academia |
| **Tipagem Estática** | TypeScript | 5.x | Contratos estritos, eliminação de bugs em runtime |
| **Validação de Schemas**| Zod | 4.6.7 | Validação de payloads e sanitização em tempo de execução |
| **Ícones** | Lucide React | 1.77.0 | Pacote moderno de SVGs com renderização leve |
| **Banco de Dados** | Supabase PostgreSQL | 17 (Cloud) | RLS nativo, pgvector, alta confiabilidade e escalabilidade |
| **Busca Semântica** | pgvector | 0.8.2 | Vetores nativos no Postgres com índices HNSW para RAG |
| **PDF & Documentos** | jsPDF | 4.2.1 | Geração vetorial cliente/servidor sem depender de headless Chrome |
| **Compressão de Arquivos**| JSZip | 3.10.2 | Empacotamento de lotes de diplomas em ZIP sem gargalos no servidor |
| **Containers** | Docker | Standalone | Build multi-stage Alpine leve para produção |
| **Orquestração de Agentes**| Google Antigravity | Nativo | IDE e orquestrador AI-Native para desenvolvimento e agentes |

---

## 2. Decisões de Descarte Tecnológico Consciente
- **Sem gateway de pagamento externo inicialmente:** Evita taxas bancárias para o cliente e simplifica o fluxo com PIX Direto via BACEN EMV.
- **Sem microsserviços prematuros:** O modelo Monólito Modular garante transações atômicas no PostgreSQL e simplicidade de manutenção.
- **Sem bancos vetoriais externos (Pinecone/Milvus):** O `pgvector` nativo no PostgreSQL unifica dados relacionais e vetoriais em uma única transação ACID.
