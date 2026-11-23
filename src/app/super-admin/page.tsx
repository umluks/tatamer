"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FightCoreLogo } from "@/components/ui/FightCoreLogo";
import { 
  ShieldCheck, 
  Check, 
  X, 
  ExternalLink, 
  Building, 
  Clock, 
  Users, 
  DollarSign,
  AlertTriangle,
  RefreshCw,
  Search,
  Lock,
  LogOut,
  KeyRound,
  ShieldAlert,
  ArrowRight,
  Plus,
  Edit2,
  Trash2,
  Power,
  Eye,
  EyeOff,
  Sparkles,
  Building2,
  UserPlus,
  Phone,
  MapPin,
  Palette,
  Home,
  Mail,
  Send,
  CheckCircle2,
  FileText,
  Layers,
  Tag,
  CreditCard,
  Award,
  ArrowLeft,
  Camera
} from "lucide-react";
import { maskCpf, maskPhone } from "@/lib/utils";

const AVAILABLE_MARTIAL_ARTS = [
  { key: "jiu-jitsu", name: "Jiu-Jitsu Brasileiro (BJJ)", desc: "CBJJ / IBJJF" },
  { key: "no-gi", name: "No-Gi (Submission Grappling)", desc: "ADCC / CBJJ" },
  { key: "kids", name: "Jiu-Jitsu Kids (Infantil)", desc: "Metodologia Infantil CBJJ" },
  { key: "muay-thai", name: "Muay Thai", desc: "Arte das 8 Armas / WMC" },
  { key: "judo", name: "Judô", desc: "Caminho Suave / CBJ / IJF" },
  { key: "boxe", name: "Boxe Nobre Arte", desc: "Regras Tradicionais / CBBoxe" },
  { key: "karate", name: "Karatê", desc: "Shotokan / WKF / CBK" },
  { key: "mma", name: "MMA (Artes Marciais Mistas)", desc: "Combate Unificado" },
  { key: "kickboxing", name: "Kickboxing (K-1 / Low Kicks)", desc: "WAKO / CBKB" },
  { key: "taekwondo", name: "Taekwondo", desc: "Kukkiwon / WT / CBTKD" },
  { key: "wrestling", name: "Wrestling (Luta Olímpica)", desc: "Estilo Livre / Greco-Romana" },
  { key: "capoeira", name: "Capoeira", desc: "Arte & Expressão Marcial Brasileira" },
  { key: "krav-maga", name: "Krav Magá", desc: "Defesa Pessoal Militar" },
  { key: "luta-livre", name: "Luta Livre Esportiva", desc: "Submissão Brasileira" },
];

export interface SubscriptionPlanItem {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  monthly_price: number | string;
  max_students: number;
  max_teachers: number;
  max_units: number;
  features: string[];
  is_active: boolean;
  created_at: string;
  tenants_count?: number;
}

interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string | null;
}

interface PlatformAdminItem {
  id: string;
  email: string;
  full_name: string;
  cpf?: string;
  avatar_url?: string | null;
  created_at: string;
  mfa_enabled?: boolean;
}

interface TenantAdminItem {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  cpf?: string;
  status: string;
  role: string;
  createdAt: string;
}

interface Application {
  id: string;
  owner_name: string;
  owner_email: string;
  owner_phone: string;
  owner_whatsapp: string;
  owner_cpf: string;
  academy_name: string;
  trade_name: string;
  slug: string;
  status: "pending" | "in_review" | "approved" | "rejected";
  modalities: string[];
  visual_identity: {
    primaryColor: string;
    logoUrl?: string;
  };
  social_links?: {
    instagram?: string;
  };
  address?: {
    city: string;
    state: string;
  };
  created_at: string;
}

interface TenantItem {
  id: string;
  slug: string;
  legal_name: string;
  trade_name: string;
  status: "active" | "suspended" | "trial" | "cancelled";
  subscription_plan_id?: string;
  description?: string;
  visual_identity?: {
    primaryColor?: string;
    logoUrl?: string;
  };
  contact_info?: {
    phone?: string;
    whatsapp?: string;
    email?: string;
    address?: {
      city?: string;
      state?: string;
      street?: string;
      number?: string;
      neighborhood?: string;
      zipCode?: string;
    };
  };
  social_links?: {
    instagram?: string;
    facebook?: string;
    website?: string;
  };
  subscription_plans?: {
    id: string;
    name: string;
    slug: string;
    monthly_price: number;
  };
  studentsCount?: number;
  created_at: string;
  updated_at?: string;
}

export default function SuperAdminDashboard() {
  // Estado de Autenticação
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  // Formulário de Login
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState("");

  // Esqueci Minha Senha
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);
  const [forgotIdentifier, setForgotIdentifier] = useState("");
  const [forgotSuccess, setForgotSuccess] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);

  // Navegação Principal de Abas
  const [mainTab, setMainTab] = useState<"academies" | "plans" | "admins" | "emails">("academies");

  // Dados do Dashboard
  const [applications, setApplications] = useState<Application[]>([]);
  const [tenants, setTenants] = useState<TenantItem[]>([]);
  const [platformAdmins, setPlatformAdmins] = useState<PlatformAdminItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Gestão de Planos de Assinatura
  const [plans, setPlans] = useState<SubscriptionPlanItem[]>([]);
  const [isLoadingPlans, setIsLoadingPlans] = useState(false);
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlanItem | null>(null);
  const [planForm, setPlanForm] = useState({
    name: "",
    slug: "",
    description: "",
    monthlyPrice: "149.00",
    maxStudents: "60",
    maxTeachers: "3",
    maxUnits: "1",
    featuresText: "",
    isActive: true,
  });
  const [planModalError, setPlanModalError] = useState("");
  const [isSavingPlan, setIsSavingPlan] = useState(false);

  // Gestão de E-mails e Provedor
  const [emailStatus, setEmailStatus] = useState<any>(null);
  const [emailLogs, setEmailLogs] = useState<any[]>([]);
  const [isLoadingEmails, setIsLoadingEmails] = useState(false);
  const [testEmailAddress, setTestEmailAddress] = useState("");
  const [testEmailType, setTestEmailType] = useState<"application" | "approved">("application");
  const [isSendingTestEmail, setIsSendingTestEmail] = useState(false);
  const [testEmailFeedback, setTestEmailFeedback] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Sub-abas de Academias
  const [academySubTab, setAcademySubTab] = useState<"all" | "active" | "suspended" | "pending">("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Modais de Administradores da Plataforma
  const [isAddAdminOpen, setIsAddAdminOpen] = useState(false);
  const [isResetPasswordOpen, setIsResetPasswordOpen] = useState(false);
  const [adminToReset, setAdminToReset] = useState<PlatformAdminItem | null>(null);

  // Form Novo Admin Plataforma
  const [newAdminFullName, setNewAdminFullName] = useState("");
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminCpf, setNewAdminCpf] = useState("");
  const [newAdminAvatarUrl, setNewAdminAvatarUrl] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [newAdminPasswordConfirm, setNewAdminPasswordConfirm] = useState("");
  const [newAdminLoading, setNewAdminLoading] = useState(false);
  const [newAdminError, setNewAdminError] = useState("");

  // Form Editar Admin Plataforma
  const [isEditAdminOpen, setIsEditAdminOpen] = useState(false);
  const [adminToEdit, setAdminToEdit] = useState<PlatformAdminItem | null>(null);
  const [editAdminFullName, setEditAdminFullName] = useState("");
  const [editAdminEmail, setEditAdminEmail] = useState("");
  const [editAdminCpf, setEditAdminCpf] = useState("");
  const [editAdminAvatarUrl, setEditAdminAvatarUrl] = useState("");
  const [editAdminPassword, setEditAdminPassword] = useState("");
  const [editAdminPasswordConfirm, setEditAdminPasswordConfirm] = useState("");
  const [editAdminLoading, setEditAdminLoading] = useState(false);
  const [editAdminError, setEditAdminError] = useState("");

  // Form Reset Senha
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetNewPasswordConfirm, setResetNewPasswordConfirm] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState("");
  const [showResetPassword, setShowResetPassword] = useState(false);

  // Gestão de Administradores de Academia (Tenant Admins)
  const [isTenantAdminsModalOpen, setIsTenantAdminsModalOpen] = useState(false);
  const [selectedTenantForAdmins, setSelectedTenantForAdmins] = useState<TenantItem | null>(null);
  const [tenantAdminsList, setTenantAdminsList] = useState<TenantAdminItem[]>([]);
  const [isTenantAdminsLoading, setIsTenantAdminsLoading] = useState(false);
  const [tenantAdminsError, setTenantAdminsError] = useState("");

  // Form Novo/Editar Administrador de Academia
  const [isTenantAdminFormOpen, setIsTenantAdminFormOpen] = useState(false);
  const [tenantAdminEditing, setTenantAdminEditing] = useState<TenantAdminItem | null>(null);
  const [tenantAdminFullName, setTenantAdminFullName] = useState("");
  const [tenantAdminEmail, setTenantAdminEmail] = useState("");
  const [tenantAdminPhone, setTenantAdminPhone] = useState("");
  const [tenantAdminCpf, setTenantAdminCpf] = useState("");
  const [tenantAdminStatus, setTenantAdminStatus] = useState("active");
  const [tenantAdminPassword, setTenantAdminPassword] = useState("");
  const [tenantAdminPasswordConfirm, setTenantAdminPasswordConfirm] = useState("");
  const [tenantAdminFormLoading, setTenantAdminFormLoading] = useState(false);
  const [tenantAdminFormError, setTenantAdminFormError] = useState("");

  // Modais de Academia (Edição Completa Super Admin e Exclusão)
  const [editingTenant, setEditingTenant] = useState<TenantItem | null>(null);
  const [isFetchingTenantDetails, setIsFetchingTenantDetails] = useState(false);
  const [editModalTab, setEditModalTab] = useState<"academy" | "owner" | "modalities" | "plan" | "visual" | "address">("academy");
  const [editForm, setEditForm] = useState({
    // Dados da Academia
    tradeName: "",
    legalName: "",
    slug: "",
    status: "active" as "active" | "suspended" | "trial" | "cancelled",
    description: "",
    taxId: "",
    // Plano FightCore
    subscriptionPlanId: "",
    // Dados do Proprietário
    ownerId: "",
    ownerFullName: "",
    ownerEmail: "",
    ownerPhone: "",
    ownerCpf: "",
    ownerStatus: "active",
    ownerPassword: "",
    showOwnerPassword: false,
    // Modalidades
    modalities: [] as string[],
    customModalityName: "",
    // Identidade Visual
    primaryColor: "#0052FF",
    secondaryColor: "#14141A",
    logoUrl: "",
    // Redes Sociais
    instagram: "",
    facebook: "",
    website: "",
    // Contato
    contactPhone: "",
    contactWhatsapp: "",
    contactEmail: "",
    // Endereço
    zipCode: "",
    street: "",
    number: "",
    complement: "",
    neighborhood: "",
    city: "",
    state: "SP",
  });
  const [isEditLoading, setIsEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  const [deletingTenant, setDeletingTenant] = useState<TenantItem | null>(null);
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);

  // 1. Verifica sessão ativa
  const checkAuth = async () => {
    setIsCheckingAuth(true);
    try {
      const res = await fetch("/api/admin/auth/me");
      const data = await res.json();
      if (res.ok && data.authenticated) {
        setAdminUser(data.admin);
        fetchAllData();
      } else {
        setAdminUser(null);
      }
    } catch {
      setAdminUser(null);
    } finally {
      setIsCheckingAuth(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  // 2. Busca todos os dados centrais
  const fetchAllData = async () => {
    setIsLoading(true);
    try {
      await Promise.all([
        fetchApplications(), 
        fetchTenants(), 
        fetchPlatformAdmins(), 
        fetchPlans(),
        fetchEmailData()
      ]);
    } catch (err) {
      console.error("Erro ao sincronizar dados:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchPlans = async () => {
    setIsLoadingPlans(true);
    try {
      const res = await fetch("/api/admin/plans");
      const data = await res.json();
      if (data.success) {
        setPlans(data.plans || []);
      }
    } catch (err) {
      console.error("Erro ao carregar planos:", err);
    } finally {
      setIsLoadingPlans(false);
    }
  };

  const handleOpenNewPlan = () => {
    setEditingPlan(null);
    setPlanForm({
      name: "",
      slug: "",
      description: "",
      monthlyPrice: "149.00",
      maxStudents: "60",
      maxTeachers: "3",
      maxUnits: "1",
      featuresText: "Alunos e Matrículas\nChamada de Tatame\nControle de Frequência\nLanding Page Personalizada\nPWA Instalável",
      isActive: true,
    });
    setPlanModalError("");
    setIsPlanModalOpen(true);
  };

  const handleOpenEditPlan = (plan: SubscriptionPlanItem) => {
    setEditingPlan(plan);
    setPlanForm({
      name: plan.name,
      slug: plan.slug,
      description: plan.description || "",
      monthlyPrice: String(plan.monthly_price),
      maxStudents: String(plan.max_students),
      maxTeachers: String(plan.max_teachers),
      maxUnits: String(plan.max_units),
      featuresText: Array.isArray(plan.features) ? plan.features.join("\n") : "",
      isActive: plan.is_active,
    });
    setPlanModalError("");
    setIsPlanModalOpen(true);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingPlan(true);
    setPlanModalError("");

    try {
      const payload = {
        name: planForm.name,
        slug: planForm.slug,
        description: planForm.description,
        monthlyPrice: parseFloat(planForm.monthlyPrice || "0"),
        maxStudents: parseInt(planForm.maxStudents || "50", 10),
        maxTeachers: parseInt(planForm.maxTeachers || "5", 10),
        maxUnits: parseInt(planForm.maxUnits || "1", 10),
        features: planForm.featuresText.split("\n").map((f) => f.trim()).filter(Boolean),
        isActive: planForm.isActive,
      };

      const url = editingPlan ? `/api/admin/plans/${editingPlan.id}` : "/api/admin/plans";
      const method = editingPlan ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erro ao salvar plano.");
      }

      setFeedback({
        message: data.message || `Plano ${editingPlan ? "atualizado" : "criado"} com sucesso!`,
        type: "success",
      });
      setIsPlanModalOpen(false);
      await fetchPlans();
    } catch (err: any) {
      setPlanModalError(err.message);
    } finally {
      setIsSavingPlan(false);
    }
  };

  const handleTogglePlanStatus = async (plan: SubscriptionPlanItem) => {
    const nextStatus = !plan.is_active;
    const actionLabel = nextStatus ? "ativar" : "inativar";
    if (!confirm(`Deseja realmente ${actionLabel} o plano "${plan.name}"?`)) return;

    try {
      const res = await fetch(`/api/admin/plans/${plan.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || `Erro ao ${actionLabel} plano.`);
      }
      setFeedback({
        message: `Plano "${plan.name}" ${nextStatus ? "ativado" : "inativado"} com sucesso!`,
        type: "success",
      });
      await fetchPlans();
    } catch (err: any) {
      setFeedback({ message: err.message, type: "error" });
    }
  };

  const handleDeletePlan = async (plan: SubscriptionPlanItem) => {
    if (!confirm(`ATENÇÃO: Deseja realmente excluir permanentemente o plano "${plan.name}"?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/plans/${plan.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erro ao excluir plano.");
      }
      setFeedback({
        message: data.message || `Plano "${plan.name}" excluído com sucesso!`,
        type: "success",
      });
      await fetchPlans();
    } catch (err: any) {
      setFeedback({ message: err.message, type: "error" });
    }
  };

  const fetchEmailData = async () => {
    setIsLoadingEmails(true);
    try {
      const res = await fetch("/api/admin/emails");
      const data = await res.json();
      if (data.success) {
        setEmailStatus(data.providerStatus);
        setEmailLogs(data.recentEmails || []);
      }
    } catch (err) {
      console.error("Erro ao carregar dados de e-mail:", err);
    } finally {
      setIsLoadingEmails(false);
    }
  };

  const handleSendTestEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testEmailAddress || !testEmailAddress.includes("@")) {
      setTestEmailFeedback({ message: "Informe um endereço de e-mail válido para o teste.", type: "error" });
      return;
    }
    setIsSendingTestEmail(true);
    setTestEmailFeedback(null);
    try {
      const res = await fetch("/api/admin/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: testEmailAddress,
          type: testEmailType,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Falha ao enviar e-mail de teste.");
      }
      setTestEmailFeedback({
        message: `E-mail de teste enviado com sucesso via [${data.provider}]!`,
        type: "success",
      });
      await fetchEmailData();
    } catch (err: any) {
      setTestEmailFeedback({ message: err.message, type: "error" });
    } finally {
      setIsSendingTestEmail(false);
    }
  };

  const fetchApplications = async () => {
    try {
      const res = await fetch("/api/admin/applications");
      const data = await res.json();
      if (data.success) {
        setApplications(data.applications || []);
      }
    } catch (err) {
      console.error("Erro ao carregar candidaturas:", err);
    }
  };

  const fetchTenants = async () => {
    try {
      const res = await fetch("/api/admin/tenants");
      const data = await res.json();
      if (data.success) {
        setTenants(data.tenants || []);
      }
    } catch (err) {
      console.error("Erro ao carregar academias provisionadas:", err);
    }
  };

  const fetchPlatformAdmins = async () => {
    try {
      const res = await fetch("/api/admin/users");
      const data = await res.json();
      if (data.success) {
        setPlatformAdmins(data.admins || []);
      }
    } catch (err) {
      console.error("Erro ao carregar administradores:", err);
    }
  };

  // 3. Processa o Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setIsLoggingIn(true);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: loginIdentifier,
          password: loginPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Falha na autenticação do administrador.");
      }

      setAdminUser(data.admin);
      fetchAllData();
    } catch (err: any) {
      setLoginError(err.message || "Erro de login.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  // 3.1. Solicitação de Recuperação de Senha
  const handleForgotPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotLoading(true);
    setTimeout(() => {
      setForgotLoading(false);
      setForgotSuccess(true);
    }, 600);
  };

  // 4. Processa o Logout
  const handleLogout = async () => {
    try {
      await fetch("/api/admin/auth/logout", { method: "POST" });
      setAdminUser(null);
      setApplications([]);
      setTenants([]);
      setPlatformAdmins([]);
    } catch (err) {
      console.error("Erro ao sair:", err);
    }
  };

  // 5. Aprova Candidatura
  const handleApprove = async (id: string) => {
    setActionLoadingId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/applications/${id}/approve`, {
        method: "POST",
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erro ao aprovar academia.");
      }

      setFeedback({ message: "Academia aprovada e provisionada com sucesso!", type: "success" });
      await fetchAllData();
    } catch (err: any) {
      setFeedback({ message: err.message, type: "error" });
    } finally {
      setActionLoadingId(null);
    }
  };

  // 6. Rejeita Candidatura
  const handleReject = async (id: string) => {
    if (!confirm("Tem certeza que deseja rejeitar esta solicitação?")) return;

    setActionLoadingId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/applications/${id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Critérios de admissão não atendidos." }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erro ao rejeitar academia.");
      }

      setFeedback({ message: "Solicitação rejeitada com sucesso.", type: "success" });
      await fetchApplications();
    } catch (err: any) {
      setFeedback({ message: err.message, type: "error" });
    } finally {
      setActionLoadingId(null);
    }
  };

  // 7. Inativa / Reativa Academia
  const handleToggleTenantStatus = async (tenant: TenantItem) => {
    const isCurrentlyActive = tenant.status === "active";
    const nextStatus = isCurrentlyActive ? "suspended" : "active";
    const actionLabel = isCurrentlyActive ? "inativar" : "reativar";

    if (!confirm(`Deseja realmente ${actionLabel} a academia "${tenant.trade_name}"?`)) {
      return;
    }

    setActionLoadingId(tenant.id);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/tenants/${tenant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || `Erro ao ${actionLabel} academia.`);
      }

      setFeedback({
        message: data.message || `Academia ${isCurrentlyActive ? "inativada" : "reativada"} com sucesso!`,
        type: "success",
      });
      await fetchTenants();
    } catch (err: any) {
      setFeedback({ message: err.message, type: "error" });
    } finally {
      setActionLoadingId(null);
    }
  };

  // 8. Abrir Modal de Edição Completa da Academia (Super Admin)
  const handleOpenEditModal = async (tenant: TenantItem) => {
    setEditingTenant(tenant);
    setEditModalTab("academy");
    setEditError("");
    setIsFetchingTenantDetails(true);

    // Inicialização com os dados já presentes no card/tabela
    setEditForm({
      tradeName: tenant.trade_name || "",
      legalName: tenant.legal_name || "",
      slug: tenant.slug || "",
      status: (tenant.status || "active") as any,
      description: tenant.description || "",
      taxId: (tenant.contact_info as any)?.taxId || "",
      subscriptionPlanId: tenant.subscription_plan_id || "",
      
      ownerId: "",
      ownerFullName: "",
      ownerEmail: "",
      ownerPhone: "",
      ownerCpf: "",
      ownerStatus: "active",
      ownerPassword: "",
      showOwnerPassword: false,

      modalities: [],
      customModalityName: "",

      primaryColor: tenant.visual_identity?.primaryColor || "#FF2E4D",
      secondaryColor: (tenant.visual_identity as any)?.secondaryColor || "#14141A",
      logoUrl: tenant.visual_identity?.logoUrl || "",

      instagram: tenant.social_links?.instagram || "",
      facebook: tenant.social_links?.facebook || "",
      website: tenant.social_links?.website || "",

      contactPhone: tenant.contact_info?.phone || "",
      contactWhatsapp: tenant.contact_info?.whatsapp || tenant.contact_info?.phone || "",
      contactEmail: tenant.contact_info?.email || "",

      zipCode: tenant.contact_info?.address?.zipCode || "",
      street: tenant.contact_info?.address?.street || "",
      number: tenant.contact_info?.address?.number || "",
      complement: (tenant.contact_info?.address as any)?.complement || "",
      neighborhood: tenant.contact_info?.address?.neighborhood || "",
      city: tenant.contact_info?.address?.city || "",
      state: tenant.contact_info?.address?.state || "SP",
    });

    // Busca dados detalhados via GET /api/admin/tenants/[id]
    try {
      const res = await fetch(`/api/admin/tenants/${tenant.id}`);
      const data = await res.json();
      if (res.ok && data.success) {
        const fullTenant = data.tenant;
        const owner = data.owner;
        const activeModalities = (data.modalities || [])
          .filter((m: any) => m.is_active)
          .map((m: any) => m.name);

        setEditForm((prev) => ({
          ...prev,
          tradeName: fullTenant.trade_name ?? prev.tradeName,
          legalName: fullTenant.legal_name ?? prev.legalName,
          slug: fullTenant.slug ?? prev.slug,
          status: fullTenant.status ?? prev.status,
          description: fullTenant.description ?? prev.description,
          taxId: fullTenant.contact_info?.taxId ?? prev.taxId,
          subscriptionPlanId: fullTenant.subscription_plan_id ?? prev.subscriptionPlanId,

          ownerId: owner?.id || "",
          ownerFullName: owner?.fullName || "",
          ownerEmail: owner?.email || "",
          ownerPhone: owner?.phone || "",
          ownerCpf: owner?.cpf || "",
          ownerStatus: owner?.status || "active",

          modalities: activeModalities.length > 0 ? activeModalities : prev.modalities,

          primaryColor: fullTenant.visual_identity?.primaryColor ?? prev.primaryColor,
          secondaryColor: fullTenant.visual_identity?.secondaryColor ?? prev.secondaryColor,
          logoUrl: fullTenant.visual_identity?.logoUrl ?? prev.logoUrl,

          instagram: fullTenant.social_links?.instagram ?? prev.instagram,
          facebook: fullTenant.social_links?.facebook ?? prev.facebook,
          website: fullTenant.social_links?.website ?? prev.website,

          contactPhone: fullTenant.contact_info?.phone ?? prev.contactPhone,
          contactWhatsapp: fullTenant.contact_info?.whatsapp ?? prev.contactWhatsapp,
          contactEmail: fullTenant.contact_info?.email ?? prev.contactEmail,

          zipCode: fullTenant.contact_info?.address?.zipCode ?? prev.zipCode,
          street: fullTenant.contact_info?.address?.street ?? prev.street,
          number: fullTenant.contact_info?.address?.number ?? prev.number,
          complement: fullTenant.contact_info?.address?.complement ?? prev.complement,
          neighborhood: fullTenant.contact_info?.address?.neighborhood ?? prev.neighborhood,
          city: fullTenant.contact_info?.address?.city ?? prev.city,
          state: fullTenant.contact_info?.address?.state ?? prev.state,
        }));
      }
    } catch (err) {
      console.error("Erro ao buscar detalhes avançados da academia:", err);
    } finally {
      setIsFetchingTenantDetails(false);
    }
  };

  // Alternar modalidade na edição
  const toggleEditModality = (modName: string) => {
    setEditForm((prev) => {
      const exists = prev.modalities.includes(modName);
      return {
        ...prev,
        modalities: exists ? prev.modalities.filter((m) => m !== modName) : [...prev.modalities, modName],
      };
    });
  };

  // Adicionar modalidade customizada
  const handleAddCustomModality = () => {
    if (!editForm.customModalityName.trim()) return;
    const trimmed = editForm.customModalityName.trim();
    if (!editForm.modalities.includes(trimmed)) {
      setEditForm((prev) => ({
        ...prev,
        modalities: [...prev.modalities, trimmed],
        customModalityName: "",
      }));
    }
  };

  // Busca automática de CEP na edição
  const handleEditSearchCep = async (cepValue: string) => {
    const cleanCep = cepValue.replace(/\D/g, "");
    if (cleanCep.length !== 8) return;
    try {
      const res = await fetch(`/api/cep/${cleanCep}`);
      const data = await res.json();
      if (res.ok && data.success && data.address) {
        setEditForm((prev) => ({
          ...prev,
          street: data.address.street || prev.street,
          neighborhood: data.address.neighborhood || prev.neighborhood,
          city: data.address.city || prev.city,
          state: data.address.state || prev.state,
        }));
      }
    } catch (e) {
      console.warn("Falha ao consultar CEP:", e);
    }
  };

  // 9. Salvar Edição Completa de Academia (Super Admin)
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTenant) return;

    setIsEditLoading(true);
    setEditError("");

    try {
      const payload = {
        tradeName: editForm.tradeName,
        legalName: editForm.legalName,
        slug: editForm.slug,
        status: editForm.status,
        description: editForm.description,
        subscriptionPlanId: editForm.subscriptionPlanId || null,
        visualIdentity: {
          primaryColor: editForm.primaryColor,
          secondaryColor: editForm.secondaryColor,
          logoUrl: editForm.logoUrl,
        },
        contactInfo: {
          phone: editForm.contactPhone || editForm.contactWhatsapp,
          whatsapp: editForm.contactWhatsapp || editForm.contactPhone,
          email: editForm.contactEmail,
          taxId: editForm.taxId,
          address: {
            zipCode: editForm.zipCode,
            street: editForm.street,
            number: editForm.number,
            complement: editForm.complement,
            neighborhood: editForm.neighborhood,
            city: editForm.city,
            state: editForm.state,
          },
        },
        socialLinks: {
          instagram: editForm.instagram,
          facebook: editForm.facebook,
          website: editForm.website,
        },
        owner: {
          id: editForm.ownerId || undefined,
          fullName: editForm.ownerFullName,
          email: editForm.ownerEmail,
          phone: editForm.ownerPhone,
          cpf: editForm.ownerCpf,
          status: editForm.ownerStatus,
          password: editForm.ownerPassword ? editForm.ownerPassword.trim() : undefined,
        },
        modalities: editForm.modalities,
      };

      const res = await fetch(`/api/admin/tenants/${editingTenant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erro ao salvar alterações da academia.");
      }

      setFeedback({ message: data.message || "Academia atualizada com sucesso!", type: "success" });
      setEditingTenant(null);
      await fetchTenants();
    } catch (err: any) {
      setEditError(err.message);
    } finally {
      setIsEditLoading(false);
    }
  };

  // 10. Excluir Academia
  const handleConfirmDelete = async () => {
    if (!deletingTenant) return;

    setIsDeleteLoading(true);
    try {
      const res = await fetch(`/api/admin/tenants/${deletingTenant.id}`, {
        method: "DELETE",
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erro ao excluir academia.");
      }

      setFeedback({ message: data.message || "Academia excluída com sucesso.", type: "success" });
      setDeletingTenant(null);
      await fetchAllData();
    } catch (err: any) {
      setFeedback({ message: err.message, type: "error" });
    } finally {
      setIsDeleteLoading(false);
    }
  };

  // Upload e Redimensionamento de Foto do Administrador
  const handleAvatarFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    onSuccess: (dataUrl: string) => void,
    onError: (err: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      onError("Por favor, selecione um arquivo de imagem válido (PNG, JPG, WEBP).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      onError("A imagem é muito grande. O limite máximo é de 5MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;
        const maxDim = 400;

        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.88);
          onSuccess(compressedDataUrl);
        } else {
          onSuccess(event.target?.result as string);
        }
      };
      img.onerror = () => {
        onError("Não foi possível carregar a imagem selecionada.");
      };
      img.src = event.target?.result as string;
    };
    reader.onerror = () => {
      onError("Erro ao ler o arquivo de imagem.");
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  // 11. Cadastrar Novo Administrador
  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewAdminError("");

    if (newAdminPassword !== newAdminPasswordConfirm) {
      setNewAdminError("As senhas informadas não coincidem.");
      return;
    }

    setNewAdminLoading(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: newAdminFullName,
          email: newAdminEmail,
          cpf: newAdminCpf,
          avatarUrl: newAdminAvatarUrl,
          password: newAdminPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erro ao cadastrar novo administrador.");
      }

      setFeedback({ message: "Novo administrador cadastrado com sucesso!", type: "success" });
      setIsAddAdminOpen(false);
      setNewAdminFullName("");
      setNewAdminEmail("");
      setNewAdminCpf("");
      setNewAdminAvatarUrl("");
      setNewAdminPassword("");
      setNewAdminPasswordConfirm("");
      await fetchPlatformAdmins();
    } catch (err: any) {
      setNewAdminError(err.message);
    } finally {
      setNewAdminLoading(false);
    }
  };

  // 12. Resetar Senha de Administrador
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToReset) return;

    setResetError("");

    if (resetNewPassword !== resetNewPasswordConfirm) {
      setResetError("As senhas não coincidem.");
      return;
    }

    setResetLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${adminToReset.id}/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword: resetNewPassword }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erro ao redefinir senha do administrador.");
      }

      setFeedback({ message: data.message || "Senha redefinida com sucesso!", type: "success" });
      setIsResetPasswordOpen(false);
      setAdminToReset(null);
      setResetNewPassword("");
      setResetNewPasswordConfirm("");
    } catch (err: any) {
      setResetError(err.message);
    } finally {
      setResetLoading(false);
    }
  };

  const generateRandomPassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*";
    let pass = "FC@";
    for (let i = 0; i < 9; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setResetNewPassword(pass);
    setResetNewPasswordConfirm(pass);
  };

  // 13. Abrir Edição de Administrador da Plataforma
  const handleOpenEditAdmin = (admin: PlatformAdminItem) => {
    setAdminToEdit(admin);
    setEditAdminFullName(admin.full_name || "");
    setEditAdminEmail(admin.email || "");
    setEditAdminCpf(admin.cpf || "");
    setEditAdminAvatarUrl(admin.avatar_url || "");
    setEditAdminPassword("");
    setEditAdminPasswordConfirm("");
    setEditAdminError("");
    setIsEditAdminOpen(true);
  };

  // 14. Salvar Edição de Administrador da Plataforma
  const handleSaveEditAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToEdit) return;

    setEditAdminError("");

    if (editAdminPassword && editAdminPassword !== editAdminPasswordConfirm) {
      setEditAdminError("As senhas informadas não coincidem.");
      return;
    }

    setEditAdminLoading(true);
    try {
      const payload: Record<string, any> = {
        fullName: editAdminFullName,
        email: editAdminEmail,
        cpf: editAdminCpf,
        avatarUrl: editAdminAvatarUrl,
      };

      if (editAdminPassword) {
        payload.password = editAdminPassword;
      }

      const res = await fetch(`/api/admin/users/${adminToEdit.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erro ao atualizar administrador.");
      }

      // Se for o próprio administrador logado, atualiza o estado local da sessão
      if (adminUser && adminUser.id === adminToEdit.id) {
        setAdminUser({
          ...adminUser,
          fullName: editAdminFullName,
          email: editAdminEmail,
          avatarUrl: editAdminAvatarUrl || null,
        });
      }

      setFeedback({ message: "Administrador da plataforma atualizado com sucesso!", type: "success" });
      setIsEditAdminOpen(false);
      setAdminToEdit(null);
      await fetchPlatformAdmins();
    } catch (err: any) {
      setEditAdminError(err.message);
    } finally {
      setEditAdminLoading(false);
    }
  };

  // 15. Excluir Administrador da Plataforma
  const handleDeletePlatformAdmin = async (admin: PlatformAdminItem) => {
    if (!confirm(`Tem certeza que deseja excluir o administrador ${admin.full_name}? Esta ação não pode ser desfeita.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/users/${admin.id}`, {
        method: "DELETE",
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erro ao excluir administrador.");
      }

      setFeedback({ message: "Administrador removido com sucesso!", type: "success" });
      await fetchPlatformAdmins();
    } catch (err: any) {
      setFeedback({ message: err.message, type: "error" });
    }
  };

  // 16. Buscar Administradores da Academia
  const fetchTenantAdmins = async (tenantId: string) => {
    setIsTenantAdminsLoading(true);
    setTenantAdminsError("");
    try {
      const res = await fetch(`/api/admin/tenants/${tenantId}/admins`);
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erro ao carregar administradores da academia.");
      }
      setTenantAdminsList(data.admins || []);
    } catch (err: any) {
      setTenantAdminsError(err.message);
    } finally {
      setIsTenantAdminsLoading(false);
    }
  };

  // 17. Abrir Modal de Administradores da Academia
  const handleOpenTenantAdmins = async (tenant: TenantItem) => {
    setSelectedTenantForAdmins(tenant);
    setIsTenantAdminsModalOpen(true);
    await fetchTenantAdmins(tenant.id);
  };

  // 18. Abrir Modal de Formulário de Administrador da Academia
  const handleOpenNewTenantAdmin = () => {
    setTenantAdminEditing(null);
    setTenantAdminFullName("");
    setTenantAdminEmail("");
    setTenantAdminPhone("");
    setTenantAdminCpf("");
    setTenantAdminStatus("active");
    setTenantAdminPassword("");
    setTenantAdminPasswordConfirm("");
    setTenantAdminFormError("");
    setIsTenantAdminFormOpen(true);
  };

  const handleOpenEditTenantAdmin = (admin: TenantAdminItem) => {
    setTenantAdminEditing(admin);
    setTenantAdminFullName(admin.fullName || "");
    setTenantAdminEmail(admin.email || "");
    setTenantAdminPhone(admin.phone || "");
    setTenantAdminCpf(admin.cpf || "");
    setTenantAdminStatus(admin.status || "active");
    setTenantAdminPassword("");
    setTenantAdminPasswordConfirm("");
    setTenantAdminFormError("");
    setIsTenantAdminFormOpen(true);
  };

  // 19. Salvar Administrador da Academia (Criação ou Edição)
  const handleSaveTenantAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTenantForAdmins) return;

    setTenantAdminFormError("");

    if (!tenantAdminEditing && !tenantAdminPassword) {
      setTenantAdminFormError("A senha inicial é obrigatória para novo administrador.");
      return;
    }

    if (tenantAdminPassword && tenantAdminPassword !== tenantAdminPasswordConfirm) {
      setTenantAdminFormError("As senhas informadas não coincidem.");
      return;
    }

    setTenantAdminFormLoading(true);
    try {
      const isEditing = !!tenantAdminEditing;
      const url = isEditing
        ? `/api/admin/tenants/${selectedTenantForAdmins.id}/admins/${tenantAdminEditing.id}`
        : `/api/admin/tenants/${selectedTenantForAdmins.id}/admins`;

      const method = isEditing ? "PATCH" : "POST";

      const payload: Record<string, any> = {
        fullName: tenantAdminFullName,
        email: tenantAdminEmail,
        phone: tenantAdminPhone,
        cpf: tenantAdminCpf,
        status: tenantAdminStatus,
      };

      if (tenantAdminPassword) {
        payload.password = tenantAdminPassword;
      }

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erro ao salvar administrador da academia.");
      }

      setFeedback({
        message: isEditing
          ? "Administrador da academia atualizado com sucesso!"
          : "Novo administrador cadastrado com sucesso para a academia!",
        type: "success",
      });

      setIsTenantAdminFormOpen(false);
      setTenantAdminEditing(null);
      await fetchTenantAdmins(selectedTenantForAdmins.id);
    } catch (err: any) {
      setTenantAdminFormError(err.message);
    } finally {
      setTenantAdminFormLoading(false);
    }
  };

  // 20. Inativar Administrador da Academia
  const handleDeleteTenantAdmin = async (admin: TenantAdminItem) => {
    if (!selectedTenantForAdmins) return;
    if (!confirm(`Deseja inativar o administrador ${admin.fullName} desta academia?`)) return;

    try {
      const res = await fetch(`/api/admin/tenants/${selectedTenantForAdmins.id}/admins/${admin.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erro ao inativar administrador.");
      }
      setFeedback({ message: "Administrador inativado com sucesso!", type: "success" });
      await fetchTenantAdmins(selectedTenantForAdmins.id);
    } catch (err: any) {
      setFeedback({ message: err.message, type: "error" });
    }
  };

  // Carregamento inicial de verificação de autenticação
  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-[#09090B] flex items-center justify-center text-zinc-400">
        <div className="flex flex-col items-center space-y-4">
          <FightCoreLogo variant="crest" size="md" className="animate-pulse" />
          <p className="text-sm font-semibold tracking-wide text-zinc-300">Autenticando Governador do FightCore...</p>
        </div>
      </div>
    );
  }

  // TELA DE LOGIN DO SUPER ADMIN (se não autenticado)
  if (!adminUser) {
    return (
      <div className="min-h-screen bg-[#09090B] text-slate-100 flex flex-col justify-between selection:bg-[#FF2E4D] selection:text-white">
        <header className="border-b border-[#24242F] bg-[#09090B]/90 backdrop-blur-md px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Link href="/" title="Voltar para a página inicial" className="hover:opacity-90 transition-opacity">
              <FightCoreLogo variant="horizontal" size="sm" showTagline={false} />
            </Link>
            <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-red-950/60 border border-red-500/40 text-red-300 text-[10px] font-black uppercase tracking-wider shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Root Console</span>
            </div>
          </div>
          <Link
            href="/"
            className="flex items-center space-x-1.5 text-xs font-semibold text-zinc-400 hover:text-white transition-colors px-3 py-1.5 rounded-xl hover:bg-zinc-800/60 border border-transparent hover:border-zinc-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar ao Início</span>
          </Link>
        </header>

        <main className="max-w-md w-full mx-auto px-4 py-12">
          <div className="bg-[#14141A] border border-[#24242F] rounded-3xl p-8 shadow-xl relative overflow-hidden">
            <div className="text-center mb-8">
              <div className="w-14 h-14 rounded-2xl bg-[#FF2E4D] flex items-center justify-center mx-auto mb-4 shadow-md">
                <Lock className="w-7 h-7 text-white" />
              </div>
              <h1 className="text-2xl font-black text-white">Administrador Geral</h1>
              <p className="text-xs text-zinc-400 mt-1">
                Acesso restrito para governança da plataforma SaaS.
              </p>
            </div>

            {loginError && (
              <div className="mb-6 p-4 rounded-xl bg-red-950/50 border border-red-500/50 flex items-start space-x-3 text-red-200 text-xs">
                <ShieldAlert className="w-5 h-5 shrink-0 text-red-400 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1.5 uppercase tracking-wider">
                  E-mail ou CPF
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="lucas.sga@gmail.com ou 013.343.140-01"
                    className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500 transition-colors"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Aceita seu e-mail cadastrado ou CPF formatado / números.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
                    Senha de Acesso
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotIdentifier(loginIdentifier || "");
                      setForgotSuccess(false);
                      setIsForgotPasswordOpen(true);
                    }}
                    className="text-xs text-red-400 hover:text-red-300 font-semibold transition-colors cursor-pointer"
                  >
                    Esqueceu sua senha?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="password"
                    required
                    placeholder="••••••••••••"
                    className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500 transition-colors"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full py-4 rounded-xl font-black text-sm uppercase tracking-wider bg-[#FF2E4D] hover:bg-[#E02442] active:bg-red-700 text-white shadow-sm transition-all flex items-center justify-center space-x-2 disabled:opacity-50 active:scale-[0.98]"
              >
                {isLoggingIn ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Validando Acesso...</span>
                  </>
                ) : (
                  <>
                    <span>Entrar no Painel</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-[#24242F]/80 text-center">
              <span className="text-[11px] text-slate-500">
                FightCore SaaS © 2026 — Segurança Criptográfica Ativa
              </span>
            </div>
          </div>
        </main>

        <footer className="text-center py-6 text-xs text-slate-600">
          Painel restrito a administradores autorizados.
        </footer>

        {/* Modal de Recuperação de Senha do Super Admin */}
        {isForgotPasswordOpen && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#14141A] border border-[#24242F] rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-red-950/60 border border-red-500/50 flex items-center justify-center text-[#FF2E4D]">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">Recuperação de Acesso</h3>
                    <p className="text-xs text-zinc-400">Super Admin FightCore</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsForgotPasswordOpen(false)}
                  className="text-zinc-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {forgotSuccess ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-emerald-950/50 border border-emerald-500/50 text-emerald-200 text-xs space-y-2">
                    <p className="font-bold flex items-center space-x-1.5">
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>Instruções enviadas com sucesso!</span>
                    </p>
                    <p className="text-[11px] text-emerald-300">
                      As instruções de verificação e redefinição foram encaminhadas para o endereço cadastrado.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#0D0D11] border border-[#24242F] text-xs space-y-2 text-zinc-300">
                    <p className="font-semibold text-white">Credenciais padrão de recuperação:</p>
                    <p className="font-mono text-cyan-400 text-[11px]">admin@fightcore.com.br</p>
                    <p className="text-[11px] text-zinc-400">
                      Senha padrão de provisionamento: <span className="font-mono text-zinc-200">Brasil123</span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsForgotPasswordOpen(false)}
                    className="w-full py-3 rounded-xl bg-[#FF2E4D] hover:bg-[#E02442] text-white text-xs font-bold transition-all"
                  >
                    Voltar ao Login
                  </button>
                </div>
              ) : (
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    Informe seu e-mail institucional ou CPF de administrador para recuperar as credenciais de acesso ao SaaS.
                  </p>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">
                      E-mail ou CPF Cadastrado *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="admin@fightcore.com.br ou CPF"
                      className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-red-500"
                      value={forgotIdentifier}
                      onChange={(e) => setForgotIdentifier(e.target.value)}
                    />
                  </div>

                  <div className="pt-2 flex items-center justify-end space-x-3">
                    <button
                      type="button"
                      onClick={() => setIsForgotPasswordOpen(false)}
                      className="px-4 py-2.5 rounded-xl border border-[#2E2E3C] text-xs font-semibold text-zinc-300 hover:bg-[#1E1E26]"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={forgotLoading}
                      className="px-5 py-2.5 rounded-xl bg-[#FF2E4D] hover:bg-[#E02442] text-white text-xs font-bold shadow-sm transition-all flex items-center space-x-1.5"
                    >
                      {forgotLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                      <span>Enviar Recuperação</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // TELA DO DASHBOARD SUPER ADMIN (quando autenticado)
  const isAppPending = (a: Application) => {
    const hasActiveTenant = tenants.some(
      (t) => t.slug === a.slug && t.status === "active"
    );
    return a.status === "pending" && !hasActiveTenant;
  };

  const pendingApps = applications.filter(isAppPending);
  const activeTenants = tenants.filter((t) => t.status === "active");
  const suspendedTenants = tenants.filter((t) => t.status === "suspended");

  // Filtro de Academias
  const filteredTenants = tenants
    .filter((t) => {
      if (academySubTab === "active") return t.status === "active";
      if (academySubTab === "suspended") return t.status === "suspended";
      return true;
    })
    .filter((t) => {
      if (!searchTerm) return true;
      const term = searchTerm.toLowerCase();
      return (
        t.trade_name.toLowerCase().includes(term) ||
        t.legal_name.toLowerCase().includes(term) ||
        t.slug.toLowerCase().includes(term) ||
        (t.contact_info?.address?.city || "").toLowerCase().includes(term)
      );
    });

  const filteredApplications = applications
    .filter((a) => {
      if (academySubTab === "pending") {
        return isAppPending(a);
      }
      return true;
    })
    .filter((a) => {
      if (!searchTerm) return true;
      const term = searchTerm.toLowerCase();
      return (
        a.trade_name.toLowerCase().includes(term) ||
        a.owner_name.toLowerCase().includes(term) ||
        a.owner_email.toLowerCase().includes(term) ||
        a.slug.toLowerCase().includes(term)
      );
    });

  return (
    <div className="min-h-screen bg-[#09090B] text-slate-100 selection:bg-[#FF2E4D] selection:text-white">
      {/* Top Header */}
      <header className="border-b border-[#24242F] bg-[#09090B]/95 backdrop-blur-md sticky top-0 z-40 shadow-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          {/* Lado Esquerdo: Identidade da Plataforma & Status Root */}
          <div className="flex items-center space-x-3 shrink-0">
            <Link href="/" title="Voltar para a página inicial" className="hover:opacity-90 transition-opacity">
              <FightCoreLogo variant="horizontal" size="sm" showTagline={false} />
            </Link>
            <div className="hidden sm:flex items-center space-x-2 pl-3 border-l border-[#24242F]">
              <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-red-950/60 border border-red-500/40 text-red-300 text-[10px] font-black uppercase tracking-wider shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>Root Console</span>
              </div>
            </div>
          </div>

          {/* Lado Direito: Ações & Perfil Master */}
          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
            {/* Perfil do Super Admin */}
            <div className="flex items-center space-x-2.5 p-1.5 pr-3 rounded-2xl bg-[#14141A] border border-[#24242F] shadow-sm">
              <div className="w-8 h-8 rounded-xl bg-red-950/80 border border-red-500/50 text-[#FF2E4D] flex items-center justify-center font-black text-xs shrink-0 shadow-sm overflow-hidden">
                {adminUser.avatarUrl ? (
                  <img
                    src={adminUser.avatarUrl}
                    alt={adminUser.fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (adminUser.fullName || "SA").substring(0, 2).toUpperCase()
                )}
              </div>
              <div className="hidden sm:flex flex-col text-left">
                <span className="text-xs font-black text-white truncate max-w-[130px]">{adminUser.fullName}</span>
                <span className="text-[10px] text-zinc-400 truncate max-w-[130px]">{adminUser.email}</span>
              </div>
            </div>

            <button
              onClick={fetchAllData}
              className="p-2 sm:p-2.5 rounded-xl bg-[#14141A] border border-[#24242F] hover:border-[#2E2E3C] text-zinc-300 hover:text-white transition-colors cursor-pointer"
              title="Sincronizar e atualizar todos os dados da plataforma"
            >
              <RefreshCw className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isLoading ? "animate-spin text-red-400" : ""}`} />
            </button>

            <button
              onClick={handleLogout}
              className="flex items-center space-x-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-red-950/40 border border-red-800/40 hover:bg-red-900/50 text-red-300 hover:text-red-200 text-xs font-bold transition-all cursor-pointer shadow-sm"
              title="Encerrar sessão de Super Admin"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>

        {/* Sub-Barra de Navegação Oficial Super Admin (Estilo Console SaaS Corporativo) */}
        <div className="border-t border-[#24242F] bg-[#0C0C0F]/95 backdrop-blur-md px-4 overflow-x-auto no-scrollbar shadow-inner">
          <div className="max-w-7xl mx-auto flex items-center space-x-2 py-2">
            {[
              {
                id: "academies",
                label: "Academias & Dojôs",
                icon: <Building2 className="w-4 h-4" />,
                count: tenants.length,
                pending: pendingApps.length > 0 ? pendingApps.length : undefined,
                action: () => setMainTab("academies"),
              },
              {
                id: "plans",
                label: "Planos Comerciais",
                icon: <CreditCard className="w-4 h-4" />,
                count: plans.length,
                action: () => { setMainTab("plans"); fetchPlans(); },
              },
              {
                id: "admins",
                label: "Administradores Master",
                icon: <ShieldCheck className="w-4 h-4" />,
                count: platformAdmins.length,
                action: () => setMainTab("admins"),
              },
              {
                id: "emails",
                label: "E-mails & Logs de Disparo",
                icon: <Mail className="w-4 h-4" />,
                action: () => { setMainTab("emails"); fetchEmailData(); },
              },
            ].map((tab) => {
              const isActive = mainTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={tab.action}
                  className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
                    isActive
                      ? "bg-[#FF2E4D] text-white border-transparent shadow-md shadow-[#FF2E4D]/25 scale-[1.02]"
                      : "bg-[#14141A] text-zinc-400 hover:text-white border-[#24242F] hover:bg-[#1E1E26] hover:border-zinc-700"
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                      isActive ? "bg-black/30 text-white" : "bg-[#1E1E26] text-zinc-300 border border-zinc-700/60"
                    }`}>
                      {tab.count}
                    </span>
                  )}
                  {tab.pending && (
                    <span className="px-1.5 py-0.5 rounded-md text-[9px] font-black bg-amber-400 text-black animate-pulse shadow-sm" title={`${tab.pending} solicitações aguardando aprovação`}>
                      +{tab.pending}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Feedback visual global */}
        {feedback && (
          <div
            className={`mb-6 p-4 rounded-xl border flex items-center justify-between text-sm ${
              feedback.type === "success"
                ? "bg-emerald-950/50 border-emerald-500/50 text-emerald-200"
                : "bg-red-950/50 border-red-500/50 text-red-200"
            }`}
          >
            <div className="flex items-center space-x-2">
              {feedback.type === "success" ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-red-400" />
              )}
              <span>{feedback.message}</span>
            </div>
            <button onClick={() => setFeedback(null)} className="text-zinc-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ============================================================== */}
        {/* ABA 1: GESTÃO DE ACADEMIAS (TENANTS & SOLICITAÇÕES)            */}
        {/* ============================================================== */}
        {mainTab === "academies" && (
          <div className="space-y-8">
            {/* Banner de Boas-vindas e Métricas */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-black text-white">Gestão Central de Academias</h1>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                    Edite dados, ative ou inative dojos, exclua tenants e aprove novas esteiras de credenciamento.
                  </p>
                </div>
                <Link
                  href="/cadastrar-academia"
                  target="_blank"
                  className="px-4 py-2.5 rounded-xl bg-[#FF2E4D] hover:bg-[#E02442] active:bg-red-700 text-white text-xs font-bold shadow-sm transition-all flex items-center space-x-1.5 self-start sm:self-auto active:scale-[0.98]"
                >
                  <Plus className="w-4 h-4" />
                  <span>Nova Academia (Onboarding)</span>
                </Link>
              </div>

              {/* Cards de Métricas */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mt-6">
                <div className="p-5 rounded-2xl bg-[#14141A]/80 border border-[#24242F] shadow-lg">
                  <div className="flex items-center justify-between text-zinc-400 mb-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider">Academias Ativas</span>
                    <Building className="w-4 h-4 text-emerald-400" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-black text-emerald-400">{activeTenants.length}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Operando normalmente</p>
                </div>

                <div className="p-5 rounded-2xl bg-[#14141A]/80 border border-[#24242F] shadow-lg">
                  <div className="flex items-center justify-between text-zinc-400 mb-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider">Inativas / Suspensas</span>
                    <Power className="w-4 h-4 text-amber-400" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-black text-amber-400">{suspendedTenants.length}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Acesso bloqueado temporariamente</p>
                </div>

                <div className="p-5 rounded-2xl bg-[#14141A]/80 border border-[#24242F] shadow-lg">
                  <div className="flex items-center justify-between text-zinc-400 mb-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider">Aguardando Aprovação</span>
                    <Clock className="w-4 h-4 text-rose-400" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-black text-rose-400">{pendingApps.length}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Novas candidaturas</p>
                </div>

                <div className="p-5 rounded-2xl bg-[#14141A]/80 border border-[#24242F] shadow-lg">
                  <div className="flex items-center justify-between text-zinc-400 mb-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider">MRR Estimado</span>
                    <DollarSign className="w-4 h-4 text-cyan-400" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-black text-cyan-400">
                    R$ {(activeTenants.length * 279).toLocaleString("pt-BR")}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Recorrência mensal ativa</p>
                </div>
              </div>
            </div>

            {/* Barra de Filtros e Busca */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center space-x-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
                <button
                  onClick={() => setAcademySubTab("all")}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    academySubTab === "all"
                      ? "bg-[#FF2E4D] text-white shadow-md shadow-red-600/25"
                      : "bg-[#14141A] text-zinc-400 hover:text-white"
                  }`}
                >
                  Todas ({tenants.length})
                </button>
                <button
                  onClick={() => setAcademySubTab("active")}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    academySubTab === "active"
                      ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/25"
                      : "bg-[#14141A] text-zinc-400 hover:text-white"
                  }`}
                >
                  Ativas ({activeTenants.length})
                </button>
                <button
                  onClick={() => setAcademySubTab("suspended")}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    academySubTab === "suspended"
                      ? "bg-amber-600 text-white shadow-md shadow-amber-600/25"
                      : "bg-[#14141A] text-zinc-400 hover:text-white"
                  }`}
                >
                  Inativas ({suspendedTenants.length})
                </button>
                <button
                  onClick={() => setAcademySubTab("pending")}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    academySubTab === "pending"
                      ? "bg-rose-600 text-white shadow-md shadow-rose-600/25"
                      : "bg-[#14141A] text-zinc-400 hover:text-white"
                  }`}
                >
                  Candidaturas Pendentes ({pendingApps.length})
                </button>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar academia, cidade, slug..."
                  className="w-full bg-[#14141A] border border-[#24242F] rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            {/* SEÇÃO: CANDIDATURAS PENDENTES (se aba 'pending' selecionada) */}
            {academySubTab === "pending" ? (
              <div className="space-y-4">
                {filteredApplications.length === 0 ? (
                  <div className="p-12 text-center bg-[#14141A]/40 border border-[#24242F]/80 rounded-2xl">
                    <Clock className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                    <p className="text-zinc-400 text-sm font-semibold">Nenhuma candidatura pendente no momento.</p>
                  </div>
                ) : (
                  filteredApplications.map((app) => {
                    const hasActiveTenant = tenants.some(
                      (t) => t.slug === app.slug && t.status === "active"
                    );
                    const isApprovedOrActive = app.status === "approved" || hasActiveTenant;
                    const isRejected = app.status === "rejected";

                    return (
                      <div
                        key={app.id}
                        className="p-6 rounded-2xl bg-[#14141A]/90 border border-[#24242F] hover:border-[#2E2E3C] transition-all shadow-xl"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                          <div className="flex items-start space-x-4">
                            <div
                              className="w-14 h-14 rounded-2xl flex items-center justify-center font-bold text-white shadow-inner shrink-0 overflow-hidden"
                              style={{ backgroundColor: app.visual_identity?.primaryColor || "#0052FF" }}
                            >
                              {app.visual_identity?.logoUrl ? (
                                <img src={app.visual_identity.logoUrl} alt={app.trade_name} className="w-full h-full object-cover" />
                              ) : (
                                app.trade_name.substring(0, 2).toUpperCase()
                              )}
                            </div>
                            <div>
                              <div className="flex items-center space-x-2">
                                <h2 className="text-lg font-bold text-white">{app.trade_name}</h2>
                                {isApprovedOrActive ? (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-950 text-emerald-400 border border-emerald-800">
                                    Ativada & Operacional
                                  </span>
                                ) : isRejected ? (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-950 text-red-400 border border-red-800">
                                    Rejeitada
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-950 text-amber-400 border border-amber-800">
                                    Pendente de Análise
                                  </span>
                                )}
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-blue-950 text-cyan-300 border border-blue-800/60">
                                  Plano Pro • R$ 279/mês
                                </span>
                              </div>
                              <p className="text-xs text-zinc-400 mt-0.5">
                                {app.academy_name} • <span className="font-mono text-cyan-400">/{app.slug}</span>
                              </p>
                              <p className="text-xs text-zinc-300 mt-1">
                                Proprietário: <span className="font-semibold text-white">{app.owner_name}</span> ({app.owner_email} - {app.owner_whatsapp || app.owner_phone})
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center space-x-2 shrink-0">
                            {isApprovedOrActive ? (
                              <>
                                <Link
                                  href={`/academia/${app.slug}`}
                                  target="_blank"
                                  className="px-3.5 py-2.5 rounded-xl border border-[#2E2E3C] bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all flex items-center space-x-1.5"
                                >
                                  <ExternalLink className="w-3.5 h-3.5 text-zinc-400" />
                                  <span>Landing Page</span>
                                </Link>
                                <Link
                                  href={`/academia/${app.slug}/admin`}
                                  target="_blank"
                                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all flex items-center space-x-1.5 active:scale-[0.98]"
                                >
                                  <Building className="w-3.5 h-3.5" />
                                  <span>Painel Admin</span>
                                </Link>
                              </>
                            ) : isRejected ? (
                              <span className="text-xs text-slate-500 italic">Candidatura arquivada</span>
                            ) : (
                              <>
                                <button
                                  onClick={() => handleReject(app.id)}
                                  disabled={actionLoadingId === app.id}
                                  className="px-4 py-2.5 rounded-xl border border-red-500/30 bg-red-950/20 hover:bg-red-900/40 text-red-300 text-xs font-bold transition-all disabled:opacity-50 flex items-center space-x-1"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>Rejeitar</span>
                                </button>
                                <button
                                  onClick={() => handleApprove(app.id)}
                                  disabled={actionLoadingId === app.id}
                                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all disabled:opacity-50 flex items-center space-x-1.5 active:scale-[0.98]"
                                >
                                  {actionLoadingId === app.id ? (
                                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Check className="w-3.5 h-3.5" />
                                  )}
                                  <span>Aprovar & Provisionar</span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              /* SEÇÃO: LISTA DE ACADEMIAS PROVISIONADAS (TENANTS) COM EDITAR, INATIVAR E EXCLUIR */
              <div className="space-y-4">
                {filteredTenants.length === 0 ? (
                  <div className="p-12 text-center bg-[#14141A]/40 border border-[#24242F]/80 rounded-2xl">
                    <Building className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                    <p className="text-zinc-400 text-sm font-semibold">Nenhuma academia encontrada com os filtros atuais.</p>
                  </div>
                ) : (
                  filteredTenants.map((tenant) => {
                    const isSuspended = tenant.status === "suspended";
                    const primaryColor = tenant.visual_identity?.primaryColor || "#0052FF";

                    return (
                      <div
                        key={tenant.id}
                        className={`p-6 rounded-2xl border transition-all shadow-xl ${
                          isSuspended
                            ? "bg-[#141014]/90 border-amber-900/40 hover:border-amber-800/60"
                            : "bg-[#14141A]/90 border-[#24242F] hover:border-[#2E2E3C]"
                        }`}
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                          {/* Bloco 1: Identidade da Academia */}
                          <div className="flex items-start space-x-4">
                            <div
                              className="w-14 h-14 rounded-2xl flex items-center justify-center font-bold text-white shadow-inner shrink-0 overflow-hidden"
                              style={{ backgroundColor: primaryColor }}
                            >
                              {tenant.visual_identity?.logoUrl ? (
                                <img
                                  src={tenant.visual_identity.logoUrl}
                                  alt={tenant.trade_name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                tenant.trade_name.substring(0, 2).toUpperCase()
                              )}
                            </div>

                            <div>
                              <div className="flex items-center space-x-2">
                                <h2 className="text-lg font-bold text-white">{tenant.trade_name}</h2>
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                    isSuspended
                                      ? "bg-amber-950/80 text-amber-400 border border-amber-700/60"
                                      : "bg-emerald-950/80 text-emerald-400 border border-emerald-700/60"
                                  }`}
                                >
                                  {isSuspended ? "Inativa / Suspensa" : "Ativa"}
                                </span>
                                {tenant.subscription_plans ? (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-950 text-emerald-300 border border-emerald-800/60 flex items-center space-x-1">
                                    <Sparkles className="w-2.5 h-2.5 text-emerald-400" />
                                    <span>{tenant.subscription_plans.name} • R$ {tenant.subscription_plans.monthly_price}/mês</span>
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-blue-950 text-cyan-300 border border-blue-800/60 flex items-center space-x-1">
                                    <Sparkles className="w-2.5 h-2.5 text-cyan-400" />
                                    <span>Plano Pro • R$ 279/mês</span>
                                  </span>
                                )}
                              </div>

                              <p className="text-xs text-zinc-400 mt-0.5">
                                {tenant.legal_name} • <span className="font-mono text-cyan-400">/{tenant.slug}</span>
                              </p>

                              <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-zinc-400">
                                {tenant.contact_info?.address?.city && (
                                  <span className="flex items-center space-x-1">
                                    <MapPin className="w-3.5 h-3.5 text-slate-500" />
                                    <span>
                                      {tenant.contact_info.address.city} - {tenant.contact_info.address.state || "SP"}
                                    </span>
                                  </span>
                                )}
                                {(tenant.contact_info?.phone || tenant.contact_info?.whatsapp) && (
                                  <span className="flex items-center space-x-1">
                                    <Phone className="w-3.5 h-3.5 text-slate-500" />
                                    <span>{tenant.contact_info.phone || tenant.contact_info.whatsapp}</span>
                                  </span>
                                )}
                                <span className="flex items-center space-x-1 text-zinc-300">
                                  <Users className="w-3.5 h-3.5 text-slate-500" />
                                  <span>{tenant.studentsCount ?? 0} alunos matriculados</span>
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Bloco 2: Ações Gerenciais (Editar, Inativar, Excluir, Acessar) */}
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {/* Ver Landing */}
                            <Link
                              href={`/academia/${tenant.slug}`}
                              target="_blank"
                              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white flex items-center space-x-1.5 transition-colors"
                              title="Visualizar Landing Page pública"
                            >
                              <span>Landing</span>
                              <ExternalLink className="w-3 h-3 text-cyan-400" />
                            </Link>

                            {/* Acessar Painel */}
                            <Link
                              href={`/academia/${tenant.slug}/admin`}
                              target="_blank"
                              className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white transition-colors"
                              title="Acessar o painel desta academia"
                            >
                              Painel
                            </Link>

                            {/* Administradores da Academia */}
                            <button
                              onClick={() => handleOpenTenantAdmins(tenant)}
                              className="px-3 py-2 rounded-xl bg-purple-950/50 hover:bg-purple-900/60 border border-purple-700/60 text-purple-300 text-xs font-semibold flex items-center space-x-1.5 transition-colors"
                              title="Gerenciar e editar administradores desta academia"
                            >
                              <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
                              <span>Admins</span>
                            </button>

                            {/* Editar Academia */}
                            <button
                              onClick={() => handleOpenEditModal(tenant)}
                              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center space-x-1.5 transition-colors"
                              title="Editar dados da academia"
                            >
                              <Edit2 className="w-3.5 h-3.5 text-amber-400" />
                              <span>Editar</span>
                            </button>

                            {/* Inativar / Reativar */}
                            <button
                              onClick={() => handleToggleTenantStatus(tenant)}
                              disabled={actionLoadingId === tenant.id}
                              className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all ${
                                isSuspended
                                  ? "bg-emerald-950/60 border border-emerald-700/60 text-emerald-300 hover:bg-emerald-900/60"
                                  : "bg-amber-950/60 border border-amber-700/60 text-amber-300 hover:bg-amber-900/60"
                              }`}
                              title={isSuspended ? "Reativar academia" : "Inativar academia"}
                            >
                              <Power className="w-3.5 h-3.5" />
                              <span>{isSuspended ? "Reativar" : "Inativar"}</span>
                            </button>

                            {/* Excluir Academia */}
                            <button
                              onClick={() => setDeletingTenant(tenant)}
                              className="p-2 rounded-xl bg-red-950/40 border border-red-800/40 hover:bg-red-900/60 text-red-400 transition-colors"
                              title="Excluir academia definitivamente"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* ABA: GESTÃO DE PLANOS & ASSINATURAS                            */}
        {/* ============================================================== */}
        {mainTab === "plans" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-white flex items-center space-x-3">
                  <span>Planos & Assinaturas</span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FF2E4D]/20 text-[#FF2E4D] border border-[#FF2E4D]/30">
                    SaaS B2B
                  </span>
                </h1>
                <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                  Defina os pacotes comerciais da plataforma, limites operacionais por academia, valores mensais e recursos inclusos.
                </p>
              </div>

              <div className="flex items-center space-x-3">
                <button
                  onClick={fetchPlans}
                  disabled={isLoadingPlans}
                  className="px-3.5 py-2.5 rounded-xl bg-[#1E1E26] hover:bg-[#252530] text-zinc-200 text-xs font-bold transition-all flex items-center space-x-2 border border-[#24242F]"
                  title="Atualizar lista de planos"
                >
                  <RefreshCw className={`w-4 h-4 ${isLoadingPlans ? "animate-spin text-red-500" : "text-zinc-400"}`} />
                  <span className="hidden sm:inline">Atualizar</span>
                </button>

                <button
                  onClick={handleOpenNewPlan}
                  className="px-4 py-2.5 rounded-xl bg-[#FF2E4D] hover:bg-[#E02442] active:bg-red-700 text-white text-xs font-bold shadow-sm transition-all flex items-center space-x-2 active:scale-[0.98]"
                >
                  <Plus className="w-4 h-4" />
                  <span>Novo Plano</span>
                </button>
              </div>
            </div>

            {/* Grid de Cards de Planos */}
            {isLoadingPlans ? (
              <div className="bg-[#14141A]/90 border border-[#24242F] rounded-2xl p-12 text-center text-zinc-500 text-xs">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-red-500" />
                Carregando planos de assinatura...
              </div>
            ) : plans.length === 0 ? (
              <div className="bg-[#14141A]/90 border border-[#24242F] rounded-2xl p-12 text-center text-zinc-500 text-xs">
                <CreditCard className="w-8 h-8 mx-auto mb-2 opacity-30" />
                Nenhum plano cadastrado no momento. Clique em &quot;Novo Plano&quot; para criar o primeiro.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {plans.map((plan) => {
                  const price = parseFloat(String(plan.monthly_price) || "0");
                  const formattedPrice = price.toLocaleString("pt-BR", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  });

                  return (
                    <div
                      key={plan.id}
                      className={`bg-[#14141A]/90 border rounded-2xl p-6 shadow-xl flex flex-col justify-between transition-all ${
                        plan.is_active
                          ? "border-[#24242F] hover:border-[#FF2E4D]/40"
                          : "border-zinc-800 opacity-70"
                      }`}
                    >
                      <div>
                        {/* Topo do Card */}
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center space-x-2">
                            <span className="px-2.5 py-0.5 rounded text-[10px] font-bold font-mono uppercase bg-slate-800 text-zinc-300 border border-slate-700">
                              {plan.slug}
                            </span>
                            {plan.is_active ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                Ativo
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-zinc-800 text-zinc-400 border border-zinc-700">
                                Inativo
                              </span>
                            )}
                          </div>

                          <span className="text-[11px] text-zinc-400 font-medium">
                            {plan.tenants_count || 0} {plan.tenants_count === 1 ? "academia" : "academias"}
                          </span>
                        </div>

                        {/* Nome do Plano */}
                        <h3 className="text-xl font-black text-white">{plan.name}</h3>
                        <p className="text-xs text-zinc-400 mt-1 min-h-[36px] line-clamp-2">
                          {plan.description || "Sem descrição informada."}
                        </p>

                        {/* Preço Mensal */}
                        <div className="my-5 p-4 rounded-xl bg-[#09090B] border border-[#24242F]">
                          <span className="text-xs text-zinc-500 font-semibold block mb-0.5">Mensalidade</span>
                          <div className="flex items-baseline space-x-1">
                            <span className="text-sm font-bold text-zinc-400">R$</span>
                            <span className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                              {formattedPrice}
                            </span>
                            <span className="text-xs text-zinc-500 font-medium">/ mês</span>
                          </div>
                        </div>

                        {/* Limites Operacionais */}
                        <div className="grid grid-cols-3 gap-2 mb-5">
                          <div className="p-2.5 rounded-xl bg-[#09090B]/60 border border-[#24242F] text-center">
                            <span className="text-[10px] text-zinc-500 block uppercase font-bold">Alunos</span>
                            <span className="text-xs font-black text-white">{plan.max_students}</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-[#09090B]/60 border border-[#24242F] text-center">
                            <span className="text-[10px] text-zinc-500 block uppercase font-bold">Professores</span>
                            <span className="text-xs font-black text-white">{plan.max_teachers}</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-[#09090B]/60 border border-[#24242F] text-center">
                            <span className="text-[10px] text-zinc-500 block uppercase font-bold">Unidades</span>
                            <span className="text-xs font-black text-white">{plan.max_units}</span>
                          </div>
                        </div>

                        {/* Recursos Inclusos */}
                        <div className="space-y-2 mb-6">
                          <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block">
                            Recursos Inclusos:
                          </span>
                          {plan.features && plan.features.length > 0 ? (
                            <ul className="space-y-1.5 text-xs text-zinc-300">
                              {plan.features.map((feat, idx) => (
                                <li key={idx} className="flex items-start space-x-2">
                                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                                  <span className="text-[11px] leading-tight text-zinc-300">{feat}</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-[11px] text-zinc-500 italic">Nenhum recurso discriminado.</p>
                          )}
                        </div>
                      </div>

                      {/* Ações do Card */}
                      <div className="pt-4 border-t border-[#24242F] flex items-center justify-between gap-2">
                        <button
                          onClick={() => handleOpenEditPlan(plan)}
                          className="flex-1 py-2 px-3 rounded-xl bg-[#1E1E26] hover:bg-[#252530] text-zinc-200 text-xs font-bold transition-all flex items-center justify-center space-x-1.5 border border-[#24242F]"
                          title="Editar dados deste plano"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-blue-400" />
                          <span>Editar</span>
                        </button>

                        <button
                          onClick={() => handleTogglePlanStatus(plan)}
                          className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 border ${
                            plan.is_active
                              ? "bg-amber-950/30 border-amber-800/40 text-amber-300 hover:bg-amber-900/40"
                              : "bg-emerald-950/30 border-emerald-800/40 text-emerald-300 hover:bg-emerald-900/40"
                          }`}
                          title={plan.is_active ? "Inativar plano para novas adesões" : "Reativar plano"}
                        >
                          <Power className="w-3.5 h-3.5" />
                          <span>{plan.is_active ? "Inativar" : "Ativar"}</span>
                        </button>

                        <button
                          onClick={() => handleDeletePlan(plan)}
                          className="p-2 rounded-xl bg-red-950/30 border border-red-800/40 hover:bg-red-900/50 text-red-400 transition-colors"
                          title="Excluir este plano"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* ABA 2: GESTÃO DE ADMINISTRADORES DA PLATAFORMA                 */}
        {/* ============================================================== */}
        {mainTab === "admins" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-white">Administradores da Plataforma</h1>
                <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                  Gerencie quem tem autorização de Super Admin para governar o SaaS, cadastre novos membros e redefina senhas.
                </p>
              </div>

              <button
                onClick={() => setIsAddAdminOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-[#FF2E4D] hover:bg-[#E02442] active:bg-red-700 text-white text-xs font-bold shadow-sm transition-all flex items-center space-x-2 self-start sm:self-auto active:scale-[0.98]"
              >
                <UserPlus className="w-4 h-4" />
                <span>Novo Administrador</span>
              </button>
            </div>

            {/* Lista de Administradores */}
            <div className="bg-[#14141A]/90 border border-[#24242F] rounded-2xl overflow-hidden shadow-xl">
              <div className="divide-y divide-slate-800">
                {platformAdmins.map((admin) => (
                  <div
                    key={admin.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-850/40 transition-colors"
                  >
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 rounded-xl bg-[#FF2E4D] text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-sm overflow-hidden border border-red-500/30">
                        {admin.avatar_url ? (
                          <img
                            src={admin.avatar_url}
                            alt={admin.full_name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          admin.full_name.substring(0, 2).toUpperCase()
                        )}
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <h3 className="text-sm font-bold text-white">{admin.full_name}</h3>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-950 text-red-400 border border-red-800">
                            Super Admin
                          </span>
                          {admin.id === adminUser.id && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-zinc-300">
                              (Você)
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-400 mt-0.5">{admin.email}</p>
                        {admin.cpf && (
                          <p className="text-[11px] text-zinc-400 font-mono">CPF: {maskCpf(admin.cpf)}</p>
                        )}
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Cadastrado em {new Date(admin.created_at).toLocaleDateString("pt-BR")}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 self-end sm:self-auto">
                      {/* Botão Editar Administrador da Plataforma */}
                      <button
                        onClick={() => handleOpenEditAdmin(admin)}
                        className="px-3.5 py-2 rounded-xl bg-[#1E1E26] hover:bg-[#252530] text-zinc-200 text-xs font-semibold flex items-center space-x-1.5 transition-colors border border-[#24242F]"
                        title="Editar dados deste administrador"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-blue-400" />
                        <span>Editar</span>
                      </button>

                      {/* Botão Resetar Senha */}
                      <button
                        onClick={() => {
                          setAdminToReset(admin);
                          setResetNewPassword("");
                          setResetNewPasswordConfirm("");
                          setResetError("");
                          setIsResetPasswordOpen(true);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center space-x-1.5 transition-colors"
                        title="Redefinir senha deste administrador"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                        <span>Senha</span>
                      </button>

                      {/* Botão Excluir (protegido) */}
                      {admin.id !== adminUser.id && platformAdmins.length > 1 && (
                        <button
                          onClick={() => handleDeletePlatformAdmin(admin)}
                          className="p-2 rounded-xl bg-red-950/40 border border-red-800/40 hover:bg-red-900/60 text-red-400 transition-colors"
                          title="Excluir este administrador"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* ABA 3: DISPARADOR DE E-MAILS & HISTÓRICO DE AUDITORIA           */}
        {/* ============================================================== */}
        {mainTab === "emails" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-white flex items-center space-x-3">
                  <span>E-mails & Disparos</span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FF2E4D]/20 text-[#FF2E4D] border border-[#FF2E4D]/30">
                    Transacional
                  </span>
                </h1>
                <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                  Monitore o provedor de e-mail (Resend ou SMTP), teste o envio dos templates oficiais e acompanhe os disparos de cadastro e aprovação.
                </p>
              </div>

              <button
                onClick={fetchEmailData}
                disabled={isLoadingEmails}
                className="px-4 py-2.5 rounded-xl bg-[#1E1E26] hover:bg-[#252530] text-zinc-200 text-xs font-bold transition-all flex items-center space-x-2 border border-[#24242F] self-start sm:self-auto"
              >
                <RefreshCw className={`w-4 h-4 ${isLoadingEmails ? "animate-spin text-red-500" : "text-zinc-400"}`} />
                <span>Atualizar Histórico</span>
              </button>
            </div>

            {/* Grid Superior: Status do Provedor e Painel de Testes */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Card 1: Status do Provedor */}
              <div className="bg-[#14141A]/90 border border-[#24242F] rounded-2xl p-5 shadow-xl flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Provedor Ativo</span>
                    {emailStatus?.isConfigured ? (
                      <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        <span>{emailStatus.activeProvider.toUpperCase()} ONLINE</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>MODO SIMULAÇÃO</span>
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-bold text-white mb-1">
                    {emailStatus?.activeProvider === "resend"
                      ? "Resend API (Cloud)"
                      : emailStatus?.activeProvider === "smtp"
                      ? "SMTP Dedicado"
                      : "Simulação Local (Mock)"}
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed mb-4">
                    {emailStatus?.isConfigured
                      ? "Os e-mails transacionais estão sendo entregues nas caixas de entrada dos destinatários."
                      : "Nenhuma chave de API ou credencial SMTP detectada no .env.local. Os e-mails são simulados no console e registrados na auditoria abaixo."}
                  </p>

                  <div className="bg-[#09090B] border border-[#24242F] rounded-xl p-3 space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-zinc-500">Remetente (From):</span>
                      <span className="text-zinc-300 font-mono text-[11px] truncate max-w-[180px]">
                        {emailStatus?.fromEmail || "FightCore"}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-zinc-500">Resend API:</span>
                      <span className={emailStatus?.resendConfigured ? "text-emerald-400 font-bold" : "text-zinc-600"}>
                        {emailStatus?.resendConfigured ? "Configurado" : "Não configurado"}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-zinc-500">SMTP Host:</span>
                      <span className={emailStatus?.smtpConfigured ? "text-emerald-400 font-bold" : "text-zinc-600"}>
                        {emailStatus?.smtpConfigured ? "Configurado" : "Não configurado"}
                      </span>
                    </div>
                  </div>
                </div>

                {!emailStatus?.isConfigured && (
                  <div className="mt-4 p-3 rounded-xl bg-amber-500/5 border border-amber-500/20 text-[11px] text-amber-300">
                    💡 Para enviar para caixas de entrada reais, basta adicionar <code>RESEND_API_KEY=re_...</code> ou credenciais de SMTP no <code>.env.local</code>.
                  </div>
                )}
              </div>

              {/* Card 2: Ferramenta de Disparo de Teste */}
              <div className="lg:col-span-2 bg-[#14141A]/90 border border-[#24242F] rounded-2xl p-5 shadow-xl">
                <div className="flex items-center space-x-2.5 mb-4">
                  <div className="w-8 h-8 rounded-lg bg-[#FF2E4D]/20 text-[#FF2E4D] flex items-center justify-center">
                    <Send className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Disparar E-mail de Teste</h3>
                    <p className="text-xs text-zinc-400">Envie uma amostra imediata para validar a entrega e o layout</p>
                  </div>
                </div>

                {testEmailFeedback && (
                  <div
                    className={`mb-4 p-3 rounded-xl text-xs flex items-center space-x-2 ${
                      testEmailFeedback.type === "success"
                        ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-300"
                        : "bg-red-500/10 border border-red-500/30 text-red-300"
                    }`}
                  >
                    {testEmailFeedback.type === "success" ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
                    )}
                    <span>{testEmailFeedback.message}</span>
                  </div>
                )}

                <form onSubmit={handleSendTestEmail} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                        E-mail de Destino
                      </label>
                      <input
                        type="email"
                        value={testEmailAddress}
                        onChange={(e) => setTestEmailAddress(e.target.value)}
                        placeholder="seu-email@dominio.com"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-[#24242F] text-white text-xs placeholder:text-zinc-600 focus:outline-none focus:border-[#FF2E4D]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                        Modelo de Notificação
                      </label>
                      <select
                        value={testEmailType}
                        onChange={(e: any) => setTestEmailType(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-[#24242F] text-white text-xs focus:outline-none focus:border-[#FF2E4D]"
                      >
                        <option value="application">1. Cadastro de Academia Recebido (Análise)</option>
                        <option value="approved">2. Academia Aprovada e Tatame Ativo</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <p className="text-[11px] text-zinc-500">
                      O envio aciona o mesmo template oficial em HTML enviado às academias.
                    </p>
                    <button
                      type="submit"
                      disabled={isSendingTestEmail}
                      className="px-5 py-2.5 rounded-xl bg-[#FF2E4D] hover:bg-[#E02442] active:bg-red-700 disabled:opacity-50 text-white text-xs font-bold transition-all flex items-center space-x-2"
                    >
                      {isSendingTestEmail ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Enviando...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span>Disparar Agora</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {/* Tabela de Histórico de E-mails */}
            <div className="bg-[#14141A]/90 border border-[#24242F] rounded-2xl overflow-hidden shadow-xl">
              <div className="p-4 sm:p-5 border-b border-[#24242F] flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center space-x-2">
                    <Mail className="w-4 h-4 text-[#FF2E4D]" />
                    <span>Histórico de Notificações Disparadas</span>
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Registro de auditoria dos últimos 50 e-mails processados pela plataforma
                  </p>
                </div>
                <span className="text-xs text-zinc-500 font-mono">
                  {emailLogs.length} {emailLogs.length === 1 ? "registro" : "registros"}
                </span>
              </div>

              {isLoadingEmails ? (
                <div className="p-12 text-center text-zinc-500 text-xs">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-red-500" />
                  Carregando registros de e-mail...
                </div>
              ) : emailLogs.length === 0 ? (
                <div className="p-12 text-center text-zinc-500 text-xs">
                  <Mail className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  Nenhum e-mail registrado na auditoria até o momento.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#24242F] bg-[#09090B]/60 text-zinc-400 font-semibold uppercase text-[10px] tracking-wider">
                        <th className="py-3 px-4">Destinatário</th>
                        <th className="py-3 px-4">Assunto</th>
                        <th className="py-3 px-4">Provedor</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Data / Hora</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#24242F] text-zinc-300">
                      {emailLogs.map((log: any) => {
                        const payload = log.payload || {};
                        const isSuccess = log.action === "EMAIL_DISPATCHED";
                        const provider = payload.provider || "mock";
                        const isMock = provider.includes("mock");

                        return (
                          <tr key={log.id} className="hover:bg-zinc-800/20 transition-colors">
                            <td className="py-3 px-4 font-medium text-white font-mono text-[11px]">
                              {payload.to || "—"}
                            </td>
                            <td className="py-3 px-4 max-w-xs truncate" title={payload.subject}>
                              {payload.subject || "Sem assunto"}
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  isMock
                                    ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                                    : "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                                }`}
                              >
                                {provider}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                                  isSuccess
                                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                    : "bg-red-500/10 text-red-400 border border-red-500/20"
                                }`}
                              >
                                {isSuccess ? (
                                  <>
                                    <Check className="w-3 h-3" />
                                    <span>{isMock ? "Simulado" : "Enviado"}</span>
                                  </>
                                ) : (
                                  <>
                                    <X className="w-3 h-3" />
                                    <span>Falha</span>
                                  </>
                                )}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-zinc-500 font-mono text-[11px] whitespace-nowrap">
                              {new Date(log.created_at).toLocaleString("pt-BR")}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* ============================================================== */}
      {/* MODAL 1: CADASTRAR NOVO ADMINISTRADOR                          */}
      {/* ============================================================== */}
      {isAddAdminOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#14141A] border border-[#24242F] rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-2.5">
                <div className="w-10 h-10 rounded-xl bg-red-950/60 border border-red-800/60 flex items-center justify-center text-red-400">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Novo Administrador</h3>
                  <p className="text-xs text-zinc-400">Acesso total à governança da plataforma</p>
                </div>
              </div>
              <button
                onClick={() => setIsAddAdminOpen(false)}
                className="text-zinc-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {newAdminError && (
              <div className="mb-4 p-3 rounded-xl bg-red-950/50 border border-red-500/50 text-red-200 text-xs">
                {newAdminError}
              </div>
            )}

            <form onSubmit={handleCreateAdmin} className="space-y-4">
              {/* Foto de Perfil do Administrador */}
              <div className="p-3.5 rounded-2xl bg-[#0D0D11] border border-[#24242F] space-y-3">
                <label className="block text-xs font-semibold text-zinc-300">
                  Foto de Perfil (Avatar)
                </label>
                <div className="flex items-center space-x-3.5">
                  <div className="w-16 h-16 rounded-2xl bg-[#1A1A22] border border-[#2E2E3C] flex items-center justify-center shrink-0 overflow-hidden shadow-inner relative group">
                    {newAdminAvatarUrl ? (
                      <img
                        src={newAdminAvatarUrl}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-zinc-500 font-black text-sm uppercase">
                        {(newAdminFullName || "FC").substring(0, 2)}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center space-x-2">
                      <label className="cursor-pointer px-3 py-1.5 rounded-xl bg-[#1E1E26] hover:bg-[#2A2A38] text-zinc-200 border border-[#2E2E3C] text-xs font-semibold flex items-center space-x-1.5 transition-colors">
                        <Camera className="w-3.5 h-3.5 text-red-400" />
                        <span>Carregar Foto</span>
                        <input
                          type="file"
                          accept="image/png, image/jpeg, image/webp"
                          className="hidden"
                          onChange={(e) =>
                            handleAvatarFileChange(e, setNewAdminAvatarUrl, setNewAdminError)
                          }
                        />
                      </label>
                      {newAdminAvatarUrl && (
                        <button
                          type="button"
                          onClick={() => setNewAdminAvatarUrl("")}
                          className="px-2.5 py-1.5 rounded-xl bg-red-950/40 hover:bg-red-900/60 text-red-400 border border-red-800/40 text-xs font-semibold flex items-center space-x-1 transition-colors"
                          title="Remover foto"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remover</span>
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-zinc-500">
                      Formatos aceitos: PNG, JPG ou WEBP (máx. 5MB).
                    </p>
                  </div>
                </div>
                <div>
                  <input
                    type="url"
                    placeholder="Ou informe a URL direta da imagem (https://...)"
                    className="w-full bg-[#14141A] border border-[#24242F] rounded-xl px-3 py-1.5 text-[11px] text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-red-500"
                    value={newAdminAvatarUrl}
                    onChange={(e) => setNewAdminAvatarUrl(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Nome Completo *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Carlos Gracie"
                  className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-red-500"
                  value={newAdminFullName}
                  onChange={(e) => setNewAdminFullName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">E-mail Profissional *</label>
                <input
                  type="email"
                  required
                  placeholder="carlos@fightcore.com.br"
                  className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-red-500"
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">CPF (Opcional)</label>
                <input
                  type="text"
                  placeholder="000.000.000-00"
                  className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-red-500"
                  value={newAdminCpf}
                  onChange={(e) => setNewAdminCpf(maskCpf(e.target.value))}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Senha Inicial *</label>
                  <input
                    type="password"
                    required
                    placeholder="Mínimo 6 dígitos"
                    className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-red-500"
                    value={newAdminPassword}
                    onChange={(e) => setNewAdminPassword(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Confirmar Senha *</label>
                  <input
                    type="password"
                    required
                    placeholder="Repita a senha"
                    className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-red-500"
                    value={newAdminPasswordConfirm}
                    onChange={(e) => setNewAdminPasswordConfirm(e.target.value)}
                  />
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end space-x-3 border-t border-[#24242F]">
                <button
                  type="button"
                  onClick={() => setIsAddAdminOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#2E2E3C] text-xs font-semibold text-zinc-300 hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={newAdminLoading}
                  className="px-5 py-2.5 rounded-xl bg-[#FF2E4D] hover:bg-[#E02442] active:bg-red-700 text-white text-xs font-bold shadow-sm disabled:opacity-50 flex items-center space-x-1.5 transition-all active:scale-[0.98]"
                >
                  {newAdminLoading ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>Cadastrar Administrador</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: RESETAR SENHA DE ADMINISTRADOR                        */}
      {/* ============================================================== */}
      {isResetPasswordOpen && adminToReset && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#14141A] border border-[#24242F] rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-950/60 border border-amber-800/60 flex items-center justify-center text-amber-400">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Resetar Senha</h3>
                  <p className="text-xs text-zinc-400">{adminToReset.full_name} ({adminToReset.email})</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsResetPasswordOpen(false);
                  setAdminToReset(null);
                }}
                className="text-zinc-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {resetError && (
              <div className="mb-4 p-3 rounded-xl bg-red-950/50 border border-red-500/50 text-red-200 text-xs">
                {resetError}
              </div>
            )}

            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="flex justify-between items-center">
                <label className="text-xs font-semibold text-zinc-300">Nova Senha de Acesso *</label>
                <button
                  type="button"
                  onClick={generateRandomPassword}
                  className="text-[11px] text-cyan-400 hover:text-cyan-300 flex items-center space-x-1"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Gerar Senha Segura</span>
                </button>
              </div>

              <div className="relative">
                <input
                  type={showResetPassword ? "text" : "password"}
                  required
                  placeholder="Digite a nova senha (mínimo 6 dígitos)"
                  className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white pr-10 focus:outline-none focus:border-amber-400 font-mono"
                  value={resetNewPassword}
                  onChange={(e) => setResetNewPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowResetPassword(!showResetPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                >
                  {showResetPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Confirmar Nova Senha *</label>
                <input
                  type={showResetPassword ? "text" : "password"}
                  required
                  placeholder="Repita a nova senha"
                  className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400 font-mono"
                  value={resetNewPasswordConfirm}
                  onChange={(e) => setResetNewPasswordConfirm(e.target.value)}
                />
              </div>

              <div className="pt-4 flex items-center justify-end space-x-3 border-t border-[#24242F]">
                <button
                  type="button"
                  onClick={() => {
                    setIsResetPasswordOpen(false);
                    setAdminToReset(null);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-[#2E2E3C] text-xs font-semibold text-zinc-300 hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={resetLoading}
                  className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-lg shadow-amber-600/30 disabled:opacity-50 flex items-center space-x-1.5"
                >
                  {resetLoading ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>Atualizar Senha</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 3: EDIÇÃO COMPLETA DA ACADEMIA (SUPER ADMIN EXCLUSIVO)   */}
      {/* ============================================================== */}
      {editingTenant && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-[#121217] border border-[#24242F] rounded-3xl max-w-4xl w-full p-5 sm:p-8 shadow-2xl relative my-6 text-left max-h-[92vh] flex flex-col">
            
            {/* Header do Modal */}
            <div className="flex items-center justify-between pb-4 border-b border-[#24242F] shrink-0">
              <div className="flex items-center space-x-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="text-lg font-black text-white">Edição Completa da Academia</h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FF2E4D]/20 text-[#FF2E4D] border border-[#FF2E4D]/30 uppercase tracking-wider">
                      Super Admin
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {editingTenant.trade_name} &bull; <span className="font-mono text-zinc-300">/academia/{editingTenant.slug}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEditingTenant(null)}
                className="text-zinc-400 hover:text-white p-2 rounded-xl hover:bg-[#1A1A22] transition-colors"
                title="Fechar janela"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Abas de Navegação Interna */}
            <div className="flex items-center space-x-1 sm:space-x-2 py-3 border-b border-[#1E1E28] overflow-x-auto shrink-0 scrollbar-none">
              <button
                type="button"
                onClick={() => setEditModalTab("academy")}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center space-x-2 whitespace-nowrap transition-all ${
                  editModalTab === "academy"
                    ? "bg-amber-500 text-black shadow-lg shadow-amber-500/20"
                    : "text-zinc-400 hover:text-white hover:bg-[#181820]"
                }`}
              >
                <Building className="w-3.5 h-3.5" />
                <span>Academia</span>
              </button>

              <button
                type="button"
                onClick={() => setEditModalTab("owner")}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center space-x-2 whitespace-nowrap transition-all ${
                  editModalTab === "owner"
                    ? "bg-amber-500 text-black shadow-lg shadow-amber-500/20"
                    : "text-zinc-400 hover:text-white hover:bg-[#181820]"
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Proprietário</span>
              </button>

              <button
                type="button"
                onClick={() => setEditModalTab("modalities")}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center space-x-2 whitespace-nowrap transition-all ${
                  editModalTab === "modalities"
                    ? "bg-amber-500 text-black shadow-lg shadow-amber-500/20"
                    : "text-zinc-400 hover:text-white hover:bg-[#181820]"
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>Modalidades ({editForm.modalities.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setEditModalTab("plan")}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center space-x-2 whitespace-nowrap transition-all ${
                  editModalTab === "plan"
                    ? "bg-amber-500 text-black shadow-lg shadow-amber-500/20"
                    : "text-zinc-400 hover:text-white hover:bg-[#181820]"
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Plano FightCore</span>
              </button>

              <button
                type="button"
                onClick={() => setEditModalTab("visual")}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center space-x-2 whitespace-nowrap transition-all ${
                  editModalTab === "visual"
                    ? "bg-amber-500 text-black shadow-lg shadow-amber-500/20"
                    : "text-zinc-400 hover:text-white hover:bg-[#181820]"
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Visual & Redes</span>
              </button>

              <button
                type="button"
                onClick={() => setEditModalTab("address")}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center space-x-2 whitespace-nowrap transition-all ${
                  editModalTab === "address"
                    ? "bg-amber-500 text-black shadow-lg shadow-amber-500/20"
                    : "text-zinc-400 hover:text-white hover:bg-[#181820]"
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Endereço & Contatos</span>
              </button>
            </div>

            {/* Aviso de erro ou carregamento */}
            {isFetchingTenantDetails && (
              <div className="my-2 p-2.5 rounded-xl bg-blue-950/40 border border-blue-800/40 text-blue-300 text-xs flex items-center space-x-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Sincronizando dados detalhados da academia...</span>
              </div>
            )}

            {editError && (
              <div className="my-2 p-3 rounded-xl bg-red-950/50 border border-red-500/50 text-red-200 text-xs">
                {editError}
              </div>
            )}

            {/* Formulário Principal com Scroll */}
            <form onSubmit={handleSaveEdit} className="overflow-y-auto pr-1 flex-1 py-4 space-y-5">
              
              {/* ========================================================= */}
              {/* ABA 1: DADOS DA ACADEMIA                                  */}
              {/* ========================================================= */}
              {editModalTab === "academy" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Nome Fantasia *</label>
                      <input
                        type="text"
                        required
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                        value={editForm.tradeName}
                        onChange={(e) => setEditForm({ ...editForm, tradeName: e.target.value })}
                        placeholder="Ex: Gracie Barra Centro"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Razão Social *</label>
                      <input
                        type="text"
                        required
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                        value={editForm.legalName}
                        onChange={(e) => setEditForm({ ...editForm, legalName: e.target.value })}
                        placeholder="Ex: Gracie Barra Centro Treinamento LTDA"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Slug da Landing Page *</label>
                      <div className="flex items-center">
                        <span className="bg-[#181820] border border-r-0 border-[#24242F] rounded-l-xl px-3 py-2.5 text-xs text-zinc-400 font-mono">
                          /academia/
                        </span>
                        <input
                          type="text"
                          required
                          className="w-full bg-[#0D0D11] border border-[#24242F] rounded-r-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400 font-mono"
                          value={editForm.slug}
                          onChange={(e) => setEditForm({ ...editForm, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })}
                          placeholder="gracie-barra-centro"
                        />
                      </div>
                      <p className="text-[10px] text-zinc-500 mt-1">Endereço público da página e do PWA dos alunos.</p>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Status da Academia *</label>
                      <select
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                        value={editForm.status}
                        onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                      >
                        <option value="active">Ativa (Operação Regular)</option>
                        <option value="trial">Período de Testes (Trial)</option>
                        <option value="suspended">Suspensa / Inativa</option>
                        <option value="cancelled">Cancelada</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">CNPJ / CPF da Academia</label>
                      <input
                        type="text"
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                        value={editForm.taxId}
                        onChange={(e) => setEditForm({ ...editForm, taxId: e.target.value })}
                        placeholder="00.000.000/0001-00"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">Descrição Pública da Academia</label>
                    <textarea
                      rows={3}
                      className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                      value={editForm.description}
                      onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                      placeholder="História da academia, valores, estrutura do tatame, equipe de mestres..."
                    />
                  </div>
                </div>
              )}

              {/* ========================================================= */}
              {/* ABA 2: DADOS DO PROPRIETÁRIO                              */}
              {/* ========================================================= */}
              {editModalTab === "owner" && (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200 flex items-start space-x-2.5">
                    <ShieldAlert className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                    <span>
                      Como Super Admin, você pode alterar os dados de contato do proprietário, habilitar/desabilitar seu acesso ou redefinir diretamente sua senha de login.
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Nome Completo do Proprietário *</label>
                      <input
                        type="text"
                        required
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                        value={editForm.ownerFullName}
                        onChange={(e) => setEditForm({ ...editForm, ownerFullName: e.target.value })}
                        placeholder="Mestre Carlos Silva"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">E-mail de Login do Proprietário *</label>
                      <input
                        type="email"
                        required
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                        value={editForm.ownerEmail}
                        onChange={(e) => setEditForm({ ...editForm, ownerEmail: e.target.value })}
                        placeholder="proprietario@academia.com.br"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Telefone / WhatsApp do Proprietário</label>
                      <input
                        type="text"
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                        value={editForm.ownerPhone}
                        onChange={(e) => setEditForm({ ...editForm, ownerPhone: maskPhone(e.target.value) })}
                        placeholder="(61) 98158-0353"
                      />
                      <p className="text-[10px] text-zinc-500 mt-1">Utilizado nos botões de WhatsApp da landing page.</p>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">CPF do Proprietário</label>
                      <input
                        type="text"
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                        value={editForm.ownerCpf}
                        onChange={(e) => setEditForm({ ...editForm, ownerCpf: maskCpf(e.target.value) })}
                        placeholder="000.000.000-00"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Status da Conta do Proprietário</label>
                      <select
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                        value={editForm.ownerStatus}
                        onChange={(e) => setEditForm({ ...editForm, ownerStatus: e.target.value })}
                      >
                        <option value="active">Ativo (Acesso Liberado)</option>
                        <option value="inactive">Inativo (Bloqueado)</option>
                        <option value="suspended">Suspenso</option>
                      </select>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#0B0B0E] border border-[#24242F] space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-semibold text-zinc-200">
                        Redefinir Senha do Proprietário (Opcional)
                      </label>
                      <span className="text-[10px] text-zinc-400">Preencha apenas se desejar alterar</span>
                    </div>
                    <div className="relative">
                      <input
                        type={editForm.showOwnerPassword ? "text" : "password"}
                        className="w-full bg-[#121217] border border-[#2A2A38] rounded-xl px-3.5 py-2.5 text-xs text-white pr-10 focus:outline-none focus:border-amber-400 font-mono"
                        placeholder="Digite nova senha (mínimo 6 dígitos)"
                        value={editForm.ownerPassword}
                        onChange={(e) => setEditForm({ ...editForm, ownerPassword: e.target.value })}
                      />
                      <button
                        type="button"
                        onClick={() => setEditForm({ ...editForm, showOwnerPassword: !editForm.showOwnerPassword })}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                      >
                        {editForm.showOwnerPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ========================================================= */}
              {/* ABA 3: MODALIDADES MARCIAIS                               */}
              {/* ========================================================= */}
              {editModalTab === "modalities" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-white">Modalidades Oferecidas</h4>
                      <p className="text-xs text-zinc-400">Marque as modalidades ativas no tatame desta academia.</p>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      {editForm.modalities.length} selecionada(s)
                    </span>
                  </div>

                  {/* Grade de modalidades do catálogo */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {AVAILABLE_MARTIAL_ARTS.map((art) => {
                      const isSelected = editForm.modalities.some(
                        (m) => m.toLowerCase() === art.name.toLowerCase() || m.toLowerCase() === art.key.toLowerCase()
                      );

                      return (
                        <div
                          key={art.key}
                          onClick={() => toggleEditModality(art.name)}
                          className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-start space-x-3 select-none ${
                            isSelected
                              ? "bg-amber-500/10 border-amber-500/50 shadow-md"
                              : "bg-[#0E0E12] border-[#22222C] hover:border-zinc-700 opacity-70 hover:opacity-100"
                          }`}
                        >
                          <div
                            className={`w-5 h-5 rounded-lg border mt-0.5 flex items-center justify-center shrink-0 transition-colors ${
                              isSelected
                                ? "bg-amber-500 border-amber-400 text-black font-bold"
                                : "border-zinc-600 bg-transparent"
                            }`}
                          >
                            {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-white truncate">{art.name}</p>
                            <p className="text-[10px] text-zinc-400 mt-0.5">{art.desc}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Adicionar Modalidade Customizada */}
                  <div className="pt-2 border-t border-[#24242F]">
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                      Adicionar Modalidade Personalizada
                    </label>
                    <div className="flex items-center space-x-2">
                      <input
                        type="text"
                        className="flex-1 bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                        placeholder="Ex: Sambo, Jeet Kune Do, Savate..."
                        value={editForm.customModalityName}
                        onChange={(e) => setEditForm({ ...editForm, customModalityName: e.target.value })}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddCustomModality();
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomModality}
                        className="px-4 py-2.5 rounded-xl bg-[#20202A] hover:bg-[#2A2A38] text-white text-xs font-bold border border-[#303040] flex items-center space-x-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Adicionar</span>
                      </button>
                    </div>
                  </div>

                  {/* Modalidades ativas extras cadastradas */}
                  {editForm.modalities.filter(
                    (m) => !AVAILABLE_MARTIAL_ARTS.some((art) => art.name.toLowerCase() === m.toLowerCase())
                  ).length > 0 && (
                    <div className="pt-2">
                      <p className="text-xs font-semibold text-zinc-400 mb-2">Modalidades Adicionais:</p>
                      <div className="flex flex-wrap gap-2">
                        {editForm.modalities
                          .filter((m) => !AVAILABLE_MARTIAL_ARTS.some((art) => art.name.toLowerCase() === m.toLowerCase()))
                          .map((customMod) => (
                            <span
                              key={customMod}
                              className="px-3 py-1 rounded-xl text-xs font-medium bg-[#1C1C26] border border-[#2E2E3E] text-zinc-200 flex items-center space-x-2"
                            >
                              <span>{customMod}</span>
                              <button
                                type="button"
                                onClick={() => toggleEditModality(customMod)}
                                className="text-zinc-500 hover:text-red-400"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ========================================================= */}
              {/* ABA 4: PLANO FIGHTCORE                                    */}
              {/* ========================================================= */}
              {editModalTab === "plan" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-white">Plano de Assinatura Comercial</h4>
                      <p className="text-xs text-zinc-400">Selecione o plano da FightCore contratado por esta academia.</p>
                    </div>
                  </div>

                  {plans.length === 0 ? (
                    <div className="p-4 rounded-2xl bg-[#0D0D11] border border-[#24242F] text-center text-xs text-zinc-400">
                      Nenhum plano cadastrado na tabela de planos. Crie planos na aba "Planos" do Super Admin.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {plans.map((p) => {
                        const isCurrentPlan = editForm.subscriptionPlanId === p.id;

                        return (
                          <div
                            key={p.id}
                            onClick={() => setEditForm({ ...editForm, subscriptionPlanId: p.id })}
                            className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between ${
                              isCurrentPlan
                                ? "bg-amber-500/10 border-amber-500/60 shadow-lg shadow-amber-500/10"
                                : "bg-[#0D0D11] border-[#22222C] hover:border-zinc-700 opacity-80 hover:opacity-100"
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-black uppercase tracking-wider text-white">
                                  {p.name}
                                </span>
                                {isCurrentPlan && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-black">
                                    Ativo
                                  </span>
                                )}
                              </div>
                              <p className="text-xl font-black text-white">
                                R$ {Number(p.monthly_price).toFixed(2).replace(".", ",")}
                                <span className="text-xs font-normal text-zinc-400">/mês</span>
                              </p>
                              <div className="mt-3 space-y-1 text-[11px] text-zinc-400 border-t border-[#1F1F2A] pt-2">
                                <p>&bull; Até {p.max_students} alunos</p>
                                <p>&bull; Até {p.max_teachers} professores</p>
                                <p>&bull; {p.max_units} unidade(s)</p>
                              </div>
                            </div>
                            <div className="mt-4 pt-2 border-t border-[#1F1F2A] flex items-center justify-between text-[11px]">
                              <span className={p.is_active ? "text-emerald-400" : "text-zinc-500"}>
                                {p.is_active ? "Disponível" : "Inativo"}
                              </span>
                              <span className="text-amber-400 font-bold">
                                {isCurrentPlan ? "Selecionado" : "Clique p/ Selecionar"}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="p-3.5 rounded-2xl bg-[#0E0E12] border border-[#22222C] flex items-center justify-between text-xs">
                    <span className="text-zinc-400">ID do Plano Selecionado:</span>
                    <span className="font-mono text-zinc-200">{editForm.subscriptionPlanId || "Nenhum plano vinculado"}</span>
                  </div>
                </div>
              )}

              {/* ========================================================= */}
              {/* ABA 5: IDENTIDADE VISUAL & REDES                          */}
              {/* ========================================================= */}
              {editModalTab === "visual" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Cor Primária da Marca</label>
                      <div className="flex items-center space-x-3">
                        <input
                          type="color"
                          className="w-10 h-10 rounded-xl border border-[#24242F] bg-transparent cursor-pointer shrink-0"
                          value={editForm.primaryColor}
                          onChange={(e) => setEditForm({ ...editForm, primaryColor: e.target.value })}
                        />
                        <input
                          type="text"
                          className="flex-1 bg-[#0D0D11] border border-[#24242F] rounded-xl px-3 py-2.5 text-xs text-white uppercase focus:outline-none font-mono"
                          value={editForm.primaryColor}
                          onChange={(e) => setEditForm({ ...editForm, primaryColor: e.target.value })}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Cor Secundária (Fundo / Detalhes)</label>
                      <div className="flex items-center space-x-3">
                        <input
                          type="color"
                          className="w-10 h-10 rounded-xl border border-[#24242F] bg-transparent cursor-pointer shrink-0"
                          value={editForm.secondaryColor}
                          onChange={(e) => setEditForm({ ...editForm, secondaryColor: e.target.value })}
                        />
                        <input
                          type="text"
                          className="flex-1 bg-[#0D0D11] border border-[#24242F] rounded-xl px-3 py-2.5 text-xs text-white uppercase focus:outline-none font-mono"
                          value={editForm.secondaryColor}
                          onChange={(e) => setEditForm({ ...editForm, secondaryColor: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">URL do Logotipo da Academia</label>
                    <input
                      type="url"
                      className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400 font-mono"
                      value={editForm.logoUrl}
                      onChange={(e) => setEditForm({ ...editForm, logoUrl: e.target.value })}
                      placeholder="https://exemplo.com/logo.png"
                    />
                  </div>

                  <div className="pt-2 border-t border-[#24242F] space-y-3">
                    <h5 className="text-xs font-bold text-white">Redes Sociais da Academia</h5>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-400 mb-1">Instagram (@)</label>
                        <input
                          type="text"
                          className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                          value={editForm.instagram}
                          onChange={(e) => setEditForm({ ...editForm, instagram: e.target.value })}
                          placeholder="@suaacademia"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-zinc-400 mb-1">Facebook</label>
                        <input
                          type="text"
                          className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                          value={editForm.facebook}
                          onChange={(e) => setEditForm({ ...editForm, facebook: e.target.value })}
                          placeholder="facebook.com/academia"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-zinc-400 mb-1">Website Oficial</label>
                        <input
                          type="url"
                          className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                          value={editForm.website}
                          onChange={(e) => setEditForm({ ...editForm, website: e.target.value })}
                          placeholder="https://suaacademia.com.br"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ========================================================= */}
              {/* ABA 6: ENDEREÇO & CONTATOS                                */}
              {/* ========================================================= */}
              {editModalTab === "address" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">CEP</label>
                      <div className="flex items-center space-x-2">
                        <input
                          type="text"
                          className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                          value={editForm.zipCode}
                          onChange={(e) => setEditForm({ ...editForm, zipCode: e.target.value })}
                          onBlur={(e) => handleEditSearchCep(e.target.value)}
                          placeholder="00000-000"
                        />
                        <button
                          type="button"
                          onClick={() => handleEditSearchCep(editForm.zipCode)}
                          className="px-3 py-2.5 rounded-xl bg-[#20202A] hover:bg-[#2A2A38] text-white text-xs font-bold border border-[#303040] shrink-0"
                          title="Buscar dados do CEP"
                        >
                          <Search className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Logradouro / Rua</label>
                      <input
                        type="text"
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                        value={editForm.street}
                        onChange={(e) => setEditForm({ ...editForm, street: e.target.value })}
                        placeholder="Av. Principal"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Número</label>
                      <input
                        type="text"
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                        value={editForm.number}
                        onChange={(e) => setEditForm({ ...editForm, number: e.target.value })}
                        placeholder="123"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Complemento</label>
                      <input
                        type="text"
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                        value={editForm.complement}
                        onChange={(e) => setEditForm({ ...editForm, complement: e.target.value })}
                        placeholder="Sala 201"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Bairro</label>
                      <input
                        type="text"
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                        value={editForm.neighborhood}
                        onChange={(e) => setEditForm({ ...editForm, neighborhood: e.target.value })}
                        placeholder="Centro"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Estado (UF)</label>
                      <input
                        type="text"
                        maxLength={2}
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white uppercase focus:outline-none focus:border-amber-400"
                        value={editForm.state}
                        onChange={(e) => setEditForm({ ...editForm, state: e.target.value.toUpperCase() })}
                        placeholder="DF"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#24242F]">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Cidade</label>
                      <input
                        type="text"
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                        value={editForm.city}
                        onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                        placeholder="Brasília"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Telefone da Recepção</label>
                      <input
                        type="text"
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                        value={editForm.contactPhone}
                        onChange={(e) => setEditForm({ ...editForm, contactPhone: maskPhone(e.target.value) })}
                        placeholder="(61) 3333-0000"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">WhatsApp da Recepção</label>
                      <input
                        type="text"
                        className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                        value={editForm.contactWhatsapp}
                        onChange={(e) => setEditForm({ ...editForm, contactWhatsapp: maskPhone(e.target.value) })}
                        placeholder="(61) 98158-0353"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Rodapé com botões de ação */}
              <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[#24242F] shrink-0">
                <div className="text-[11px] text-zinc-500 flex items-center space-x-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />
                  <span>Alterações salvas têm efeito imediato em todas as instâncias da academia.</span>
                </div>
                <div className="flex items-center space-x-3 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => setEditingTenant(null)}
                    className="px-5 py-2.5 rounded-xl border border-[#2E2E3C] text-xs font-semibold text-zinc-300 hover:bg-[#1A1A22] transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isEditLoading}
                    className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black shadow-lg shadow-amber-500/25 disabled:opacity-50 flex items-center space-x-2 transition-all"
                  >
                    {isEditLoading ? (
                      <RefreshCw className="w-4 h-4 animate-spin text-black" />
                    ) : (
                      <Check className="w-4 h-4 stroke-[3] text-black" />
                    )}
                    <span>Salvar Alterações Completas</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 5: EDITAR ADMINISTRADOR DA PLATAFORMA                    */}
      {/* ============================================================== */}
      {isEditAdminOpen && adminToEdit && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#14141A] border border-[#24242F] rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-blue-950/60 border border-blue-500/50 flex items-center justify-center text-blue-400">
                  <Edit2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Editar Administrador</h3>
                  <p className="text-xs text-zinc-400">Plataforma FightCore SaaS</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsEditAdminOpen(false);
                  setAdminToEdit(null);
                }}
                className="text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editAdminError && (
              <div className="mb-4 p-3 rounded-xl bg-red-950/50 border border-red-500/50 text-red-200 text-xs flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
                <span>{editAdminError}</span>
              </div>
            )}

            <form onSubmit={handleSaveEditAdmin} className="space-y-4">
              {/* Foto de Perfil do Administrador */}
              <div className="p-3.5 rounded-2xl bg-[#0D0D11] border border-[#24242F] space-y-3">
                <label className="block text-xs font-semibold text-zinc-300">
                  Foto de Perfil (Avatar)
                </label>
                <div className="flex items-center space-x-3.5">
                  <div className="w-16 h-16 rounded-2xl bg-[#1A1A22] border border-[#2E2E3C] flex items-center justify-center shrink-0 overflow-hidden shadow-inner relative group">
                    {editAdminAvatarUrl ? (
                      <img
                        src={editAdminAvatarUrl}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-blue-400 font-black text-sm uppercase">
                        {(editAdminFullName || "SA").substring(0, 2)}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center space-x-2">
                      <label className="cursor-pointer px-3 py-1.5 rounded-xl bg-[#1E1E26] hover:bg-[#2A2A38] text-zinc-200 border border-[#2E2E3C] text-xs font-semibold flex items-center space-x-1.5 transition-colors">
                        <Camera className="w-3.5 h-3.5 text-blue-400" />
                        <span>Carregar Foto</span>
                        <input
                          type="file"
                          accept="image/png, image/jpeg, image/webp"
                          className="hidden"
                          onChange={(e) =>
                            handleAvatarFileChange(e, setEditAdminAvatarUrl, setEditAdminError)
                          }
                        />
                      </label>
                      {editAdminAvatarUrl && (
                        <button
                          type="button"
                          onClick={() => setEditAdminAvatarUrl("")}
                          className="px-2.5 py-1.5 rounded-xl bg-red-950/40 hover:bg-red-900/60 text-red-400 border border-red-800/40 text-xs font-semibold flex items-center space-x-1 transition-colors"
                          title="Remover foto"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remover</span>
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-zinc-500">
                      Formatos aceitos: PNG, JPG ou WEBP (máx. 5MB).
                    </p>
                  </div>
                </div>
                <div>
                  <input
                    type="url"
                    placeholder="Ou informe a URL direta da imagem (https://...)"
                    className="w-full bg-[#14141A] border border-[#24242F] rounded-xl px-3 py-1.5 text-[11px] text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-blue-500"
                    value={editAdminAvatarUrl}
                    onChange={(e) => setEditAdminAvatarUrl(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Nome Completo *</label>
                <input
                  type="text"
                  required
                  placeholder="Nome do administrador"
                  className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
                  value={editAdminFullName}
                  onChange={(e) => setEditAdminFullName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">E-mail de Acesso *</label>
                <input
                  type="email"
                  required
                  placeholder="admin@fightcore.com.br"
                  className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
                  value={editAdminEmail}
                  onChange={(e) => setEditAdminEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">CPF (Opcional)</label>
                <input
                  type="text"
                  placeholder="000.000.000-00"
                  className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 font-mono"
                  value={editAdminCpf}
                  onChange={(e) => setEditAdminCpf(e.target.value)}
                />
              </div>

              <div className="pt-2 border-t border-[#24242F] space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-zinc-300">Alterar Senha (Opcional)</label>
                  <span className="text-[10px] text-zinc-500">Deixe em branco para manter a atual</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <input
                      type="password"
                      placeholder="Nova senha"
                      className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 font-mono"
                      value={editAdminPassword}
                      onChange={(e) => setEditAdminPassword(e.target.value)}
                    />
                  </div>
                  <div>
                    <input
                      type="password"
                      placeholder="Confirmar senha"
                      className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 font-mono"
                      value={editAdminPasswordConfirm}
                      onChange={(e) => setEditAdminPasswordConfirm(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditAdminOpen(false);
                    setAdminToEdit(null);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-[#2E2E3C] text-xs font-semibold text-zinc-300 hover:bg-slate-800 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={editAdminLoading}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white text-xs font-bold shadow-sm transition-all disabled:opacity-50 flex items-center space-x-2"
                >
                  {editAdminLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>Salvar Alterações</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 6: GERENCIAR ADMINISTRADORES DA ACADEMIA                  */}
      {/* ============================================================== */}
      {isTenantAdminsModalOpen && selectedTenantForAdmins && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#14141A] border border-[#24242F] rounded-3xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl relative my-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-[#24242F]">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 rounded-2xl bg-purple-950/60 border border-purple-500/50 flex items-center justify-center text-purple-400 shrink-0">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-white">
                    Administradores: {selectedTenantForAdmins.trade_name}
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Gestores e administradores com acesso ao painel do dojô (/{selectedTenantForAdmins.slug}/admin)
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={handleOpenNewTenantAdmin}
                  className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm transition-all"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Novo Administrador</span>
                </button>
                <button
                  onClick={() => {
                    setIsTenantAdminsModalOpen(false);
                    setSelectedTenantForAdmins(null);
                  }}
                  className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-[#1E1E26]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {tenantAdminsError && (
              <div className="mb-4 p-3 rounded-xl bg-red-950/50 border border-red-500/50 text-red-200 text-xs flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
                <span>{tenantAdminsError}</span>
              </div>
            )}

            {isTenantAdminsLoading ? (
              <div className="py-12 flex flex-col items-center justify-center space-y-2 text-zinc-400">
                <RefreshCw className="w-6 h-6 animate-spin text-purple-400" />
                <p className="text-xs">Carregando administradores da academia...</p>
              </div>
            ) : tenantAdminsList.length === 0 ? (
              <div className="py-12 text-center text-zinc-400 bg-[#0D0D11] rounded-2xl border border-[#24242F]">
                <ShieldAlert className="w-8 h-8 text-zinc-500 mx-auto mb-2" />
                <p className="text-sm font-semibold text-white">Nenhum administrador encontrado</p>
                <p className="text-xs text-zinc-400 mt-1">
                  Cadastre o primeiro administrador responsável por este dojô.
                </p>
                <button
                  onClick={handleOpenNewTenantAdmin}
                  className="mt-4 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold inline-flex items-center space-x-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Cadastrar Administrador</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {tenantAdminsList.map((adm) => (
                  <div
                    key={adm.id}
                    className="p-4 rounded-2xl bg-[#0D0D11] border border-[#24242F] flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#2E2E3C] transition-all"
                  >
                    <div className="flex items-center space-x-3.5">
                      <div className="w-10 h-10 rounded-xl bg-purple-950/80 border border-purple-800 text-purple-300 font-bold text-xs flex items-center justify-center shrink-0">
                        {adm.fullName.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <h4 className="text-sm font-bold text-white">{adm.fullName}</h4>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              adm.status === "active"
                                ? "bg-emerald-950 text-emerald-400 border border-emerald-800"
                                : "bg-zinc-800 text-zinc-400 border border-zinc-700"
                            }`}
                          >
                            {adm.status === "active" ? "Ativo" : "Inativo"}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-400 mt-0.5">{adm.email}</p>
                        <div className="flex flex-wrap items-center gap-3 mt-1 text-[11px] text-zinc-500">
                          {adm.phone && <span>Tel: {maskPhone(adm.phone)}</span>}
                          {adm.cpf && <span>CPF: {maskCpf(adm.cpf)}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 self-end sm:self-auto">
                      <button
                        onClick={() => handleOpenEditTenantAdmin(adm)}
                        className="px-3 py-1.5 rounded-lg bg-[#1E1E26] hover:bg-[#252530] text-zinc-200 text-xs font-semibold flex items-center space-x-1.5 transition-colors border border-[#24242F]"
                        title="Editar dados deste administrador da academia"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-amber-400" />
                        <span>Editar</span>
                      </button>

                      {adm.status === "active" && (
                        <button
                          onClick={() => handleDeleteTenantAdmin(adm)}
                          className="p-1.5 rounded-lg bg-red-950/40 border border-red-800/40 hover:bg-red-900/60 text-red-400 transition-colors"
                          title="Inativar este administrador"
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 7: FORMULÁRIO DE ADMINISTRADOR DE ACADEMIA               */}
      {/* ============================================================== */}
      {isTenantAdminFormOpen && selectedTenantForAdmins && (
        <div className="fixed inset-0 z-55 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#14141A] border border-[#24242F] rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-purple-950/60 border border-purple-500/50 flex items-center justify-center text-purple-400">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {tenantAdminEditing ? "Editar Administrador" : "Novo Administrador"}
                  </h3>
                  <p className="text-xs text-zinc-400">{selectedTenantForAdmins.trade_name}</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsTenantAdminFormOpen(false);
                  setTenantAdminEditing(null);
                }}
                className="text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {tenantAdminFormError && (
              <div className="mb-4 p-3 rounded-xl bg-red-950/50 border border-red-500/50 text-red-200 text-xs flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
                <span>{tenantAdminFormError}</span>
              </div>
            )}

            <form onSubmit={handleSaveTenantAdmin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Nome Completo *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Mestre Carlos Silva"
                  className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500"
                  value={tenantAdminFullName}
                  onChange={(e) => setTenantAdminFullName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">E-mail de Acesso *</label>
                <input
                  type="email"
                  required
                  placeholder="admin@dojo.com.br"
                  className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500"
                  value={tenantAdminEmail}
                  onChange={(e) => setTenantAdminEmail(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Telefone / WhatsApp</label>
                  <input
                    type="tel"
                    placeholder="(11) 99999-9999"
                    className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500"
                    value={tenantAdminPhone}
                    onChange={(e) => setTenantAdminPhone(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">CPF</label>
                  <input
                    type="text"
                    placeholder="000.000.000-00"
                    className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500 font-mono"
                    value={tenantAdminCpf}
                    onChange={(e) => setTenantAdminCpf(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Status da Conta</label>
                <select
                  value={tenantAdminStatus}
                  onChange={(e) => setTenantAdminStatus(e.target.value)}
                  className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="active">Ativo (Acesso Liberado)</option>
                  <option value="inactive">Inativo (Acesso Bloqueado)</option>
                </select>
              </div>

              <div className="pt-2 border-t border-[#24242F] space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-zinc-300">
                    {tenantAdminEditing ? "Alterar Senha (Opcional)" : "Senha de Acesso *"}
                  </label>
                  {tenantAdminEditing && (
                    <span className="text-[10px] text-zinc-500">Deixe em branco para manter a atual</span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <input
                      type="password"
                      required={!tenantAdminEditing}
                      placeholder={tenantAdminEditing ? "Nova senha" : "Senha inicial"}
                      className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500 font-mono"
                      value={tenantAdminPassword}
                      onChange={(e) => setTenantAdminPassword(e.target.value)}
                    />
                  </div>
                  <div>
                    <input
                      type="password"
                      required={!tenantAdminEditing || !!tenantAdminPassword}
                      placeholder="Confirmar senha"
                      className="w-full bg-[#0D0D11] border border-[#24242F] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500 font-mono"
                      value={tenantAdminPasswordConfirm}
                      onChange={(e) => setTenantAdminPasswordConfirm(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsTenantAdminFormOpen(false);
                    setTenantAdminEditing(null);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-[#2E2E3C] text-xs font-semibold text-zinc-300 hover:bg-slate-800 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={tenantAdminFormLoading}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 active:bg-purple-700 text-white text-xs font-bold shadow-sm transition-all disabled:opacity-50 flex items-center space-x-2"
                >
                  {tenantAdminFormLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{tenantAdminEditing ? "Salvar Alterações" : "Criar Administrador"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {deletingTenant && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#140e10] border border-red-500/40 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative">
            <div className="text-center mb-6">
              <div className="w-14 h-14 rounded-2xl bg-red-950/80 border-2 border-red-500 flex items-center justify-center mx-auto mb-4 text-red-400 shadow-xl shadow-red-500/20">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-black text-white">Excluir Academia Definitivamente?</h3>
              <p className="text-xs text-zinc-300 mt-2 leading-relaxed">
                Você está prestes a excluir a academia <strong className="text-red-400">{deletingTenant.trade_name}</strong>.
              </p>
              <div className="mt-4 p-3 rounded-xl bg-red-950/40 border border-red-800/40 text-left text-xs text-red-200 space-y-1">
                <p>⚠️ Todos os alunos cadastrados serão removidos.</p>
                <p>⚠️ Histórico de presenças e turmas serão apagados.</p>
                <p>⚠️ O link /{deletingTenant.slug} deixará de existir.</p>
                <p>⚠️ Esta ação é irreversível.</p>
              </div>
            </div>

            <div className="flex items-center justify-center space-x-3">
              <button
                type="button"
                onClick={() => setDeletingTenant(null)}
                className="px-4 py-2.5 rounded-xl border border-[#2E2E3C] text-xs font-semibold text-zinc-300 hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleteLoading}
                className="px-5 py-2.5 rounded-xl bg-[#FF2E4D] hover:bg-[#E02442] text-white text-xs font-black shadow-lg shadow-red-600/30 disabled:opacity-50 flex items-center space-x-1.5"
              >
                {isDeleteLoading ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>Confirmar Exclusão</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 8: CRIAR / EDITAR PLANO DE ASSINATURA                    */}
      {/* ============================================================== */}
      {isPlanModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#14141A] border border-[#24242F] rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative my-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-2.5">
                <div className="w-10 h-10 rounded-xl bg-red-950/60 border border-red-800/60 flex items-center justify-center text-red-400">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {editingPlan ? `Editar Plano: ${editingPlan.name}` : "Novo Plano de Assinatura"}
                  </h3>
                  <p className="text-xs text-zinc-400">Configuração de precificação e limites operacionais</p>
                </div>
              </div>
              <button
                onClick={() => setIsPlanModalOpen(false)}
                className="text-zinc-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {planModalError && (
              <div className="mb-4 p-3 rounded-xl bg-red-950/50 border border-red-500/50 text-red-200 text-xs">
                {planModalError}
              </div>
            )}

            <form onSubmit={handleSavePlan} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Nome do Plano *
                  </label>
                  <input
                    type="text"
                    required
                    value={planForm.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPlanForm((prev) => ({
                        ...prev,
                        name: val,
                        slug: !editingPlan && !prev.slug ? val.toLowerCase().replace(/[^a-z0-9]/g, "-") : prev.slug,
                      }));
                    }}
                    placeholder="Ex: Pro, Champion, Elite"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-[#24242F] text-white text-xs placeholder:text-zinc-600 focus:outline-none focus:border-[#FF2E4D]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Slug Identificador *
                  </label>
                  <input
                    type="text"
                    required
                    value={planForm.slug}
                    onChange={(e) => setPlanForm({ ...planForm, slug: e.target.value })}
                    placeholder="Ex: pro, champion, elite"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-[#24242F] text-white text-xs placeholder:text-zinc-600 focus:outline-none focus:border-[#FF2E4D] font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                  Descrição do Plano
                </label>
                <input
                  type="text"
                  value={planForm.description}
                  onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })}
                  placeholder="Ex: A solução completa para academias e dojos em crescimento."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-[#24242F] text-white text-xs placeholder:text-zinc-600 focus:outline-none focus:border-[#FF2E4D]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Preço (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={planForm.monthlyPrice}
                    onChange={(e) => setPlanForm({ ...planForm, monthlyPrice: e.target.value })}
                    placeholder="279.00"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-[#24242F] text-white text-xs focus:outline-none focus:border-[#FF2E4D] font-mono"
                  />
                </div>

                <div className="sm:col-span-1">
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Máx. Alunos *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={planForm.maxStudents}
                    onChange={(e) => setPlanForm({ ...planForm, maxStudents: e.target.value })}
                    placeholder="200"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-[#24242F] text-white text-xs focus:outline-none focus:border-[#FF2E4D] font-mono"
                  />
                </div>

                <div className="sm:col-span-1">
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Máx. Profs *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={planForm.maxTeachers}
                    onChange={(e) => setPlanForm({ ...planForm, maxTeachers: e.target.value })}
                    placeholder="8"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-[#24242F] text-white text-xs focus:outline-none focus:border-[#FF2E4D] font-mono"
                  />
                </div>

                <div className="sm:col-span-1">
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Unidades *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={planForm.maxUnits}
                    onChange={(e) => setPlanForm({ ...planForm, maxUnits: e.target.value })}
                    placeholder="1"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-[#24242F] text-white text-xs focus:outline-none focus:border-[#FF2E4D] font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                  Recursos Inclusos (um item por linha)
                </label>
                <textarea
                  rows={4}
                  value={planForm.featuresText}
                  onChange={(e) => setPlanForm({ ...planForm, featuresText: e.target.value })}
                  placeholder="Alunos e Matrículas&#10;Chamada de Tatame&#10;Controle Financeiro & PIX&#10;Landing Page Personalizada"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-[#24242F] text-white text-xs placeholder:text-zinc-600 focus:outline-none focus:border-[#FF2E4D] font-mono leading-relaxed"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-[#09090B] border border-[#24242F] flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-white block">Status do Plano</span>
                  <span className="text-[11px] text-zinc-400">
                    Planos ativos aparecem na landing page e esteira de cadastro
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={planForm.isActive}
                    onChange={(e) => setPlanForm({ ...planForm, isActive: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#FF2E4D]"></div>
                </label>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsPlanModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#24242F] text-xs font-semibold text-zinc-300 hover:bg-zinc-800 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingPlan}
                  className="px-5 py-2.5 rounded-xl bg-[#FF2E4D] hover:bg-[#E02442] active:bg-red-700 text-white text-xs font-bold transition-all disabled:opacity-50 flex items-center space-x-2"
                >
                  {isSavingPlan ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Salvando...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>{editingPlan ? "Salvar Alterações" : "Criar Plano"}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
