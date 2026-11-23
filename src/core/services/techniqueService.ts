import { createAdminClient } from "@/lib/supabase/server";

export interface CreateTechniqueInput {
  tenantId: string;
  modalityId: string;
  title: string;
  category: string; // Guarda, Passagem, Raspagem, Finalização, Queda, Defesa, etc.
  description?: string;
  videoUrl?: string;
  recommendedRankId?: string;
}

export class TechniqueService {
  /**
   * Lista técnicas cadastradas na biblioteca da academia.
   */
  static async listTechniques(tenantId: string, modalityId?: string, category?: string) {
    const supabase = createAdminClient();

    let query = supabase
      .from("techniques")
      .select(`
        id,
        title,
        category,
        description,
        video_url,
        is_active,
        created_at,
        modalities(id, name),
        ranks_config(id, rank_name, belt_color)
      `)
      .eq("tenant_id", tenantId)
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (modalityId) {
      query = query.eq("modalityId", modalityId);
    }
    if (category) {
      query = query.eq("category", category);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return data || [];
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
        description: input.description || null,
        video_url: input.videoUrl || null,
        recommended_rank_id: input.recommendedRankId || null,
        is_active: true,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }
}
