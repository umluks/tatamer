import { createAdminClient } from "@/lib/supabase/server";
import { DiplomaService, DiplomaData } from "./diplomaService";
import { PushService } from "./pushService";

export interface CreateGraduationEventInput {
  tenantId: string;
  title: string;
  eventDate: string;
  modalityId?: string;
  masterName?: string;
  notes?: string;
  candidates: {
    studentId: string;
    modalityId: string;
    targetRankId: string;
    targetStripes: number;
  }[];
}

export class GraduationEventService {
  /**
   * Lista todos os eventos de graduação da academia.
   */
  static async listEvents(tenantId: string) {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from("graduation_events")
      .select(`
        id,
        title,
        event_date,
        modality_id,
        master_name,
        status,
        notes,
        created_at,
        modalities(name),
        graduation_event_students(
          id,
          student_id,
          target_stripes,
          is_approved,
          ranks_config(rank_name, belt_color),
          students(id, app_users(full_name, email, avatar_url))
        )
      `)
      .eq("tenant_id", tenantId)
      .order("event_date", { ascending: false });

    if (error) throw new Error(error.message);
    return data || [];
  }

  /**
   * Cria um novo evento / cerimônia de graduação com candidatos pré-selecionados.
   */
  static async createEvent(input: CreateGraduationEventInput) {
    const supabase = createAdminClient();

    // 1. Cria o evento
    const { data: event, error: eventErr } = await supabase
      .from("graduation_events")
      .insert({
        tenant_id: input.tenantId,
        title: input.title,
        event_date: input.eventDate,
        modality_id: input.modalityId || null,
        master_name: input.masterName || "Mestre Responsável",
        notes: input.notes || null,
        status: "scheduled",
      })
      .select()
      .single();

    if (eventErr) throw new Error(eventErr.message);

    // 2. Se houver candidatos, insere os vínculos
    if (input.candidates && input.candidates.length > 0) {
      const studentRows = input.candidates.map((c) => ({
        tenant_id: input.tenantId,
        event_id: event.id,
        student_id: c.studentId,
        modality_id: c.modalityId,
        target_rank_id: c.targetRankId,
        target_stripes: c.targetStripes,
        is_approved: true,
      }));

      const { error: candErr } = await supabase
        .from("graduation_event_students")
        .insert(studentRows);

      if (candErr) throw new Error(candErr.message);
    }

    return event;
  }

  /**
   * Executa a homologação em lote do evento de graduação:
   * Cria os registros em student_graduations, atualiza o status do evento para 'completed'
   * e envia notificações aos atletas.
   */
  static async executeBatchGraduation(
    tenantId: string,
    eventId: string,
    teacherId?: string
  ) {
    const supabase = createAdminClient();

    // 1. Busca os candidatos aprovados do evento
    const { data: event, error: eventErr } = await supabase
      .from("graduation_events")
      .select(`
        id,
        title,
        event_date,
        master_name,
        graduation_event_students(
          id,
          student_id,
          modality_id,
          target_rank_id,
          target_stripes,
          is_approved,
          ranks_config(rank_name, belt_color),
          modalities(name),
          students(id, user_id, app_users(full_name, email))
        )
      `)
      .eq("tenant_id", tenantId)
      .eq("id", eventId)
      .single();

    if (eventErr) throw new Error(eventErr.message);
    if (!event) throw new Error("Evento de graduação não encontrado.");

    const approvedCandidates = (event.graduation_event_students || []).filter(
      (c: any) => c.is_approved
    );

    if (approvedCandidates.length === 0) {
      throw new Error("Nenhum atleta aprovado para homologar neste evento.");
    }

    // 2. Insere as graduações na tabela oficial student_graduations
    const graduationRows = approvedCandidates.map((c: any) => ({
      tenant_id: tenantId,
      student_id: c.student_id,
      modality_id: c.modality_id,
      rank_id: c.target_rank_id,
      stripes: c.target_stripes,
      graduation_date: event.event_date,
      teacher_id: teacherId || null,
    }));

    const { data: createdGraduations, error: gradErr } = await supabase
      .from("student_graduations")
      .insert(graduationRows)
      .select();

    if (gradErr) throw new Error(gradErr.message);

    // 3. Atualiza o status do evento para 'completed'
    await supabase
      .from("graduation_events")
      .update({ status: "completed" })
      .eq("id", eventId);

    // 4. Envia notificações push para os alunos graduados
    for (const c of (approvedCandidates as any[])) {
      try {
        const studentObj: any = Array.isArray(c.students) ? c.students[0] : c.students;
        const rankObj: any = Array.isArray(c.ranks_config) ? c.ranks_config[0] : c.ranks_config;
        const userId = studentObj?.user_id;
        if (userId) {
          const rankLabel = c.target_stripes > 0
            ? `${rankObj?.rank_name} (${c.target_stripes}º Grau)`
            : rankObj?.rank_name;

          await PushService.sendToUser(userId, {
            title: `🥋 Cerimônia de Graduação Homologada!`,
            body: `Parabéns! Sua graduação para ${rankLabel} no evento "${event.title}" foi confirmada pelo mestre!`,
            url: `/academia/portal/aluno`,
            tag: `event-grad-${eventId}`,
          }, tenantId);
        }
      } catch (err) {
        console.warn("[BatchGraduation] Falha ao enviar push para aluno:", err);
      }
    }

    return {
      success: true,
      graduatedCount: createdGraduations?.length || 0,
      graduations: createdGraduations,
    };
  }

  /**
   * Gera o arquivo ZIP com todos os diplomas formatados dos alunos do evento.
   */
  static async generateEventZip(tenantId: string, eventId: string) {
    const supabase = createAdminClient();

    const { data: tenant } = await supabase
      .from("tenants")
      .select("trade_name, slug")
      .eq("id", tenantId)
      .single();

    const { data: event } = await supabase
      .from("graduation_events")
      .select(`
        id,
        title,
        event_date,
        master_name,
        graduation_event_students(
          id,
          target_stripes,
          is_approved,
          ranks_config(rank_name),
          modalities(name),
          students(app_users(full_name))
        )
      `)
      .eq("tenant_id", tenantId)
      .eq("id", eventId)
      .single();

    if (!tenant || !event) throw new Error("Dados da academia ou do evento não encontrados.");

    const diplomasData: DiplomaData[] = (event.graduation_event_students || [])
      .filter((c: any) => c.is_approved)
      .map((c: any) => ({
        academyName: tenant.trade_name,
        studentName: c.students?.app_users?.full_name || "Atleta",
        modalityName: c.modalities?.name || "Arte Marcial",
        rankName: c.ranks_config?.rank_name || "Faixa",
        stripes: c.target_stripes,
        graduationDate: event.event_date,
        teacherName: event.master_name || "Mestre / Professor",
      }));

    if (diplomasData.length === 0) {
      throw new Error("Não há atletas aprovados neste evento para emissão de diplomas.");
    }

    const zipBlob = await DiplomaService.generateBatchDiplomasZip(diplomasData);
    return {
      zipBlob,
      filename: `cerimonia_${event.title.replace(/\s+/g, "_")}_${event.event_date}.zip`,
    };
  }
}
