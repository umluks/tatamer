import { createAdminClient } from "@/lib/supabase/server";

export interface CreateTechniqueInput {
  tenantId: string;
  modalityId: string;
  title: string;
  category: string; // Guarda, Passagem, Raspagem, Finalização, Queda, Defesa, etc.
  curriculumFamily?: string;
  difficultyLevel?: string;
  description?: string;
  videoUrl?: string;
  recommendedRankId?: string;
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

export class TechniqueService {
  /**
   * Lista técnicas cadastradas na biblioteca da academia.
   */
  static async listTechniques(
    tenantId: string,
    modalityId?: string,
    category?: string,
    curriculumFamily?: string
  ) {
    const supabase = createAdminClient();

    let query = supabase
      .from("techniques")
      .select(`
        id,
        title,
        category,
        curriculum_family,
        difficulty_level,
        description,
        video_url,
        is_active,
        created_at,
        modalities(id, name),
        ranks_config(id, rank_name, belt_color, order_index)
      `)
      .eq("tenant_id", tenantId)
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (modalityId) {
      query = query.eq("modality_id", modalityId);
    }
    if (category) {
      query = query.eq("category", category);
    }
    if (curriculumFamily) {
      query = query.eq("curriculum_family", curriculumFamily);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return data || [];
  }

  /**
   * Retorna a Árvore Curricular Pedagógica estruturada por Faixa e Família de Técnicas.
   */
  static async getCurriculumTree(tenantId: string, modalityId: string): Promise<CurriculumBeltLevel[]> {
    const supabase = createAdminClient();

    // 1. Busca as faixas da modalidade
    const { data: ranks, error: rankErr } = await supabase
      .from("ranks_config")
      .select("id, rank_name, belt_color, order_index")
      .eq("tenant_id", tenantId)
      .eq("modality_id", modalityId)
      .eq("is_active", true)
      .order("order_index", { ascending: true });

    if (rankErr) throw new Error(rankErr.message);

    // 2. Busca todas as técnicas da modalidade
    const techniques = await this.listTechniques(tenantId, modalityId);

    // Se não tiver técnicas cadastradas para esta modalidade, realiza o seed pedagógico automático
    if (techniques.length === 0 && ranks && ranks.length > 0) {
      const { data: modality } = await supabase.from("modalities").select("name").eq("id", modalityId).single();
      if (modality) {
        await this.seedDefaultCurriculum(tenantId, modalityId, modality.name);
        return this.getCurriculumTree(tenantId, modalityId);
      }
    }

    // 3. Monta a árvore por faixa
    const tree: CurriculumBeltLevel[] = [];

    // Nível Geral / Fundamentos (sem faixa específica)
    const generalTechs = techniques.filter((t: any) => !t.ranks_config);
    if (generalTechs.length > 0) {
      tree.push(this.groupTechniquesByFamily(null, "Fundamentos Gerais", "#71717A", 0, generalTechs));
    }

    for (const rank of ranks || []) {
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
   * Cadastra nova técnica no currículo pedagógico da academia.
   */
  static async createTechnique(input: CreateTechniqueInput) {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from("techniques")
      .insert({
        tenant_id: input.tenantId,
        modality_id: input.modalityId,
        title: input.title,
        category: input.category,
        curriculum_family: input.curriculumFamily || input.category || "Fundamentos",
        difficulty_level: input.difficultyLevel || "Iniciante",
        description: input.description || null,
        video_url: input.videoUrl || null,
        recommended_rank_id: input.recommendedRankId || null,
        is_active: true,
      })
      .select(`
        *,
        modalities(name),
        ranks_config(rank_name, belt_color)
      `)
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  /**
   * Semeia currículo oficial padrão para BJJ, Judô, Muay Thai ou Boxe se a biblioteca estiver vazia.
   */
  static async seedDefaultCurriculum(tenantId: string, modalityId: string, modalityName: string) {
    const supabase = createAdminClient();

    const { data: ranks } = await supabase
      .from("ranks_config")
      .select("id, rank_name, order_index")
      .eq("tenant_id", tenantId)
      .eq("modality_id", modalityId)
      .order("order_index", { ascending: true });

    const whiteRank = ranks?.[0]?.id;
    const blueRank = ranks?.[1]?.id;
    const purpleRank = ranks?.[2]?.id;

    const lowerMod = modalityName.toLowerCase();
    const defaults: any[] = [];

    if (lowerMod.includes("jiu-jitsu") || lowerMod.includes("bjj")) {
      defaults.push(
        { title: "Defesa Pessoal: Saída da Gravata e Postura", category: "Defesa Pessoal", curriculum_family: "Defesa Pessoal", difficulty_level: "Iniciante", recommended_rank_id: whiteRank, description: "Gerenciamento de distância e bloqueio de cabeçada na gravata lateral." },
        { title: "Rolamentos e Amortecimento de Quedas (Ukemi)", category: "Fundamentos", curriculum_family: "Fundamentos", difficulty_level: "Iniciante", recommended_rank_id: whiteRank, description: "Rolamento de frente, costas e amortecimento lateral protegendo cervical." },
        { title: "Raspagem Tesoura da Guarda Fechada", category: "Raspagem", curriculum_family: "Guarda Fechada", difficulty_level: "Iniciante", recommended_rank_id: whiteRank, description: "Dominando manga e gola oposta com bloqueio de joelho de base." },
        { title: "Passagem de Guarda Toreando Clássica", category: "Passagem", curriculum_family: "Passagem de Guarda", difficulty_level: "Iniciante", recommended_rank_id: whiteRank, description: "Controle duplo de calça na altura dos joelhos e deslocamento lateral de quadril." },
        { title: "Armlock da Guarda Fechada", category: "Finalização", curriculum_family: "Ataques da Guarda", difficulty_level: "Iniciante", recommended_rank_id: whiteRank, description: "Isolamento do braço com fuga de quadril e pressão adutora nas costelas." },
        { title: "Estrangulamento Cruzado da Montada", category: "Finalização", curriculum_family: "Controle Posicional", difficulty_level: "Iniciante", recommended_rank_id: whiteRank, description: "Pegadas fundas com os 4 dedos por dentro nas duas golas." },
        { title: "Raspagem De La Riva para as Costas (Berimbolo Básico)", category: "Raspagem", curriculum_family: "Guardas Abertas", difficulty_level: "Intermediário", recommended_rank_id: blueRank, description: "Gancho ativo com inversão de quadril e pegada no calcanhar." },
        { title: "Passagem de Guarda Emborcada (Over-Under)", category: "Passagem", curriculum_family: "Passagem de Pressão", difficulty_level: "Intermediário", recommended_rank_id: blueRank, description: "Pressão de ombro no diafragma e avanço contínuo em diagonal." },
        { title: "Triângulo com Variação para Omoplata", category: "Finalização", curriculum_family: "Ataques da Guarda", difficulty_level: "Intermediário", recommended_rank_id: purpleRank, description: "Ajuste fino de ângulo a 90 graus com puxada de canela." }
      );
    } else if (lowerMod.includes("judô") || lowerMod.includes("judo")) {
      defaults.push(
        { title: "O-Soto-Gari (Grande Ceifa Externa)", category: "Quedas", curriculum_family: "Dai-ikkyo (Gokyo)", difficulty_level: "Iniciante", recommended_rank_id: whiteRank, description: "Projeção arquetípica com desequilíbrio para trás e ceifa firme na perna de apoio." },
        { title: "De-Ashi-Harai (Varredura do Pé que Avança)", category: "Quedas", curriculum_family: "Dai-ikkyo (Gokyo)", difficulty_level: "Iniciante", recommended_rank_id: whiteRank, description: "Varredura no instante milimétrico em que o pé do oponente toca o tatame." },
        { title: "Seoi-Nage (Projeção por Cima do Ombro)", category: "Quedas", curriculum_family: "Dai-ikkyo (Gokyo)", difficulty_level: "Intermediário", recommended_rank_id: blueRank, description: "Entrada rápida com flexão de joelhos e pivô de 180 graus nas costas do adversário." }
      );
    } else if (lowerMod.includes("muay thai") || lowerMod.includes("boxe")) {
      defaults.push(
        { title: "Jab e Direto com Alinhamento de Quadril", category: "Golpes", curriculum_family: "Striking Fundamental", difficulty_level: "Iniciante", recommended_rank_id: whiteRank, description: "Linha reta com retorno imediato da luva para proteção da têmpora." },
        { title: "Chute Circular Médio (Teep & Roundhouse)", category: "Chutes", curriculum_family: "Pernas e Distância", difficulty_level: "Iniciante", recommended_rank_id: whiteRank, description: "Giro completo sobre a bola do pé de base e rotação de ombro." },
        { title: "Clinch Tailandês com Controle de Nuca (Plum)", category: "Clinch", curriculum_family: "Clinch & Cotovelos", difficulty_level: "Intermediário", recommended_rank_id: blueRank, description: "Palma com palma no topo da cabeça e joelhadas diagonais no tronco." }
      );
    }

    if (defaults.length > 0) {
      const rows = defaults.map((d) => ({
        tenant_id: tenantId,
        modality_id: modalityId,
        is_active: true,
        ...d,
      }));
      await supabase.from("techniques").insert(rows);
    }
  }
}
