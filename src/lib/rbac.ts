import { NextRequest } from "next/server";
import {
  verifyAdminToken,
  verifyGuardianToken,
  verifyStudentToken,
  verifyTenantAdminToken,
} from "./authAdmin";

export type UserRole = "super_admin" | "tenant_admin" | "teacher" | "student" | "guardian";

export interface AccessCheckResult {
  allowed: boolean;
  role?: UserRole;
  userId?: string;
  studentId?: string;
  guardianId?: string;
  isSuperAdmin: boolean;
  error?: string;
}

/**
 * Valida o acesso aos painéis e APIs administrativos/pedagógicos da academia:
 * 1. Super Admin TATAMER: passe livre multi-tenant.
 * 2. Administrador da Academia: acesso administrativo total na própria academia.
 * 3. Professor: acesso pedagógico na própria academia (bloqueado de financeiro e configurações globais).
 */
export function checkTenantAccess(req: NextRequest, slug: string): AccessCheckResult {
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

  const tenantToken = req.cookies.get(`fc_tenant_admin_${slug}`)?.value;
  if (tenantToken) {
    const tenantSession = verifyTenantAdminToken(tenantToken);
    if (tenantSession && tenantSession.slug === slug) {
      const role = tenantSession.role as UserRole;
      return {
        allowed: true,
        role,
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
 * Valida acesso de leitura para membros autenticados da academia (Super Admin, Admin, Professor, Aluno ou Responsável).
 */
export function checkTenantReadAccess(req: NextRequest, slug: string): AccessCheckResult {
  const adminOrTeacher = checkTenantAccess(req, slug);
  if (adminOrTeacher.allowed) return adminOrTeacher;

  const studentToken = req.cookies.get(`fc_student_token_${slug}`)?.value;
  if (studentToken) {
    const studentSession = verifyStudentToken(studentToken);
    if (studentSession && studentSession.slug === slug && studentSession.role === "student") {
      return {
        allowed: true,
        role: "student",
        userId: studentSession.userId,
        studentId: studentSession.studentId,
        isSuperAdmin: false,
      };
    }
  }

  const guardianToken = req.cookies.get(`fc_guardian_token_${slug}`)?.value;
  if (guardianToken) {
    const guardianSession = verifyGuardianToken(guardianToken);
    if (guardianSession && guardianSession.slug === slug && guardianSession.role === "guardian") {
      return {
        allowed: true,
        role: "guardian",
        userId: guardianSession.userId,
        guardianId: guardianSession.guardianId,
        isSuperAdmin: false,
      };
    }
  }

  return {
    allowed: false,
    isSuperAdmin: false,
    error: "Sessão expirada ou não autenticada para esta academia.",
  };
}

/**
 * Valida acesso ao portal e dados individuais do aluno.
 * Permite Admin/Professor da mesma academia, o próprio aluno autenticado OU responsável autenticado.
 */
export function checkStudentAccess(
  req: NextRequest,
  slug: string,
  targetStudentId?: string | null
): AccessCheckResult {
  const adminOrTeacher = checkTenantAccess(req, slug);
  if (adminOrTeacher.allowed) return adminOrTeacher;

  const studentToken = req.cookies.get(`fc_student_token_${slug}`)?.value;
  if (studentToken) {
    const studentSession = verifyStudentToken(studentToken);
    if (studentSession && studentSession.slug === slug && studentSession.role === "student") {
      if (targetStudentId && studentSession.studentId !== targetStudentId) {
        return {
          allowed: false,
          isSuperAdmin: false,
          error: "Você não tem permissão para acessar dados de outro atleta.",
        };
      }
      return {
        allowed: true,
        role: "student",
        userId: studentSession.userId,
        studentId: studentSession.studentId,
        isSuperAdmin: false,
      };
    }
  }

  const guardianToken = req.cookies.get(`fc_guardian_token_${slug}`)?.value;
  if (guardianToken) {
    const guardianSession = verifyGuardianToken(guardianToken);
    if (guardianSession && guardianSession.slug === slug && guardianSession.role === "guardian") {
      return {
        allowed: true,
        role: "guardian",
        userId: guardianSession.userId,
        guardianId: guardianSession.guardianId,
        isSuperAdmin: false,
      };
    }
  }

  return {
    allowed: false,
    isSuperAdmin: false,
    error: "Sessão do atleta inválida ou expirada. Faça login novamente.",
  };
}

/**
 * Valida acesso ao portal do responsável legal.
 * Permite Admin/Professor da academia, Responsável autenticado (que verá apenas dependentes vinculados)
 * e, para compatibilidade com alunos menores no portal integrado, o próprio aluno autenticado
 * restrito estritamente ao seu `studentId` nas rotas consumidoras.
 */
export function checkGuardianAccess(req: NextRequest, slug: string): AccessCheckResult {
  const adminOrTeacher = checkTenantAccess(req, slug);
  if (adminOrTeacher.allowed) return adminOrTeacher;

  const guardianToken = req.cookies.get(`fc_guardian_token_${slug}`)?.value;
  if (guardianToken) {
    const guardianSession = verifyGuardianToken(guardianToken);
    if (guardianSession && guardianSession.slug === slug && guardianSession.role === "guardian") {
      return {
        allowed: true,
        role: "guardian",
        userId: guardianSession.userId,
        guardianId: guardianSession.guardianId,
        isSuperAdmin: false,
      };
    }
  }

  return checkStudentAccess(req, slug);
}

/**
 * Valida acesso estrito apenas para Responsável Legal, Admin ou Professor (exclui perfil aluno).
 */
export function checkGuardianOnlyAccess(req: NextRequest, slug: string): AccessCheckResult {
  const adminOrTeacher = checkTenantAccess(req, slug);
  if (adminOrTeacher.allowed) return adminOrTeacher;

  const guardianToken = req.cookies.get(`fc_guardian_token_${slug}`)?.value;
  if (guardianToken) {
    const guardianSession = verifyGuardianToken(guardianToken);
    if (guardianSession && guardianSession.slug === slug && guardianSession.role === "guardian") {
      return {
        allowed: true,
        role: "guardian",
        userId: guardianSession.userId,
        guardianId: guardianSession.guardianId,
        isSuperAdmin: false,
      };
    }
  }

  return {
    allowed: false,
    isSuperAdmin: false,
    error: "Acesso restrito a responsáveis legais ou equipe da academia.",
  };
}

/**
 * Valida se o usuário tem permissão para acessar áreas ou dados financeiros e configurações da academia.
 * (Apenas Super Admin ou Tenant Admin da academia. Professores, alunos e responsáveis são bloqueados.)
 */
export function checkFinancialAccess(req: NextRequest, slug: string): AccessCheckResult {
  const access = checkTenantAccess(req, slug);
  if (!access.allowed) return access;

  if (access.role === "teacher" || access.role === "student" || access.role === "guardian") {
    return {
      allowed: false,
      isSuperAdmin: false,
      error:
        "Acesso restrito. Professores, alunos e responsáveis não possuem permissão para visualizar ou alterar dados financeiros ou institucionais.",
    };
  }

  return access;
}

/**
 * Valida se o usuário é Super Admin global da TATAMER.
 */
export function checkSuperAdminAccess(req: NextRequest): boolean {
  const superToken = req.cookies.get("fc_superadmin_token")?.value;
  if (!superToken) return false;
  const session = verifyAdminToken(superToken);
  return !!(session && session.role === "super_admin");
}
