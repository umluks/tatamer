import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkSuperAdminAccess } from "@/lib/rbac";
import { verifyAdminToken } from "@/lib/authAdmin";
import { withPlatformDb } from "@/lib/db";
import { parseRequestBody } from "@/lib/validation";

export const dynamic = "force-dynamic";

const BillingActionSchema = z
  .object({
    action: z.string().trim().min(2, "Ação de faturamento obrigatória."),
  })
  .passthrough();

export async function GET(req: NextRequest) {
  if (!checkSuperAdminAccess(req)) {
    return NextResponse.json({ error: "Acesso restrito ao Super Admin TATAMER." }, { status: 403 });
  }

  try {
    const data = await withPlatformDb(async (client) => {
      const [tenantsRes, plansRes, invoicesRes, historyRes] = await Promise.all([
        client.query(`
          SELECT
            t.id, t.slug, t.trade_name, t.legal_name, t.status, t.billing_status,
            t.trial_ends_at, t.subscription_plan_id, t.created_at,
            sp.name AS plan_name, sp.slug AS plan_slug, COALESCE(sp.monthly_price, 0)::float AS plan_price
          FROM public.tenants t
          LEFT JOIN public.subscription_plans sp ON sp.id = t.subscription_plan_id
          ORDER BY t.trade_name ASC
        `),
        client.query(`
          SELECT id, name, slug, description, monthly_price::float AS monthly_price,
                 max_students, max_teachers, max_units, is_active
          FROM public.subscription_plans
          ORDER BY monthly_price ASC
        `),
        client.query(`
          SELECT
            si.id, si.tenant_id, si.plan_id, si.reference_month, si.amount::float AS amount,
            si.due_date, si.paid_at, si.status, si.payment_method, si.notes, si.created_at,
            t.trade_name AS tenant_name, t.slug AS tenant_slug,
            sp.name AS plan_name
          FROM public.saas_invoices si
          JOIN public.tenants t ON t.id = si.tenant_id
          LEFT JOIN public.subscription_plans sp ON sp.id = si.plan_id
          ORDER BY si.due_date DESC, si.created_at DESC
          LIMIT 200
        `),
        client.query(`
          SELECT
            sh.id, sh.tenant_id, sh.previous_status, sh.new_status, sh.reason, sh.created_at,
            t.trade_name AS tenant_name,
            p1.name AS previous_plan_name,
            p2.name AS new_plan_name,
            pa.full_name AS changed_by_name
          FROM public.subscription_history sh
          JOIN public.tenants t ON t.id = sh.tenant_id
          LEFT JOIN public.subscription_plans p1 ON p1.id = sh.previous_plan_id
          LEFT JOIN public.subscription_plans p2 ON p2.id = sh.new_plan_id
          LEFT JOIN public.platform_admins pa ON pa.id = sh.changed_by
          ORDER BY sh.created_at DESC
          LIMIT 100
        `),
      ]);

      const todayStr = new Date().toISOString().split("T")[0];
      const invoices = invoicesRes.rows.map((inv: any) => {
        const dueStr = inv.due_date instanceof Date ? inv.due_date.toISOString().split("T")[0] : String(inv.due_date).split("T")[0];
        let effStatus = inv.status;
        if (effStatus === "pending" && dueStr < todayStr) {
          effStatus = "overdue";
        }
        return { ...inv, due_date: dueStr, status: effStatus };
      });

      const realMrr = tenantsRes.rows
        .filter((t: any) => t.status === "active" && t.billing_status !== "cancelled" && t.billing_status !== "suspended")
        .reduce((acc: number, t: any) => acc + Number(t.plan_price || 0), 0);

      let totalReceived = 0;
      let totalPending = 0;
      let totalOverdue = 0;
      for (const inv of invoices) {
        if (inv.status === "paid") totalReceived += Number(inv.amount || 0);
        else if (inv.status === "overdue") totalOverdue += Number(inv.amount || 0);
        else if (inv.status === "pending") totalPending += Number(inv.amount || 0);
      }

      const billed = totalReceived + totalPending + totalOverdue;
      const defaultRate = billed > 0 ? Math.round((totalOverdue / billed) * 1000) / 10 : 0;

      return {
        kpis: {
          realMrr,
          totalReceived,
          totalPending,
          totalOverdue,
          defaultRate,
          activeSubscriptions: tenantsRes.rows.filter((t: any) => t.status === "active").length,
          trialSubscriptions: tenantsRes.rows.filter((t: any) => t.billing_status === "trial" || t.status === "trial").length,
          overdueSubscriptions: tenantsRes.rows.filter((t: any) => t.billing_status === "overdue").length,
        },
        tenants: tenantsRes.rows,
        plans: plansRes.rows,
        invoices,
        history: historyRes.rows,
      };
    });

    return NextResponse.json({ success: true, ...data });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!checkSuperAdminAccess(req)) {
    return NextResponse.json({ error: "Acesso restrito ao Super Admin TATAMER." }, { status: 403 });
  }

  try {
    const token = req.cookies.get("fc_superadmin_token")?.value || "";
    const session = verifyAdminToken(token);
    const parsed = await parseRequestBody(req, BillingActionSchema);
    if (!parsed.success) return parsed.response;
    const body = parsed.data as Record<string, any>;
    const { action } = body;

    if (action === "create_invoice") {
      const { tenantId, planId, referenceMonth, amount, dueDate, notes } = body;
      const numAmount = Number(amount);
      if (!tenantId || !dueDate || !Number.isFinite(numAmount) || numAmount <= 0) {
        return NextResponse.json(
          { error: "Academia, vencimento e valor maior que zero são obrigatórios." },
          { status: 400 }
        );
      }

      const invoice = await withPlatformDb(async (client) => {
        const refMonth = referenceMonth || String(dueDate).slice(0, 7);
        const { rows } = await client.query(
          `INSERT INTO public.saas_invoices (tenant_id, plan_id, reference_month, amount, due_date, status, notes)
           VALUES ($1, $2, $3, $4, $5, 'pending', $6)
           RETURNING *`,
          [tenantId, planId || null, refMonth, numAmount, dueDate, notes || null]
        );
        await client.query(
          `INSERT INTO public.audit_logs (tenant_id, user_id, action, resource, payload)
           VALUES ($1, $2, 'saas_invoice_created', 'saas_invoices', $3::jsonb)`,
          [tenantId, session?.id || null, JSON.stringify({ amount: numAmount, dueDate, refMonth })]
        );
        return rows[0];
      });

      return NextResponse.json({ success: true, invoice });
    }

    if (action === "mark_paid") {
      const { invoiceId, paymentMethod, notes } = body;
      if (!invoiceId) {
        return NextResponse.json({ error: "invoiceId é obrigatório." }, { status: 400 });
      }

      const invoice = await withPlatformDb(async (client) => {
        const cur = await client.query(`SELECT id, tenant_id, status FROM public.saas_invoices WHERE id = $1`, [invoiceId]);
        if (cur.rows.length === 0) throw new Error("Cobrança da plataforma não encontrada.");
        if (cur.rows[0].status === "paid") throw new Error("Esta cobrança já foi quitada.");
        if (cur.rows[0].status === "cancelled") throw new Error("Não é possível baixar uma cobrança cancelada.");

        const { rows } = await client.query(
          `UPDATE public.saas_invoices
           SET status = 'paid', paid_at = NOW(), payment_method = $2, notes = COALESCE($3, notes)
           WHERE id = $1
           RETURNING *`,
          [invoiceId, paymentMethod || "pix_direct", notes || null]
        );
        await client.query(
          `UPDATE public.tenants SET billing_status = 'active', status = 'active', updated_at = NOW() WHERE id = $1`,
          [cur.rows[0].tenant_id]
        );
        await client.query(
          `INSERT INTO public.audit_logs (tenant_id, user_id, action, resource, payload)
           VALUES ($1, $2, 'saas_invoice_paid', 'saas_invoices', $3::jsonb)`,
          [cur.rows[0].tenant_id, session?.id || null, JSON.stringify({ invoiceId, paymentMethod: paymentMethod || "pix_direct" })]
        );
        return rows[0];
      });

      return NextResponse.json({ success: true, invoice });
    }

    if (action === "cancel_invoice") {
      const { invoiceId, reason } = body;
      const invoice = await withPlatformDb(async (client) => {
        const cur = await client.query(`SELECT id, tenant_id, status, notes FROM public.saas_invoices WHERE id = $1`, [invoiceId]);
        if (cur.rows.length === 0) throw new Error("Cobrança não encontrada.");
        if (cur.rows[0].status === "paid") throw new Error("Não é possível cancelar cobrança já quitada.");

        const nextNotes = reason ? `${cur.rows[0].notes ? cur.rows[0].notes + " | " : ""}Cancelada: ${reason}` : cur.rows[0].notes;
        const { rows } = await client.query(
          `UPDATE public.saas_invoices SET status = 'cancelled', notes = $2 WHERE id = $1 RETURNING *`,
          [invoiceId, nextNotes || null]
        );
        return rows[0];
      });
      return NextResponse.json({ success: true, invoice });
    }

    if (action === "update_subscription") {
      const { tenantId, newPlanId, billingStatus, trialEndsAt, reason } = body;
      if (!tenantId) return NextResponse.json({ error: "tenantId é obrigatório." }, { status: 400 });

      await withPlatformDb(async (client) => {
        const curRes = await client.query(
          `SELECT id, subscription_plan_id, billing_status, status FROM public.tenants WHERE id = $1`,
          [tenantId]
        );
        if (curRes.rows.length === 0) throw new Error("Academia não encontrada.");
        const cur = curRes.rows[0];

        const nextStatus =
          billingStatus === "suspended"
            ? "suspended"
            : billingStatus === "cancelled"
            ? "cancelled"
            : billingStatus === "trial"
            ? "trial"
            : "active";

        await client.query(
          `UPDATE public.tenants
           SET subscription_plan_id = COALESCE($2, subscription_plan_id),
               billing_status = COALESCE($3, billing_status),
               status = $4,
               trial_ends_at = $5,
               updated_at = NOW()
           WHERE id = $1`,
          [tenantId, newPlanId || null, billingStatus || null, nextStatus, trialEndsAt || null]
        );

        await client.query(
          `INSERT INTO public.subscription_history (
             tenant_id, previous_plan_id, new_plan_id, previous_status, new_status, changed_by, reason
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            tenantId,
            cur.subscription_plan_id || null,
            newPlanId || cur.subscription_plan_id || null,
            cur.billing_status || cur.status,
            billingStatus || nextStatus,
            session?.id || null,
            reason || "Atualização administrativa de assinatura",
          ]
        );

        await client.query(
          `INSERT INTO public.audit_logs (tenant_id, user_id, action, resource, payload)
           VALUES ($1, $2, 'subscription_updated', 'tenants', $3::jsonb)`,
          [tenantId, session?.id || null, JSON.stringify({ newPlanId, billingStatus, trialEndsAt, reason })]
        );
      });

      return NextResponse.json({ success: true, message: "Assinatura da academia atualizada e registrada no histórico." });
    }

    return NextResponse.json({ error: "Ação financeira inválida." }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
