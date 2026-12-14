import { createAdminClient } from "@/lib/supabase/server";
import { withTenantDb } from "@/lib/db";
import { generatePixPayload } from "@/lib/pix";
import { WhatsAppService } from "@/core/services/whatsappService";
import { PushService } from "@/core/services/pushService";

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
  discountAmount?: number;
  discountReason?: string;
  isScholarship?: boolean;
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
   * Emite uma nova fatura/cobrança para um aluno da própria academia (RLS ativo).
   */
  static async createInvoice(input: CreateInvoiceInput) {
    const baseAmount = Number(input.amount);
    const discountAmount = Math.max(0, Number(input.discountAmount || 0));
    const netAmount = Math.max(0, Number((baseAmount - discountAmount).toFixed(2)));

    if (!Number.isFinite(baseAmount) || baseAmount <= 0) {
      throw new Error("O valor da cobrança deve ser maior que zero.");
    }
    if (!input.isScholarship && netAmount <= 0) {
      throw new Error("O valor líquido após desconto deve ser maior que zero, exceto para bolsas integrais.");
    }
    if (!input.dueDate) {
      throw new Error("A data de vencimento é obrigatória.");
    }

    const initialStatus = input.isScholarship && netAmount === 0 ? "waived" : "pending";

    return withTenantDb(input.tenantId, async (client) => {
      // Garante que o aluno pertence ao tenant informado
      const studentCheck = await client.query(
        `SELECT s.id, u.full_name, u.email, u.cpf
         FROM public.students s
         JOIN public.app_users u ON u.id = s.user_id
         WHERE s.id = $1 AND s.tenant_id = $2`,
        [input.studentId, input.tenantId]
      );
      if (studentCheck.rows.length === 0) {
        throw new Error("Aluno não encontrado nesta academia.");
      }

      const { rows } = await client.query(
        `INSERT INTO public.invoices (tenant_id, student_id, amount, discount_amount, discount_reason, due_date, status, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id, tenant_id, student_id, amount, discount_amount, discount_reason, due_date, paid_at, status, payment_method, notes, created_at`,
        [
          input.tenantId,
          input.studentId,
          netAmount,
          discountAmount,
          input.discountReason?.trim() || null,
          input.dueDate,
          initialStatus,
          input.notes || null,
        ]
      );

      const inv = rows[0];
      const st = studentCheck.rows[0];
      return {
        ...inv,
        students: {
          id: st.id,
          app_users: {
            full_name: st.full_name,
            email: st.email,
            cpf: st.cpf,
          },
        },
      };
    });
  }

  /**
   * Gera mensalidades em lote para todos os alunos ativos que ainda não possuem fatura no mês de referência (YYYY-MM).
   */
  static async generateMonthlyBatchInvoices(
    tenantId: string,
    amount: number,
    dueDate: string,
    referenceMonth: string,
    notes?: string
  ) {
    const amountNum = Number(amount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      throw new Error("O valor padrão da mensalidade deve ser maior que zero.");
    }
    if (!dueDate || !/^\d{4}-\d{2}$/.test(referenceMonth)) {
      throw new Error("Informe o vencimento e o mês de referência no formato YYYY-MM.");
    }

    return withTenantDb(tenantId, async (client) => {
      const { rows: activeStudents } = await client.query(
        `SELECT s.id
         FROM public.students s
         WHERE s.tenant_id = $1
           AND s.status = 'active'
           AND NOT EXISTS (
             SELECT 1 FROM public.invoices i
             WHERE i.tenant_id = $1
               AND i.student_id = s.id
               AND to_char(i.due_date, 'YYYY-MM') = $2
               AND i.status <> 'cancelled'
           )`,
        [tenantId, referenceMonth]
      );

      if (activeStudents.length === 0) {
        return { createdCount: 0, skippedAll: true };
      }

      const defaultNote = notes?.trim() || `Mensalidade referente a ${referenceMonth}`;
      let createdCount = 0;

      for (const st of activeStudents) {
        await client.query(
          `INSERT INTO public.invoices (tenant_id, student_id, amount, due_date, status, notes)
           VALUES ($1, $2, $3, $4, 'pending', $5)`,
          [tenantId, st.id, amountNum, dueDate, defaultNote]
        );
        createdCount += 1;
      }

      return { createdCount, skippedAll: false };
    });
  }

  /**
   * Lista faturas do tenant com isolamento RLS e marca vencidas em tempo real.
   */
  static async listInvoices(tenantId: string, status?: string) {
    return withTenantDb(tenantId, async (client) => {
      const params: any[] = [tenantId];
      let statusFilter = "";
      if (status && status !== "all") {
        if (status === "overdue") {
          statusFilter = ` AND (i.status = 'overdue' OR (i.status = 'pending' AND i.due_date < CURRENT_DATE))`;
        } else {
          params.push(status);
          statusFilter = ` AND i.status = $${params.length}`;
        }
      }

      const { rows } = await client.query(
        `SELECT
           i.id, i.amount, i.discount_amount, i.discount_reason, i.due_date, i.paid_at, i.status, i.payment_method, i.notes, i.created_at, i.student_id,
           u.full_name, u.email, u.cpf, u.phone
         FROM public.invoices i
         JOIN public.students s ON s.id = i.student_id
         JOIN public.app_users u ON u.id = s.user_id
         WHERE i.tenant_id = $1 ${statusFilter}
         ORDER BY i.due_date DESC, i.created_at DESC`,
        params
      );

      const todayStr = new Date().toISOString().split("T")[0];
      return rows.map((r: any) => {
        const dueDateStr = r.due_date instanceof Date ? r.due_date.toISOString().split("T")[0] : String(r.due_date).split("T")[0];
        let currentStatus = r.status;
        if (currentStatus === "pending" && dueDateStr < todayStr) {
          currentStatus = "overdue";
        }
        return {
          id: r.id,
          student_id: r.student_id,
          amount: Number(r.amount),
          discount_amount: Number(r.discount_amount || 0),
          discount_reason: r.discount_reason || null,
          due_date: dueDateStr,
          paid_at: r.paid_at,
          status: currentStatus,
          payment_method: r.payment_method,
          notes: r.notes,
          created_at: r.created_at,
          students: {
            id: r.student_id,
            app_users: {
              full_name: r.full_name,
              email: r.email,
              cpf: r.cpf,
              phone: r.phone,
            },
          },
        };
      });
    });
  }

  /**
   * Lista faturas exclusivas de um aluno (com isolamento RLS).
   */
  static async listStudentInvoices(tenantId: string, studentId: string) {
    return withTenantDb(tenantId, async (client) => {
      const { rows } = await client.query(
        `SELECT id, amount, due_date, paid_at, status, payment_method, notes, created_at
         FROM public.invoices
         WHERE tenant_id = $1 AND student_id = $2
         ORDER BY due_date DESC, created_at DESC`,
        [tenantId, studentId]
      );
      const todayStr = new Date().toISOString().split("T")[0];
      return rows.map((r: any) => {
        const dueDateStr = r.due_date instanceof Date ? r.due_date.toISOString().split("T")[0] : String(r.due_date).split("T")[0];
        let currentStatus = r.status;
        if (currentStatus === "pending" && dueDateStr < todayStr) {
          currentStatus = "overdue";
        }
        return {
          ...r,
          amount: Number(r.amount),
          due_date: dueDateStr,
          status: currentStatus,
        };
      });
    });
  }

  /**
   * Baixa manual de fatura (PIX Direto, Dinheiro, Cartão no Balcão) com validação de estado.
   */
  static async markInvoiceAsPaid(
    tenantId: string,
    invoiceId: string,
    method: "pix_direct" | "cash" | "card_manual",
    notes?: string
  ) {
    const allowedMethods = ["pix_direct", "cash", "card_manual"];
    if (!allowedMethods.includes(method)) {
      throw new Error("Forma de pagamento inválida para confirmação.");
    }

    const data = await withTenantDb(tenantId, async (client) => {
      const existing = await client.query(
        `SELECT id, status FROM public.invoices WHERE id = $1 AND tenant_id = $2`,
        [invoiceId, tenantId]
      );
      if (existing.rows.length === 0) {
        throw new Error("Fatura não encontrada nesta academia.");
      }
      if (existing.rows[0].status === "paid") {
        throw new Error("Esta cobrança já está quitada.");
      }
      if (existing.rows[0].status === "cancelled") {
        throw new Error("Não é possível quitar uma cobrança cancelada.");
      }

      const { rows } = await client.query(
        `UPDATE public.invoices
         SET status = 'paid',
             paid_at = NOW(),
             payment_method = $3,
             notes = COALESCE($4, notes)
         WHERE id = $1 AND tenant_id = $2
         RETURNING id, tenant_id, student_id, amount, due_date, paid_at, status, payment_method, notes`,
        [invoiceId, tenantId, method, notes || null]
      );

      await client.query(
        `INSERT INTO public.audit_logs (tenant_id, action, resource, payload)
         VALUES ($1, 'invoice_paid', 'invoices', $2::jsonb)`,
        [tenantId, JSON.stringify({ invoiceId, method, amount: rows[0].amount })]
      );

      return rows[0];
    });

    this.sendPaymentReceiptNotification(tenantId, data).catch((err) => {
      console.warn("[PaymentService] Falha não-bloqueante no envio de recibo:", err);
    });

    return data;
  }

  /**
   * Cancela uma cobrança pendente ou vencida preservando histórico.
   */
  static async cancelInvoice(tenantId: string, invoiceId: string, reason?: string) {
    return withTenantDb(tenantId, async (client) => {
      const existing = await client.query(
        `SELECT id, status, notes FROM public.invoices WHERE id = $1 AND tenant_id = $2`,
        [invoiceId, tenantId]
      );
      if (existing.rows.length === 0) {
        throw new Error("Fatura não encontrada nesta academia.");
      }
      if (existing.rows[0].status === "paid") {
        throw new Error("Não é possível cancelar uma cobrança já quitada.");
      }
      const nextNotes = reason ? `${existing.rows[0].notes ? existing.rows[0].notes + " | " : ""}Cancelada: ${reason}` : existing.rows[0].notes;
      const { rows } = await client.query(
        `UPDATE public.invoices SET status = 'cancelled', notes = $3 WHERE id = $1 AND tenant_id = $2 RETURNING *`,
        [invoiceId, tenantId, nextNotes || null]
      );
      return rows[0];
    });
  }

  /**
   * Envia o Recibo Oficial de Pagamento via WhatsApp e Push Notification para o aluno / responsável.
   */
  static async sendPaymentReceiptNotification(tenantId: string, invoice: any) {
    if (!invoice || !invoice.student_id) return;
    const supabase = createAdminClient();

    const [tenantRes, studentRes] = await Promise.all([
      supabase.from("tenants").select("trade_name, slug").eq("id", tenantId).maybeSingle(),
      supabase.from("students").select(`
        id,
        is_minor,
        app_users(id, full_name, phone),
        student_guardians(
          guardians(
            app_users(full_name, phone)
          )
        )
      `).eq("id", invoice.student_id).maybeSingle(),
    ]);

    const tenant = tenantRes.data;
    const student = studentRes.data;
    if (!tenant || !student) return;

    const academyName = tenant.trade_name || "Tatame";
    const studentName = (student.app_users as any)?.full_name || "Atleta";
    const rawAmount = Number(invoice.amount || 0);
    const formattedAmount = rawAmount.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

    let targetPhone = (student.app_users as any)?.phone;
    let targetName = studentName;

    if (student.is_minor && (student.student_guardians as any)?.[0]?.guardians?.app_users?.phone) {
      targetPhone = (student.student_guardians as any)[0].guardians.app_users.phone;
      targetName = (student.student_guardians as any)[0].guardians.app_users.full_name || `Pais de ${studentName}`;
    }

    const receiptMessage =
      `🥋 *${academyName.toUpperCase()} | RECIBO DE PAGAMENTO*\n\n` +
      `Olá, *${targetName}*!\n\n` +
      `✓ Confirmamos com sucesso a baixa do pagamento no valor de *${formattedAmount}* referente à mensalidade do tatame.\n\n` +
      `Data: ${new Date().toLocaleDateString("pt-BR")}\n` +
      `Status: *Quitado / Aprovado*\n\n` +
      `Muito obrigado por fortalecer o nosso tatame e manter sua disciplina em dia! Nos vemos no tatame! Oss.\n\n` +
      `_Comprovante digital emitido automaticamente pela plataforma TATAMER._`;

    if (targetPhone) {
      await WhatsAppService.sendTextMessage(targetPhone, receiptMessage, tenantId);
    }

    const userId = (student.app_users as any)?.id;
    if (userId) {
      await PushService.sendToUser(userId, {
        title: `✓ Pagamento Confirmado!`,
        body: `Sua mensalidade de ${formattedAmount} foi confirmada na ${academyName}.`,
        url: `/academia/${tenant.slug}/aluno`,
        tag: `receipt-${invoice.id}`,
      }, tenantId);
    }
  }

  /**
   * Gera o código Copia e Cola PIX oficial exclusivamente quando a academia possui PIX configurado.
   */
  static async getInvoicePixPayload(tenantId: string, invoiceId: string) {
    const supabase = createAdminClient();

    const [{ data: tenant }, invoice] = await Promise.all([
      supabase
        .from("tenants")
        .select("id, trade_name, contact_info")
        .eq("id", tenantId)
        .maybeSingle(),
      withTenantDb(tenantId, async (client) => {
        const { rows } = await client.query(
          `SELECT i.id, i.amount, i.due_date, i.status, i.notes, u.full_name AS student_name
           FROM public.invoices i
           JOIN public.students s ON s.id = i.student_id
           JOIN public.app_users u ON u.id = s.user_id
           WHERE i.tenant_id = $1 AND i.id = $2`,
          [tenantId, invoiceId]
        );
        return rows[0] || null;
      }),
    ]);

    if (!tenant) {
      throw new Error("Academia não encontrada.");
    }
    if (!invoice) {
      throw new Error("Cobrança não encontrada para esta academia.");
    }

    const activePixSettings = (tenant.contact_info as any)?.pix_settings as PixSettings | undefined;
    const configuredKey = activePixSettings?.pixKey?.trim() || "";
    const customQrCodeUrl = activePixSettings?.qrCodeCustomImageUrl || null;
    const academyName = tenant.trade_name || "Academia";
    const receiverName = activePixSettings?.receiverName?.trim() || academyName;
    const amount = Number(invoice.amount);

    if (!configuredKey && !customQrCodeUrl) {
      return {
        hasPixConfigured: false,
        academyName,
        receiverName,
        amount,
        dueDate: invoice.due_date,
        pixKey: null,
        keyType: null,
        pixCopyAndPaste: null,
        customQrCodeUrl: null,
        message: "A academia ainda não cadastrou uma chave PIX para recebimento. Entre em contato com a secretaria.",
      };
    }

    const refId = invoice.id.substring(0, 8);
    const payload = configuredKey
      ? generatePixPayload({
          key: configuredKey,
          keyType: activePixSettings?.keyType || "email",
          receiverName,
          city: activePixSettings?.city || "BRASIL",
          amount,
          reference: `FAT${refId}`,
        })
      : null;

    return {
      hasPixConfigured: true,
      academyName,
      receiverName,
      amount,
      dueDate: invoice.due_date,
      pixKey: configuredKey || null,
      keyType: activePixSettings?.keyType || null,
      pixCopyAndPaste: payload,
      customQrCodeUrl,
    };
  }

  /**
   * Relatórios Financeiros Consolidados do Mês e Histórico por Competência (RLS ativo).
   */
  static async getFinancialReports(tenantId: string) {
    return withTenantDb(tenantId, async (client) => {
      const now = new Date();
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split("T")[0];
      const todayStr = now.toISOString().split("T")[0];

      const { rows: allInvoices } = await client.query(
        `SELECT amount, status, paid_at, due_date
         FROM public.invoices
         WHERE tenant_id = $1
         ORDER BY due_date DESC`,
        [tenantId]
      );

      let totalPaid = 0;
      let totalPending = 0;
      let totalOverdue = 0;
      let countPaid = 0;
      let countPending = 0;
      let countOverdue = 0;

      const historyMap = new Map<string, { month: string; paid: number; pending: number; overdue: number; total: number }>();

      for (const inv of allInvoices) {
        const amt = Number(inv.amount || 0);
        const dueStr = inv.due_date instanceof Date ? inv.due_date.toISOString().split("T")[0] : String(inv.due_date).split("T")[0];
        const ym = dueStr.slice(0, 7);

        if (inv.status !== "cancelled") {
          const bucket = historyMap.get(ym) || { month: ym, paid: 0, pending: 0, overdue: 0, total: 0 };
          if (inv.status === "paid") {
            bucket.paid += amt;
          } else if (inv.status === "overdue" || (inv.status === "pending" && dueStr < todayStr)) {
            bucket.overdue += amt;
          } else {
            bucket.pending += amt;
          }
          bucket.total += amt;
          historyMap.set(ym, bucket);
        }

        if (dueStr >= firstDay && dueStr <= lastDay && inv.status !== "cancelled") {
          if (inv.status === "paid") {
            totalPaid += amt;
            countPaid++;
          } else if (inv.status === "overdue" || (inv.status === "pending" && dueStr < todayStr)) {
            totalOverdue += amt;
            countOverdue++;
          } else {
            totalPending += amt;
            countPending++;
          }
        }
      }

      const totalBilled = totalPaid + totalPending + totalOverdue;
      const defaultRate = totalBilled > 0 ? (totalOverdue / totalBilled) * 100 : 0;

      const monthlyHistory = Array.from(historyMap.values())
        .sort((a, b) => b.month.localeCompare(a.month))
        .slice(0, 12);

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
          total: countPaid + countPending + countOverdue,
        },
        monthlyHistory,
      };
    });
  }
}
