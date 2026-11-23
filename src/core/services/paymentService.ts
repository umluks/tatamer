import { createAdminClient } from "@/lib/supabase/server";
import { generatePixPayload, cleanPixKey } from "@/lib/pix";

export interface PixSettings {
  keyType: "cpf" | "cnpj" | "email" | "phone" | "random";
  pixKey: string;
  receiverName: string;
  city: string;
  amount?: number;
  qrCodeCustomImageUrl?: string;
}

export interface CreateInvoiceInput {
  tenantId: string;
  studentId: string;
  amount: number;
  dueDate: string;
  notes?: string;
}

export class PaymentService {
  /**
   * Salva as configurações de Chave PIX da Academia.
   */
  static async savePixSettings(tenantId: string, settings: PixSettings) {
    const supabase = createAdminClient();

    const { data: tenant, error: fetchErr } = await supabase
      .from("tenants")
      .select("contact_info")
      .eq("id", tenantId)
      .single();

    if (fetchErr) throw new Error(fetchErr.message);

    const updatedContact = {
      ...(tenant?.contact_info || {}),
      pix_settings: settings,
    };

    const { error } = await supabase
      .from("tenants")
      .update({ contact_info: updatedContact })
      .eq("id", tenantId);

    if (error) throw new Error(error.message);
    return { success: true, settings };
  }

  /**
   * Retorna as configurações de Chave PIX da Academia.
   */
  static async getPixSettings(tenantId: string): Promise<PixSettings | null> {
    const supabase = createAdminClient();

    const { data: tenant, error } = await supabase
      .from("tenants")
      .select("contact_info, trade_name")
      .eq("id", tenantId)
      .single();

    if (error || !tenant) return null;

    const contact = tenant.contact_info as any;
    if (contact?.pix_settings) {
      return contact.pix_settings as PixSettings;
    }

    return null;
  }

  /**
   * Emite uma nova fatura/cobrança avulsa para um aluno.
   */
  static async createInvoice(input: CreateInvoiceInput) {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from("invoices")
      .insert({
        tenant_id: input.tenantId,
        student_id: input.studentId,
        amount: input.amount,
        due_date: input.dueDate,
        status: "pending",
        notes: input.notes || null,
      })
      .select(`
        id,
        amount,
        due_date,
        status,
        notes,
        created_at,
        students(
          id,
          app_users(full_name, email, cpf)
        )
      `)
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  /**
   * Lista faturas do tenant com filtros e atualização automática de status vencido.
   */
  static async listInvoices(tenantId: string, status?: string) {
    const supabase = createAdminClient();

    let query = supabase
      .from("invoices")
      .select(`
        id,
        amount,
        due_date,
        paid_at,
        status,
        payment_method,
        notes,
        created_at,
        students(
          id,
          app_users(full_name, email, cpf, phone)
        )
      `)
      .eq("tenant_id", tenantId)
      .order("due_date", { ascending: false });

    if (status) {
      query = query.eq("status", status);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    const todayStr = new Date().toISOString().split("T")[0];

    // Mapeia e atualiza visualmente status de atrasadas se estiverem pendentes após vencimento
    const mapped = (data || []).map((inv: any) => {
      let currentStatus = inv.status;
      if (currentStatus === "pending" && inv.due_date < todayStr) {
        currentStatus = "overdue";
      }
      return {
        ...inv,
        status: currentStatus,
      };
    });

    return mapped;
  }

  /**
   * Baixa manual de fatura (PIX Direto, Dinheiro, Cartão no Balcão).
   */
  static async markInvoiceAsPaid(
    tenantId: string,
    invoiceId: string,
    method: "pix_direct" | "cash" | "card_manual",
    notes?: string
  ) {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from("invoices")
      .update({
        status: "paid",
        paid_at: new Date().toISOString(),
        payment_method: method,
        notes: notes || undefined,
      })
      .eq("tenant_id", tenantId)
      .eq("id", invoiceId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  /**
   * Gera o código Copia e Cola PIX oficial para uma fatura específica.
   */
  static async getInvoicePixPayload(tenantId: string, invoiceId: string) {
    const supabase = createAdminClient();

    const [pixSettings, { data: invoice }] = await Promise.all([
      this.getPixSettings(tenantId),
      supabase
        .from("invoices")
        .select("id, amount, due_date, students(app_users(full_name))")
        .eq("tenant_id", tenantId)
        .eq("id", invoiceId)
        .single(),
    ]);

    if (!pixSettings || !pixSettings.pixKey) {
      throw new Error("A chave PIX da academia ainda não foi configurada nas configurações financeiras.");
    }

    if (!invoice) {
      throw new Error("Fatura não encontrada.");
    }

    const payload = generatePixPayload({
      key: pixSettings.pixKey,
      keyType: pixSettings.keyType,
      receiverName: pixSettings.receiverName || "ACADEMIA",
      city: pixSettings.city || "BRASIL",
      amount: Number(invoice.amount),
      reference: `FAT${invoice.id.substring(0, 8)}`,
    });

    return {
      pixKey: pixSettings.pixKey,
      receiverName: pixSettings.receiverName,
      amount: Number(invoice.amount),
      pixCopyAndPaste: payload,
      customQrCodeUrl: pixSettings.qrCodeCustomImageUrl || null,
    };
  }

  /**
   * Relatórios Financeiros Consolidados do Mês.
   */
  static async getFinancialReports(tenantId: string) {
    const supabase = createAdminClient();
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split("T")[0];
    const todayStr = now.toISOString().split("T")[0];

    const { data: invoices, error } = await supabase
      .from("invoices")
      .select("amount, status, paid_at, due_date")
      .eq("tenant_id", tenantId)
      .gte("due_date", firstDay)
      .lte("due_date", lastDay);

    if (error) throw new Error(error.message);

    let totalPaid = 0;
    let totalPending = 0;
    let totalOverdue = 0;
    let countPaid = 0;
    let countPending = 0;
    let countOverdue = 0;

    (invoices || []).forEach((inv: any) => {
      const amt = Number(inv.amount);
      if (inv.status === "paid") {
        totalPaid += amt;
        countPaid++;
      } else if (inv.status === "overdue" || (inv.status === "pending" && inv.due_date < todayStr)) {
        totalOverdue += amt;
        countOverdue++;
      } else {
        totalPending += amt;
        countPending++;
      }
    });

    const totalBilled = totalPaid + totalPending + totalOverdue;
    const defaultRate = totalBilled > 0 ? (totalOverdue / totalBilled) * 100 : 0;

    return {
      period: now.toLocaleString("pt-BR", { month: "long", year: "numeric" }),
      totalPaid,
      totalPending,
      totalOverdue,
      totalBilled,
      defaultRate: Math.round(defaultRate * 10) / 10,
      counts: {
        paid: countPaid,
        pending: countPending,
        overdue: countOverdue,
        total: (invoices || []).length,
      },
    };
  }
}
