import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { checkFinancialAccess } from "@/lib/rbac";
import { hashPassword } from "@/lib/authAdmin";
import { withPlatformDb } from "@/lib/db";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; userId: string }> }
) {
  try {
    const { slug, userId } = await params;
    const access = checkFinancialAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 403 });
    }

    const body = await request.json();
    const { fullName, email, cpf, phone, status, password, biography, federationRegistry, avatarUrl } = body;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();
    if (!tenant) {
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    await withPlatformDb(async (client) => {
      const existingRes = await client.query(
        `SELECT id, email, cpf, status FROM public.app_users WHERE id = $1 AND tenant_id = $2`,
        [userId, tenant.id]
      );
      if (existingRes.rows.length === 0) {
        throw new Error("Pessoa não encontrada nesta academia.");
      }

      if (email !== undefined) {
        const cleanEmail = email.trim().toLowerCase();
        if (!cleanEmail.includes("@")) throw new Error("E-mail inválido.");
        const dupEmail = await client.query(
          `SELECT id FROM public.app_users WHERE tenant_id = $1 AND LOWER(email) = $2 AND id <> $3`,
          [tenant.id, cleanEmail, userId]
        );
        if (dupEmail.rows.length > 0) {
          throw new Error("Já existe outra pessoa cadastrada com este e-mail nesta academia.");
        }
      }

      let cleanCpf: string | null | undefined = undefined;
      if (cpf !== undefined) {
        cleanCpf = cpf ? cpf.replace(/\D/g, "") : null;
        if (cleanCpf && cleanCpf.length !== 11) {
          throw new Error("CPF inválido. Informe 11 dígitos.");
        }
        if (cleanCpf) {
          const dupCpf = await client.query(
            `SELECT id FROM public.app_users WHERE tenant_id = $1 AND cpf = $2 AND id <> $3`,
            [tenant.id, cleanCpf, userId]
          );
          if (dupCpf.rows.length > 0) {
            throw new Error("Já existe outra pessoa cadastrada com este CPF nesta academia.");
          }
        }
      }

      const fields: string[] = [];
      const values: any[] = [userId, tenant.id];
      const pushField = (col: string, val: any) => {
        values.push(val);
        fields.push(`${col} = $${values.length}`);
      };

      if (fullName !== undefined) {
        if (!fullName.trim()) throw new Error("Nome completo é obrigatório.");
        pushField("full_name", fullName.trim());
      }
      if (email !== undefined) pushField("email", email.trim().toLowerCase());
      if (cleanCpf !== undefined) pushField("cpf", cleanCpf);
      if (phone !== undefined) pushField("phone", phone ? phone.trim() : null);
      if (status !== undefined) pushField("status", status);
      if (avatarUrl !== undefined) pushField("avatar_url", avatarUrl || null);
      if (password && String(password).trim().length > 0) {
        if (String(password).trim().length < 6) {
          throw new Error("A nova senha deve conter no mínimo 6 caracteres.");
        }
        pushField("password_hash", hashPassword(String(password).trim()));
      }

      if (fields.length > 0) {
        await client.query(
          `UPDATE public.app_users SET ${fields.join(", ")} WHERE id = $1 AND tenant_id = $2`,
          values
        );
      }

      if (status !== undefined) {
        const isActiveBool = status === "active";
        await client.query(
          `UPDATE public.students SET status = $3 WHERE user_id = $1 AND tenant_id = $2`,
          [userId, tenant.id, status]
        );
        await client.query(
          `UPDATE public.teachers SET is_active = $3 WHERE user_id = $1 AND tenant_id = $2`,
          [userId, tenant.id, isActiveBool]
        );
      }

      if (biography !== undefined || federationRegistry !== undefined) {
        await client.query(
          `UPDATE public.teachers
           SET biography = COALESCE($3, biography),
               federation_registry = COALESCE($4, federation_registry)
           WHERE user_id = $1 AND tenant_id = $2`,
          [userId, tenant.id, biography ?? null, federationRegistry ?? null]
        );
      }

      if (avatarUrl !== undefined) {
        await client.query(
          `UPDATE public.students SET photo_url = $3 WHERE user_id = $1 AND tenant_id = $2`,
          [userId, tenant.id, avatarUrl || null]
        );
        await client.query(
          `UPDATE public.teachers SET photo_url = $3 WHERE user_id = $1 AND tenant_id = $2`,
          [userId, tenant.id, avatarUrl || null]
        );
      }
    });

    return NextResponse.json({ success: true, message: "Cadastro atualizado com sucesso." });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; userId: string }> }
) {
  try {
    const { slug, userId } = await params;
    const access = checkFinancialAccess(request, slug);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: access.error }, { status: 403 });
    }

    if (access.userId === userId) {
      return NextResponse.json(
        { success: false, error: "Você não pode excluir ou inativar o próprio usuário conectado." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();
    if (!tenant) {
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    const outcome = await withPlatformDb(async (client) => {
      // Impede remover o único administrador ativo da academia
      const rolesRes = await client.query(
        `SELECT role FROM public.user_roles WHERE user_id = $1 AND tenant_id = $2`,
        [userId, tenant.id]
      );
      const userRoles = rolesRes.rows.map((r: any) => r.role);

      if (userRoles.includes("tenant_admin")) {
        const otherAdmins = await client.query(
          `SELECT COUNT(*)::int AS c
           FROM public.user_roles ur
           JOIN public.app_users u ON u.id = ur.user_id
           WHERE ur.tenant_id = $1 AND ur.role = 'tenant_admin' AND u.status = 'active' AND u.id <> $2`,
          [tenant.id, userId]
        );
        if (otherAdmins.rows[0].c === 0) {
          throw new Error("Não é possível remover ou inativar o único administrador ativo da academia.");
        }
      }

      // Verifica dependências históricas (turmas, faturas, presenças, graduações)
      const depsRes = await client.query(
        `SELECT
           COALESCE((SELECT COUNT(*)::int FROM public.classes c JOIN public.teachers t ON t.id = c.teacher_id WHERE t.user_id = $1 AND c.tenant_id = $2), 0) AS classes_count,
           COALESCE((SELECT COUNT(*)::int FROM public.invoices i JOIN public.students s ON s.id = i.student_id WHERE s.user_id = $1 AND i.tenant_id = $2), 0) AS invoices_count,
           COALESCE((SELECT COUNT(*)::int FROM public.attendances a JOIN public.students s ON s.id = a.student_id WHERE s.user_id = $1 AND a.tenant_id = $2), 0) AS attendances_count,
           COALESCE((SELECT COUNT(*)::int FROM public.student_graduations g JOIN public.students s ON s.id = g.student_id WHERE s.user_id = $1 AND g.tenant_id = $2), 0) AS graduations_count`,
        [userId, tenant.id]
      );
      const deps = depsRes.rows[0];
      const hasHistory =
        deps.classes_count > 0 || deps.invoices_count > 0 || deps.attendances_count > 0 || deps.graduations_count > 0;

      if (hasHistory) {
        // Prioriza inativação lógica para preservar integridade referencial e histórico
        await client.query(
          `UPDATE public.app_users SET status = 'inactive' WHERE id = $1 AND tenant_id = $2`,
          [userId, tenant.id]
        );
        await client.query(
          `UPDATE public.students SET status = 'inactive' WHERE user_id = $1 AND tenant_id = $2`,
          [userId, tenant.id]
        );
        await client.query(
          `UPDATE public.teachers SET is_active = FALSE WHERE user_id = $1 AND tenant_id = $2`,
          [userId, tenant.id]
        );
        return {
          softDeleted: true,
          message:
            "Usuário possui histórico vinculado (turmas, presenças, graduações ou cobranças) e foi inativado com segurança para preservar os registros.",
        };
      }

      // Exclusão física segura quando não há dependências históricas
      await client.query(`DELETE FROM public.students WHERE user_id = $1 AND tenant_id = $2`, [userId, tenant.id]);
      await client.query(`DELETE FROM public.teachers WHERE user_id = $1 AND tenant_id = $2`, [userId, tenant.id]);
      await client.query(`DELETE FROM public.guardians WHERE user_id = $1 AND tenant_id = $2`, [userId, tenant.id]);
      await client.query(`DELETE FROM public.user_roles WHERE user_id = $1 AND tenant_id = $2`, [userId, tenant.id]);
      await client.query(`DELETE FROM public.app_users WHERE id = $1 AND tenant_id = $2`, [userId, tenant.id]);

      return {
        softDeleted: false,
        message: "Cadastro excluído permanentemente com sucesso.",
      };
    });

    return NextResponse.json({ success: true, ...outcome });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
