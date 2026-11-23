export type UserRole = 
  | "super_admin"     // Administrador Geral FightCore
  | "tenant_admin"    // Proprietário / Gerente da Academia
  | "teacher"         // Professor / Instrutor
  | "student"         // Aluno / Atleta
  | "guardian";       // Responsável Legal por aluno menor

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  cpf?: string;
  phone?: string;
  tenantId?: string;
  roles: UserRole[];
  status: "active" | "inactive" | "suspended";
}

export interface SessionContext {
  user: AuthUser | null;
  tenantId: string | null;
  currentRole: UserRole | null;
}
