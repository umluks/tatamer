import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { AttendanceService } from "@/core/services/attendanceService";
import { checkStudentAccess } from "@/lib/rbac";
import { withTenantDb } from "@/lib/db";
import { parseRequestBody } from "@/lib/validation";

const StudentCheckinSchema = z.object({
  studentId: z.string().uuid("studentId inválido").optional(),
  classId: z.string().uuid("classId inválido"),
  sessionDate: z.string().min(8).optional(),
  method: z.enum(["qr_code", "student_app", "manual", "teacher_app"]).optional(),
});

interface ScheduleItem {
  day_of_week: number;
  start_time: string;
  end_time: string;
}

function getSaoPauloNowParts(): { dateStr: string; dayOfWeek: number; minutesOfDay: number } {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = Object.fromEntries(fmt.formatToParts(now).map((p) => [p.type, p.value]));
  const dateStr = `${parts.year}-${parts.month}-${parts.day}`;
  const [y, m, d] = dateStr.split("-").map(Number);
  const dayOfWeek = new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay();
  const hour = Number(parts.hour === "24" ? "0" : parts.hour);
  const minute = Number(parts.minute);
  return { dateStr, dayOfWeek, minutesOfDay: hour * 60 + minute };
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const parsed = await parseRequestBody(req, StudentCheckinSchema);
    if (!parsed.success) return parsed.response;
    const { studentId, classId, sessionDate, method } = parsed.data;

    const access = checkStudentAccess(req, slug, studentId);
    if (!access.allowed) {
      return NextResponse.json({ error: access.error }, { status: 401 });
    }
    const effectiveStudentId =
      access.role === "student" && access.studentId ? access.studentId : studentId;

    if (!effectiveStudentId || !classId) {
      return NextResponse.json(
        { error: "Aluno e Turma são obrigatórios para realizar o check-in." },
        { status: 400 }
      );
    }

    const spNow = getSaoPauloNowParts();
    const todayDate = sessionDate || spNow.dateStr;

    const supabase = createAdminClient();
    const { data: tenant } = await supabase
      .from("tenants")
      .select("id, status")
      .eq("slug", slug)
      .maybeSingle();

    if (!tenant) {
      return NextResponse.json({ error: "Academia não encontrada." }, { status: 404 });
    }

    if (tenant.status === "suspended" || tenant.status === "cancelled") {
      return NextResponse.json(
        { error: "Academia suspensa. Check-in indisponível." },
        { status: 403 }
      );
    }

    const { data: classData } = await supabase
      .from("classes")
      .select(`id, name, max_capacity, is_active, class_schedules(day_of_week, start_time, end_time)`)
      .eq("id", classId)
      .eq("tenant_id", tenant.id)
      .maybeSingle();

    if (!classData || classData.is_active === false) {
      return NextResponse.json({ error: "Turma não encontrada ou inativa." }, { status: 404 });
    }

    const schedules: ScheduleItem[] = (classData.class_schedules || []).map((s: any) => ({
      day_of_week: s.day_of_week,
      start_time: s.start_time,
      end_time: s.end_time || "23:59:59",
    }));

    // 1. Validação da janela de check-in em horário de Brasília (24h antes até 4h após o término)
    if (schedules.length > 0) {
      const [year, month, day] = todayDate.split("-").map(Number);
      const sessionDayOfWeek = new Date(Date.UTC(year, month - 1, day, 12, 0, 0)).getUTCDay();
      const matchingSchedule =
        schedules.find((s) => s.day_of_week === sessionDayOfWeek) || schedules[0];

      const [startHour, startMin] = matchingSchedule.start_time.split(":").map(Number);
      const [endHour, endMin] = matchingSchedule.end_time.split(":").map(Number);

      // Converte para epoch UTC considerando BRT (UTC-3)
      const classStartUtcMs = Date.UTC(year, month - 1, day, startHour + 3, startMin, 0);
      const classEndUtcMs = Date.UTC(year, month - 1, day, endHour + 3, endMin, 0);
      const nowMs = Date.now();

      const minCheckinMs = classStartUtcMs - 24 * 60 * 60 * 1000;
      const maxCheckinMs = classEndUtcMs + 4 * 60 * 60 * 1000;

      if (nowMs < minCheckinMs) {
        return NextResponse.json(
          {
            error:
              "Check-in antecipado indisponível. Só é possível confirmar presença a partir de 24 horas antes do início da aula.",
          },
          { status: 400 }
        );
      }
      if (nowMs > maxCheckinMs) {
        return NextResponse.json(
          {
            error:
              "Prazo de check-in encerrado. A confirmação de presença expira 4 horas após o término da aula.",
          },
          { status: 400 }
        );
      }
    }

    const checkinCode = `TAT-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const validMethod = method === "qr_code" ? "qr_code" : "student_app";

    const attendance = await withTenantDb(tenant.id, async (client) => {
      // Verifica duplicidade
      const dupRes = await client.query(
        `SELECT id FROM public.attendances
         WHERE tenant_id = $1 AND student_id = $2 AND class_id = $3 AND session_date = $4`,
        [tenant.id, effectiveStudentId, classId, todayDate]
      );
      if (dupRes.rows.length > 0) {
        throw new Error("DUPLICATE_CHECKIN");
      }

      // Verifica capacidade máxima da turma
      if (classData.max_capacity && classData.max_capacity > 0) {
        const capRes = await client.query(
          `SELECT COUNT(*)::int AS total FROM public.attendances
           WHERE tenant_id = $1 AND class_id = $2 AND session_date = $3`,
          [tenant.id, classId, todayDate]
        );
        if ((capRes.rows[0]?.total || 0) >= classData.max_capacity) {
          throw new Error("CLASS_FULL");
        }
      }

      const { rows } = await client.query(
        `INSERT INTO public.attendances
           (tenant_id, class_id, student_id, session_date, checked_in_at, checkin_method, teacher_notes)
         VALUES ($1, $2, $3, $4, NOW(), $5, $6)
         RETURNING *`,
        [
          tenant.id,
          classId,
          effectiveStudentId,
          todayDate,
          validMethod,
          `Check-in digital realizado pelo atleta (${validMethod}) [Cód: ${checkinCode}]`,
        ]
      );
      return rows[0];
    });

    AttendanceService.checkAndTriggerMilestone(tenant.id, effectiveStudentId);

    return NextResponse.json({
      success: true,
      message: "Check-in confirmado com sucesso! Seu treino está registrado.",
      attendance: {
        ...attendance,
        checkinCode,
        className: classData.name,
      },
    });
  } catch (err: any) {
    if (err?.message === "DUPLICATE_CHECKIN") {
      return NextResponse.json(
        { error: "Você já realizou check-in para esta aula hoje." },
        { status: 400 }
      );
    }
    if (err?.message === "CLASS_FULL") {
      return NextResponse.json(
        { error: "A turma atingiu a capacidade máxima de alunos para esta sessão." },
        { status: 400 }
      );
    }
    console.error("[student-portal/checkin] Erro:", err);
    return NextResponse.json(
      { error: err?.message || "Erro inesperado ao realizar check-in." },
      { status: 500 }
    );
  }
}
