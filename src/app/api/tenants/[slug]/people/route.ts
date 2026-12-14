import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { checkFinancialAccess, checkTenantAccess } from "@/lib/rbac";
import { hashPassword, generateTempPassword } from "@/lib/authAdmin";
import { withPlatformDb } from "@/lib/db";

const ptBrCollator = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const access = checkTenantAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") || "").trim().toLowerCase();
    const roleFilter = (searchParams.get("role") || "").trim();
    const statusFilter = (searchParams.get("status") || "").trim();

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();
    if (!tenant) {
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    const people = await withPlatformDb(async (client) => {
      const { rows } = await client.query(
        `SELECT
           u.id,
           u.full_name,
           u.email,
           u.cpf,
           u.phone,
           u.status,
           u.avatar_url,
           u.created_at,
           COALESCE(
             (SELECT array_agg(DISTINCT ur.role) FROM public.user_roles ur WHERE ur.user_id = u.id AND ur.tenant_id = u.tenant_id),
             ARRAY[]::text[]
           ) AS roles,
           s.id AS student_id,
           s.birth_date,
           s.photo_url AS student_photo_url,
           s.status AS student_status,
           t.id AS teacher_id,
           t.biography,
           t.federation_registry,
           t.photo_url AS teacher_photo_url,
           t.is_active AS teacher_is_active,
           g.id AS guardian_id,
           (SELECT COUNT(*)::int FROM public.classes c WHERE c.teacher_id = t.id) AS classes_count,
           (SELECT COUNT(*)::int FROM public.invoices i WHERE i.student_id = s.id) AS invoices_count,
           (SELECT COUNT(*)::int FROM public.attendances a WHERE a.student_id = s.id) AS attendances_count
         FROM public.app_users u
         LEFT JOIN public.students s ON s.user_id = u.id AND s.tenant_id = u.tenant_id
         LEFT JOIN public.teachers t ON t.user_id = u.id AND t.tenant_id = u.tenant_id
         LEFT JOIN public.guardians g ON g.user_id = u.id AND g.tenant_id = u.tenant_id
         WHERE u.tenant_id = $1`,
        [tenant.id]
      );

      return rows.map((r: any) => {
        const roles: string[] = Array.isArray(r.roles) ? r.roles : [];
        if (r.student_id && !roles.includes("student")) roles.push("student");
        if (r.teacher_id && !roles.includes("teacher")) roles.push("teacher");
        if (r.guardian_id && !roles.includes("guardian")) roles.push("guardian");

        const effectivePhoto = r.avatar_url || r.student_photo_url || r.teacher_photo_url || null;
        return {
          id: r.id,
          fullName: r.full_name,
          email: r.email,
          cpf: r.cpf,
          phone: r.phone,
          status: r.status || "active",
          avatarUrl: effectivePhoto,
          roles,
          studentId: r.student_id || null,
          teacherId: r.teacher_id || null,
          guardianId: r.guardian_id || null,
          birthDate: r.birth_date || null,
          biography: r.biography || null,
          federationRegistry: r.federation_registry || null,
          dependencies: {
            classes: r.classes_count || 0,
            invoices: r.invoices_count || 0,
            attendances: r.attendances_count || 0,
          },
          createdAt: r.created_at,
        };
      });
    });

    let filtered = people;
    if (search) {
      const digits = search.replace(/\D/g, "");
      filtered = filtered.filter(
        (p) =>
          p.fullName?.toLowerCase().includes(search) ||
          p.email?.toLowerCase().includes(search) ||
          (digits && p.cpf?.includes(digits))
      );
    }
    if (roleFilter && roleFilter !== "all") {
      filtered = filtered.filter((p) => p.roles.includes(roleFilter));
    }
    if (statusFilter && statusFilter !== "all") {
      filtered = filtered.filter((p) => p.status === statusFilter);
    }

    filtered.sort((a, b) => ptBrCollator.compare(a.fullName || "", b.fullName || ""));

    return NextResponse.json({ success: true, people: filtered });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const access = checkFinancialAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 403 });
    }

    const body = await request.json();
    const {
      fullName,
      email,
      cpf,
      phone,
      role,
      password,
      birthDate,
      biography,
      federationRegistry,
      guardianName,
      guardianPhone,
    } = body;

    if (!fullName?.trim() || !email?.trim()) {
      return NextResponse.json({ success: false, error: "Nome completo e e-mail são obrigatórios." }, { status: 400 });
    }

    const allowedRoles = ["tenant_admin", "teacher", "student", "guardian"];
    const targetRole = allowedRoles.includes(role) ? role : "student";
    const cleanEmail = email.trim().toLowerCase();
    const cleanCpf = cpf ? cpf.replace(/\D/g, "") : null;

    if (cleanCpf && cleanCpf.length !== 11) {
      return NextResponse.json({ success: false, error: "CPF inválido. Informe 11 dígitos." }, { status: 400 });
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();
    if (!tenant) {
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    const result = await withPlatformDb(async (client) => {
      // Verifica duplicidade por e-mail ou CPF na mesma academia
      const dupCheck = await client.query(
        `SELECT id, full_name, email, cpf
         FROM public.app_users
         WHERE tenant_id = $1 AND (LOWER(email) = $2 OR ($3::text IS NOT NULL AND cpf = $3))
         LIMIT 1`,
        [tenant.id, cleanEmail, cleanCpf]
      );

      let userId: string;
      let linkedExisting = false;

      if (dupCheck.rows.length > 0) {
        const existing = dupCheck.rows[0];
        // Se já possui o mesmo papel, bloqueia criação duplicada
        const roleCheck = await client.query(
          `SELECT 1 FROM public.user_roles WHERE tenant_id = $1 AND user_id = $2 AND role = $3`,
          [tenant.id, existing.id, targetRole]
        );
        if (roleCheck.rows.length > 0) {
          throw new Error(`Já existe um cadastro para ${existing.full_name} (${existing.email}) com este perfil nesta academia.`);
        }
        userId = existing.id;
        linkedExisting = true;
      } else {
        const rawPassword = password && String(password).trim().length >= 6 ? String(password).trim() : generateTempPassword(12);
        const passwordHash = hashPassword(rawPassword);

        const { rows: insertedUsers } = await client.query(
          `INSERT INTO public.app_users (tenant_id, email, full_name, cpf, phone, password_hash, status)
           VALUES ($1, $2, $3, $4, $5, $6, 'active')
           RETURNING id`,
          [tenant.id, cleanEmail, fullName.trim(), cleanCpf, phone?.trim() || null, passwordHash]
        );
        userId = insertedUsers[0].id;
      }

      await client.query(
        `INSERT INTO public.user_roles (tenant_id, user_id, role)
         VALUES ($1, $2, $3)
         ON CONFLICT DO NOTHING`,
        [tenant.id, userId, targetRole]
      );

      if (targetRole === "teacher") {
        const tchCheck = await client.query(
          `SELECT id FROM public.teachers WHERE tenant_id = $1 AND user_id = $2`,
          [tenant.id, userId]
        );
        if (tchCheck.rows.length === 0) {
          await client.query(
            `INSERT INTO public.teachers (tenant_id, user_id, biography, federation_registry, is_active)
             VALUES ($1, $2, $3, $4, TRUE)`,
            [tenant.id, userId, biography?.trim() || null, federationRegistry?.trim() || null]
          );
        }
      } else if (targetRole === "student") {
        const stdCheck = await client.query(
          `SELECT id FROM public.students WHERE tenant_id = $1 AND user_id = $2`,
          [tenant.id, userId]
        );
        if (stdCheck.rows.length === 0) {
          const validBirth = birthDate || "1995-01-01";
          const bDate = new Date(`${validBirth}T12:00:00`);
          const now = new Date();
          let age = now.getFullYear() - bDate.getFullYear();
          if (now.getMonth() < bDate.getMonth() || (now.getMonth() === bDate.getMonth() && now.getDate() < bDate.getDate())) {
            age -= 1;
          }
          const isMinor = Number.isFinite(age) ? age < 18 : false;
          if (isMinor && (!guardianName?.trim() || !guardianPhone?.trim())) {
            throw new Error("Para aluno menor de idade, informe obrigatoriamente o nome e o telefone de contato do responsável.");
          }
          await client.query(
            `INSERT INTO public.students (tenant_id, user_id, birth_date, is_minor, emergency_contact, emergency_phone, status)
             VALUES ($1, $2, $3, $4, $5, $6, 'active')`,
            [
              tenant.id,
              userId,
              validBirth,
              isMinor,
              isMinor ? guardianName.trim() : null,
              isMinor ? guardianPhone.trim() : null,
            ]
          );
        }
      } else if (targetRole === "guardian") {
        const gCheck = await client.query(
          `SELECT id FROM public.guardians WHERE tenant_id = $1 AND user_id = $2`,
          [tenant.id, userId]
        );
        if (gCheck.rows.length === 0) {
          await client.query(
            `INSERT INTO public.guardians (tenant_id, user_id, relationship_type)
             VALUES ($1, $2, 'Responsável Legal')`,
            [tenant.id, userId]
          );
        }
      }

      return { userId, linkedExisting };
    });

    return NextResponse.json({
      success: true,
      message: result.linkedExisting
        ? "Perfil adicional vinculado à conta existente sem duplicar cadastro."
        : "Pessoa cadastrada com sucesso na plataforma.",
      userId: result.userId,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
