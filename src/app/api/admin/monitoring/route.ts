import { NextRequest, NextResponse } from "next/server";
import { checkSuperAdminAccess } from "@/lib/rbac";
import { verifyAdminToken } from "@/lib/authAdmin";
import { withPlatformDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!checkSuperAdminAccess(req)) {
    return NextResponse.json({ error: "Acesso restrito ao Super Admin TATAMER." }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const search = (searchParams.get("search") || "").trim().toLowerCase();
    const tenantId = searchParams.get("tenantId") || "";
    const role = searchParams.get("role") || "";
    const status = searchParams.get("status") || "";

    const data = await withPlatformDb(async (client) => {
      const [metricsRes, usersRes, logsRes] = await Promise.all([
        client.query(`
          SELECT
            (SELECT COUNT(*)::int FROM public.tenants) AS total_tenants,
            (SELECT COUNT(*)::int FROM public.tenants WHERE status = 'active') AS active_tenants,
            (SELECT COUNT(*)::int FROM public.tenants WHERE status <> 'active') AS inactive_tenants,
            (SELECT COUNT(*)::int FROM public.students WHERE status = 'active') AS active_students,
            (SELECT COUNT(*)::int FROM public.students) AS total_students,
            (SELECT COUNT(*)::int FROM public.teachers WHERE is_active = TRUE) AS active_teachers,
            (SELECT COUNT(*)::int FROM public.app_users) AS total_users
        `),
        client.query(`
          SELECT
            u.id, u.tenant_id, u.full_name, u.email, u.cpf, u.phone, u.status, u.avatar_url, u.created_at,
            t.trade_name AS tenant_name, t.slug AS tenant_slug,
            COALESCE(
              (SELECT array_agg(DISTINCT ur.role) FROM public.user_roles ur WHERE ur.user_id = u.id AND ur.tenant_id = u.tenant_id),
              ARRAY[]::text[]
            ) AS roles
          FROM public.app_users u
          LEFT JOIN public.tenants t ON t.id = u.tenant_id
          ORDER BY u.full_name ASC
          LIMIT 500
        `),
        client.query(`
          SELECT
            al.id, al.tenant_id, al.user_id, al.action, al.resource, al.payload, al.created_at,
            t.trade_name AS tenant_name
          FROM public.audit_logs al
          LEFT JOIN public.tenants t ON t.id = al.tenant_id
          ORDER BY al.created_at DESC
          LIMIT 80
        `),
      ]);

      let users = usersRes.rows.map((u: any) => ({
        ...u,
        roles: Array.isArray(u.roles) ? u.roles : [],
      }));

      if (search) {
        const digits = search.replace(/\D/g, "");
        users = users.filter(
          (u: any) =>
            u.full_name?.toLowerCase().includes(search) ||
            u.email?.toLowerCase().includes(search) ||
            u.tenant_name?.toLowerCase().includes(search) ||
            (digits && u.cpf?.includes(digits))
        );
      }
      if (tenantId && tenantId !== "all") {
        users = users.filter((u: any) => u.tenant_id === tenantId);
      }
      if (role && role !== "all") {
        users = users.filter((u: any) => u.roles.includes(role));
      }
      if (status && status !== "all") {
        users = users.filter((u: any) => u.status === status);
      }

      return {
        metrics: metricsRes.rows[0],
        users,
        auditLogs: logsRes.rows,
      };
    });

    return NextResponse.json({ success: true, ...data });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!checkSuperAdminAccess(req)) {
    return NextResponse.json({ error: "Acesso restrito ao Super Admin TATAMER." }, { status: 403 });
  }

  try {
    const token = req.cookies.get("fc_superadmin_token")?.value || "";
    const session = verifyAdminToken(token);
    const body = await req.json();
    const { userId, status, fullName, email, phone } = body;

    if (!userId) {
      return NextResponse.json({ error: "userId é obrigatório." }, { status: 400 });
    }

    await withPlatformDb(async (client) => {
      const existing = await client.query(`SELECT id, tenant_id FROM public.app_users WHERE id = $1`, [userId]);
      if (existing.rows.length === 0) throw new Error("Usuário não encontrado.");
      const tenantId = existing.rows[0].tenant_id;

      await client.query(
        `UPDATE public.app_users
         SET status = COALESCE($2, status),
             full_name = COALESCE($3, full_name),
             email = COALESCE($4, email),
             phone = COALESCE($5, phone)
         WHERE id = $1`,
        [userId, status || null, fullName?.trim() || null, email?.trim().toLowerCase() || null, phone?.trim() || null]
      );

      if (status) {
        await client.query(`UPDATE public.students SET status = $2 WHERE user_id = $1`, [userId, status]);
        await client.query(`UPDATE public.teachers SET is_active = $2 WHERE user_id = $1`, [userId, status === "active"]);
      }

      await client.query(
        `INSERT INTO public.audit_logs (tenant_id, user_id, action, resource, payload)
         VALUES ($1, $2, 'superadmin_user_updated', 'app_users', $3::jsonb)`,
        [tenantId, session?.id || null, JSON.stringify({ targetUserId: userId, status })]
      );
    });

    return NextResponse.json({ success: true, message: "Usuário atualizado globalmente." });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
