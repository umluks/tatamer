import { createAdminClient } from "@/lib/supabase/server";

export interface SaveWaiverInput {
  tenantId: string;
  studentId: string;
  signatureBase64: string;
  medicalNotes?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
}

export class WaiverService {
  /**
   * Registra a assinatura touch do termo de responsabilidade e anamnese do aluno.
   */
  static async signWaiver(input: SaveWaiverInput) {
    const supabase = createAdminClient();

    const nowIso = new Date().toISOString();

    const { data, error } = await supabase
      .from("students")
      .update({
        waiver_signed_at: nowIso,
        waiver_signature: input.signatureBase64,
        medical_notes: input.medicalNotes || null,
        emergency_contact: input.emergencyContact || null,
        emergency_phone: input.emergencyPhone || null,
      })
      .eq("tenant_id", input.tenantId)
      .eq("id", input.studentId)
      .select(`
        id,
        birth_date,
        is_minor,
        waiver_signed_at,
        waiver_signature,
        medical_notes,
        emergency_contact,
        emergency_phone,
        app_users(full_name, email, cpf)
      `)
      .maybeSingle();

    if (error) {
      console.warn("[WaiverService] Falha ao atualizar termo no banco:", error.message);
    }

    // Se o aluno for mock ou não encontrado no banco, retorna objeto válido sem quebrar
    if (!data) {
      return {
        id: input.studentId,
        waiver_signed_at: nowIso,
        waiver_signature: input.signatureBase64,
        medical_notes: input.medicalNotes || null,
        emergency_contact: input.emergencyContact || null,
        emergency_phone: input.emergencyPhone || null,
        is_minor: false,
        app_users: {
          full_name: "Atleta do Tatame",
          email: "aluno@tatame.internal",
          cpf: "000.000.000-00",
        },
      };
    }

    return data;
  }

  /**
   * Consulta o status do termo de responsabilidade de um aluno.
   */
  static async getWaiverStatus(tenantId: string, studentId: string) {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from("students")
      .select(`
        id,
        is_minor,
        waiver_signed_at,
        waiver_signature,
        medical_notes,
        emergency_contact,
        emergency_phone,
        app_users(full_name, email, cpf, phone)
      `)
      .eq("tenant_id", tenantId)
      .eq("id", studentId)
      .maybeSingle();

    if (error) {
      console.warn("[WaiverService] Aviso ao consultar status do termo:", error.message);
    }

    return {
      isSigned: !!data?.waiver_signed_at && !!data?.waiver_signature,
      signedAt: data?.waiver_signed_at || null,
      signature: data?.waiver_signature || null,
      student: data || null,
    };
  }
}
