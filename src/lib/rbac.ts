import { NextRequest } from "next/server";
import { verifyAdminToken } from "./authAdmin";
import { verifyTenantAdminToken } from "@/app/api/tenants/[slug]/admin-auth/route";

export type UserRole = "super_admin" | "tenant_admin" | "teacher" | "student";

export interface AccessCheckResult {
  allowed: boolean;
  role?: UserRole;
  userId?: string;
  isSuperAdmin: boolean;
  error?: string;
}

/**
 * Valida o acesso aos painéis e APIs da plataforma FightCore conforme a matriz de perfis:
 * 
 * 1. Super Admin: Acesso total à FightCore (/super-admin) e acesso total a QUALQUER academia (/academia/[slug]/admin).
 * 2. Administrador: Acesso restrito e exclusivo à sua própria academia.
 * 3. Professor: Acesso pedagógico restrito e exclusivo à sua própria academia (sem acesso a financeiro/configurações globais).
 * 4. Aluno: Acesso restrito e exclusivo aos seus próprios dados cadastrais e jornada no Portal do Aluno.
 */
export function checkTenantAccess(req: NextRequest, slug: string): AccessCheckResult {
  // 1. Super Admin FightCore (Passe livre universal)
  const superToken = req.cookies.get("fc_superadmin_token")?.value;
  if (superToken) {
    const superSession = verifyAdminToken(superToken);
    if (superSession && superSession.role === "super_admin") {
      return {
        allowed: true,
        role: "super_admin",
        userId: superSession.id,
        isSuperAdmin: true,
      };
    }
  }

  // 2. Administrador ou Professor da Academia
  const tenantToken = req.cookies.get(`fc_tenant_admin_${slug}`)?.value;
  if (tenantToken) {
    const tenantSession = verifyTenantAdminToken(tenantToken);
    if (tenantSession && tenantSession.slug === slug) {
      const role = tenantSession.role as UserRole;
      return {
        allowed: true,
        role: role,
        userId: tenantSession.id,
        isSuperAdmin: role === "super_admin",
      };
    }
  }

  return {
    allowed: false,
    isSuperAdmin: false,
    error: "Acesso não autorizado para esta academia.",
  };
}

/**
 * Valida se o usuário tem permissão para acessar áreas ou dados financeiros e administrativos da academia.
 * (Apenas Super Admin ou Tenant Admin da academia. Professores e alunos são bloqueados.)
 */
export function checkFinancialAccess(req: NextRequest, slug: string): AccessCheckResult {
  const access = checkTenantAccess(req, slug);
  if (!access.allowed) return access;

  if (access.role === "teacher" || access.role === "student") {
    return {
      allowed: false,
      isSuperAdmin: false,
      error: "Acesso restrito. Professores e alunos não possuem permissão para visualizar relatórios financeiros ou configurações do dojo.",
    };
  }

  return access;
}

/**
 * Valida se o usuário é Super Admin global da FightCore.
 */
export function checkSuperAdminAccess(req: NextRequest): boolean {
  const superToken = req.cookies.get("fc_superadmin_token")?.value;
  if (!superToken) return false;
  const session = verifyAdminToken(superToken);
  return !!(session && session.role === "super_admin");
}
