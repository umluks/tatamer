import { withTenantDb } from "@/lib/db";

export interface CreateTechniqueInput {
  tenantId: string;
  modalityId: string;
  title: string;
  category: string;
  curriculumFamily?: string;
  difficultyLevel?: string;
  description?: string;
  videoUrl?: string;
  recommendedRankId?: string | null;
}

export interface UpdateTechniqueInput {
  modalityId?: string;
  title?: string;
  category?: string;
  curriculumFamily?: string;
  difficultyLevel?: string;
  description?: string | null;
  videoUrl?: string | null;
  recommendedRankId?: string | null;
  isActive?: boolean;
}

export interface CurriculumNode {
  family: string;
  techniques: any[];
}

export interface CurriculumBeltLevel {
  rankId: string | null;
  rankName: string;
  beltColor: string;
  orderIndex: number;
  families: CurriculumNode[];
  totalTechniques: number;
}

/**
 * Normaliza e valida URLs de vídeo (aceita YouTube, Vimeo ou links HTTPS seguros).
 */
export function normalizeVideoUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const trimmed = rawUrl.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      throw new Error("A URL do vídeo deve começar com http:// ou https://.");
    }
    return trimmed;
  } catch {
    throw new Error("Informe uma URL de vídeo válida (ex: https://www.youtube.com/watch?v=...).");
  }
}

export class TechniqueService {
  /**
   * Lista técnicas cadastradas na biblioteca da academia (com RLS ativo).
   */
  static async listTechniques(
    tenantId: string,
    modalityId?: string,
    category?: string,
    curriculumFamily?: string,
    includeInactive: boolean = false
  ) {
    return withTenantDb(tenantId, async (client) => {
      const params: any[] = [tenantId];
      let filters = "";

      if (!includeInactive) {
        filters += " AND t.is_active = TRUE";
      }
      if (modalityId) {
        params.push(modalityId);
        filters += ` AND t.modality_id = $${params.length}`;
      }
      if (category) {
        params.push(category);
        filters += ` AND t.category = $${params.length}`;
      }
      if (curriculumFamily) {
        params.push(curriculumFamily);
        filters += ` AND t.curriculum_family = $${params.length}`;
      }

      const { rows } = await client.query(
        `SELECT
           t.id, t.tenant_id, t.modality_id, t.title, t.category,
           t.curriculum_family, t.difficulty_level, t.description,
           t.video_url, t.recommended_rank_id, t.is_active, t.created_at,
           m.name AS modality_name,
           r.rank_name, r.belt_color, r.order_index
         FROM public.techniques t
         LEFT JOIN public.modalities m ON m.id = t.modality_id
         LEFT JOIN public.ranks_config r ON r.id = t.recommended_rank_id
         WHERE t.tenant_id = $1 ${filters}
         ORDER BY t.created_at DESC`,
        params
      );

      return rows.map((r: any) => ({
        id: r.id,
        tenant_id: r.tenant_id,
        modality_id: r.modality_id,
        title: r.title,
        category: r.category,
        curriculum_family: r.curriculum_family,
        difficulty_level: r.difficulty_level,
        description: r.description,
        video_url: r.video_url,
        recommended_rank_id: r.recommended_rank_id,
        is_active: r.is_active,
        created_at: r.created_at,
        modalities: r.modality_name ? { id: r.modality_id, name: r.modality_name } : null,
        ranks_config: r.rank_name
          ? { id: r.recommended_rank_id, rank_name: r.rank_name, belt_color: r.belt_color, order_index: r.order_index }
          : null,
      }));
    });
  }

  /**
   * Retorna a Árvore Curricular Pedagógica estruturada por Faixa e Família de Técnicas.
   */
  static async getCurriculumTree(tenantId: string, modalityId: string): Promise<CurriculumBeltLevel[]> {
    const ranks = await withTenantDb(tenantId, async (client) => {
      const { rows } = await client.query(
        `SELECT id, rank_name, belt_color, order_index
         FROM public.ranks_config
         WHERE tenant_id = $1 AND modality_id = $2 AND is_active = TRUE
         ORDER BY order_index ASC`,
        [tenantId, modalityId]
      );
      return rows;
    });

    let techniques = await this.listTechniques(tenantId, modalityId);

    if (techniques.length === 0 && ranks.length > 0) {
      const modName = await withTenantDb(tenantId, async (client) => {
        const { rows } = await client.query(
          `SELECT name FROM public.modalities WHERE id = $1 AND tenant_id = $2`,
          [modalityId, tenantId]
        );
        return rows[0]?.name || null;
      });
      if (modName) {
        await this.seedDefaultCurriculum(tenantId, modalityId, modName);
        techniques = await this.listTechniques(tenantId, modalityId);
      }
    }

    const tree: CurriculumBeltLevel[] = [];
    const generalTechs = techniques.filter((t: any) => !t.ranks_config);
    if (generalTechs.length > 0) {
      tree.push(this.groupTechniquesByFamily(null, "Fundamentos Gerais", "#71717A", 0, generalTechs));
    }

    for (const rank of ranks) {
      const rankTechs = techniques.filter((t: any) => t.ranks_config?.id === rank.id);
      tree.push(this.groupTechniquesByFamily(rank.id, rank.rank_name, rank.belt_color, rank.order_index, rankTechs));
    }

    return tree;
  }

  private static groupTechniquesByFamily(
    rankId: string | null,
    rankName: string,
    beltColor: string,
    orderIndex: number,
    techs: any[]
  ): CurriculumBeltLevel {
    const familyMap = new Map<string, any[]>();
    for (const tech of techs) {
      const fam = tech.curriculum_family || tech.category || "Fundamentos";
      const list = familyMap.get(fam) || [];
      list.push(tech);
      familyMap.set(fam, list);
    }

    const families: CurriculumNode[] = [];
    familyMap.forEach((items, family) => {
      families.push({ family, techniques: items });
    });

    return {
      rankId,
      rankName,
      beltColor,
      orderIndex,
      families,
      totalTechniques: techs.length,
    };
  }

  /**
   * Cadastra nova técnica no currículo pedagógico da academia (RLS ativo).
   */
  static async createTechnique(input: CreateTechniqueInput) {
    const title = (input.title || "").trim();
    if (!title) {
      throw new Error("O título da técnica é obrigatório.");
    }
    if (!input.modalityId) {
      throw new Error("Selecione uma modalidade para a técnica.");
    }

    const safeVideoUrl = normalizeVideoUrl(input.videoUrl);

    return withTenantDb(input.tenantId, async (client) => {
      // Valida que a modalidade pertence à academia
      const modCheck = await client.query(
        `SELECT id, name FROM public.modalities WHERE id = $1 AND tenant_id = $2`,
        [input.modalityId, input.tenantId]
      );
      if (modCheck.rows.length === 0) {
        throw new Error("Modalidade inválida ou não pertence a esta academia.");
      }

      if (input.recommendedRankId) {
        const rankCheck = await client.query(
          `SELECT id FROM public.ranks_config WHERE id = $1 AND tenant_id = $2`,
          [input.recommendedRankId, input.tenantId]
        );
        if (rankCheck.rows.length === 0) {
          throw new Error("Faixa recomendada não pertence a esta academia.");
        }
      }

      const category = (input.category || "Fundamentos").trim();
      const curriculumFamily = (input.curriculumFamily || category).trim();
      const difficultyLevel = (input.difficultyLevel || "Iniciante").trim();

      const { rows } = await client.query(
        `INSERT INTO public.techniques (
           tenant_id, modality_id, title, category, curriculum_family,
           difficulty_level, description, video_url, recommended_rank_id, is_active
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE)
         RETURNING *`,
        [
          input.tenantId,
          input.modalityId,
          title,
          category,
          curriculumFamily,
          difficultyLevel,
          input.description?.trim() || null,
          safeVideoUrl,
          input.recommendedRankId || null,
        ]
      );

      const created = rows[0];
      return {
        ...created,
        modalities: { id: input.modalityId, name: modCheck.rows[0].name },
      };
    });
  }

  /**
   * Atualiza uma técnica existente da academia (RLS ativo).
   */
  static async updateTechnique(tenantId: string, techniqueId: string, input: UpdateTechniqueInput) {
    const safeVideoUrl = input.videoUrl !== undefined ? normalizeVideoUrl(input.videoUrl) : undefined;

    return withTenantDb(tenantId, async (client) => {
      const existing = await client.query(
        `SELECT * FROM public.techniques WHERE id = $1 AND tenant_id = $2`,
        [techniqueId, tenantId]
      );
      if (existing.rows.length === 0) {
        throw new Error("Técnica não encontrada nesta academia.");
      }

      const cur = existing.rows[0];
      const nextModalityId = input.modalityId ?? cur.modality_id;
      const nextTitle = input.title !== undefined ? input.title.trim() : cur.title;
      if (!nextTitle) throw new Error("O título da técnica é obrigatório.");

      const { rows } = await client.query(
        `UPDATE public.techniques
         SET modality_id = $3,
             title = $4,
             category = $5,
             curriculum_family = $6,
             difficulty_level = $7,
             description = $8,
             video_url = $9,
             recommended_rank_id = $10,
             is_active = $11
         WHERE id = $1 AND tenant_id = $2
         RETURNING *`,
        [
          techniqueId,
          tenantId,
          nextModalityId,
          nextTitle,
          input.category !== undefined ? input.category.trim() : cur.category,
          input.curriculumFamily !== undefined ? input.curriculumFamily.trim() : cur.curriculum_family,
          input.difficultyLevel !== undefined ? input.difficultyLevel.trim() : cur.difficulty_level,
          input.description !== undefined ? (input.description?.trim() || null) : cur.description,
          safeVideoUrl !== undefined ? safeVideoUrl : cur.video_url,
          input.recommendedRankId !== undefined ? (input.recommendedRankId || null) : cur.recommended_rank_id,
          input.isActive !== undefined ? input.isActive : cur.is_active,
        ]
      );

      return rows[0];
    });
  }

  /**
   * Inativa (exclusão lógica segura) ou remove uma técnica da academia (RLS ativo).
   */
  static async deleteTechnique(tenantId: string, techniqueId: string) {
    return withTenantDb(tenantId, async (client) => {
      const { rowCount } = await client.query(
        `UPDATE public.techniques SET is_active = FALSE WHERE id = $1 AND tenant_id = $2`,
        [techniqueId, tenantId]
      );
      if (!rowCount) {
        throw new Error("Técnica não encontrada nesta academia.");
      }
      return { success: true };
    });
  }

  /**
   * Semeia currículo oficial padrão para BJJ, Judô, Muay Thai ou Boxe se a biblioteca estiver vazia.
   */
  static async seedDefaultCurriculum(tenantId: string, modalityId: string, modalityName: string) {
    await withTenantDb(tenantId, async (client) => {
      const { rows: ranks } = await client.query(
        `SELECT id, rank_name, order_index
         FROM public.ranks_config
         WHERE tenant_id = $1 AND modality_id = $2
         ORDER BY order_index ASC`,
        [tenantId, modalityId]
      );

      const whiteRank = ranks[0]?.id || null;
      const blueRank = ranks[1]?.id || null;
      const purpleRank = ranks[2]?.id || null;

      const lowerMod = modalityName.toLowerCase();
      const defaults: any[] = [];

      if (lowerMod.includes("jiu-jitsu") || lowerMod.includes("bjj")) {
        defaults.push(
          { title: "Defesa Pessoal: Saída da Gravata e Postura", category: "Defesa Pessoal", curriculum_family: "Defesa Pessoal", difficulty_level: "Iniciante", recommended_rank_id: whiteRank, description: "Gerenciamento de distância e bloqueio de cabeçada na gravata lateral." },
          { title: "Rolamentos e Amortecimento de Quedas (Ukemi)", category: "Fundamentos", curriculum_family: "Fundamentos", difficulty_level: "Iniciante", recommended_rank_id: whiteRank, description: "Rolamento de frente, costas e amortecimento lateral protegendo cervical." },
          { title: "Raspagem Tesoura da Guarda Fechada", category: "Raspagens", curriculum_family: "Guarda Fechada", difficulty_level: "Iniciante", recommended_rank_id: whiteRank, description: "Dominando manga e gola oposta com bloqueio de joelho de base." },
          { title: "Passagem de Guarda Toreando Clássica", category: "Passagens de Guarda", curriculum_family: "Passagem de Guarda", difficulty_level: "Iniciante", recommended_rank_id: whiteRank, description: "Controle duplo de calça na altura dos joelhos e deslocamento lateral de quadril." },
          { title: "Armlock da Guarda Fechada", category: "Finalizações", curriculum_family: "Ataques da Guarda", difficulty_level: "Iniciante", recommended_rank_id: whiteRank, description: "Isolamento do braço com fuga de quadril e pressão adutora nas costelas." },
          { title: "Estrangulamento Cruzado da Montada", category: "Finalizações", curriculum_family: "Controle Posicional", difficulty_level: "Iniciante", recommended_rank_id: whiteRank, description: "Pegadas fundas com os 4 dedos por dentro nas duas golas." },
          { title: "Raspagem De La Riva para as Costas (Berimbolo Básico)", category: "Raspagens", curriculum_family: "Guardas Abertas", difficulty_level: "Intermediário", recommended_rank_id: blueRank, description: "Gancho ativo com inversão de quadril e pegada no calcanhar." },
          { title: "Passagem de Guarda Emborcada (Over-Under)", category: "Passagens de Guarda", curriculum_family: "Passagem de Pressão", difficulty_level: "Intermediário", recommended_rank_id: blueRank, description: "Pressão de ombro no diafragma e avanço contínuo em diagonal." },
          { title: "Triângulo com Variação para Omoplata", category: "Finalizações", curriculum_family: "Ataques da Guarda", difficulty_level: "Intermediário", recommended_rank_id: purpleRank, description: "Ajuste fino de ângulo a 90 graus com puxada de canela." }
        );
      } else if (lowerMod.includes("judô") || lowerMod.includes("judo")) {
        defaults.push(
          { title: "O-Soto-Gari (Grande Ceifa Externa)", category: "Quedas (Takedowns)", curriculum_family: "Dai-ikkyo (Gokyo)", difficulty_level: "Iniciante", recommended_rank_id: whiteRank, description: "Projeção arquetípica com desequilíbrio para trás e ceifa firme na perna de apoio." },
          { title: "De-Ashi-Harai (Varredura do Pé que Avança)", category: "Quedas (Takedowns)", curriculum_family: "Dai-ikkyo (Gokyo)", difficulty_level: "Iniciante", recommended_rank_id: whiteRank, description: "Varredura no instante milimétrico em que o pé do oponente toca o tatame." },
          { title: "Seoi-Nage (Projeção por Cima do Ombro)", category: "Quedas (Takedowns)", curriculum_family: "Dai-ikkyo (Gokyo)", difficulty_level: "Intermediário", recommended_rank_id: blueRank, description: "Entrada rápida com flexão de joelhos e pivô de 180 graus nas costas do adversário." }
        );
      } else if (lowerMod.includes("muay thai") || lowerMod.includes("boxe")) {
        defaults.push(
          { title: "Jab e Direto com Alinhamento de Quadril", category: "Golpes", curriculum_family: "Striking Fundamental", difficulty_level: "Iniciante", recommended_rank_id: whiteRank, description: "Linha reta com retorno imediato da luva para proteção da têmpora." },
          { title: "Chute Circular Médio (Teep & Roundhouse)", category: "Chutes", curriculum_family: "Pernas e Distância", difficulty_level: "Iniciante", recommended_rank_id: whiteRank, description: "Giro completo sobre a bola do pé de base e rotação de ombro." },
          { title: "Clinch Tailandês com Controle de Nuca (Plum)", category: "Clinch", curriculum_family: "Clinch & Cotovelos", difficulty_level: "Intermediário", recommended_rank_id: blueRank, description: "Palma com palma no topo da cabeça e joelhadas diagonais no tronco." }
        );
      }

      for (const d of defaults) {
        await client.query(
          `INSERT INTO public.techniques (
             tenant_id, modality_id, title, category, curriculum_family,
             difficulty_level, description, recommended_rank_id, is_active
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE)`,
          [
            tenantId,
            modalityId,
            d.title,
            d.category,
            d.curriculum_family,
            d.difficulty_level,
            d.description,
            d.recommended_rank_id,
          ]
        );
      }
    });
  }
}
