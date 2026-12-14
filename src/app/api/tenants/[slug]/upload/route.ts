import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { checkStudentAccess, checkTenantAccess } from "@/lib/rbac";
import { withTenantDb } from "@/lib/db";

const ALLOWED_MIMES = new Set(["image/png", "image/jpeg", "image/webp", "image/svg+xml"]);
const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

function detectValidImageMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 8) return false;
  if (mimeType === "image/png") {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mimeType === "image/jpeg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === "image/webp") {
    return buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP";
  }
  if (mimeType === "image/svg+xml") {
    const text = buf.toString("utf8").toLowerCase();
    // Bloqueia scripts, foreignObject, animações com eventos ou handlers inline em todo o SVG
    if (
      text.includes("<script") ||
      text.includes("<foreignobject") ||
      text.includes("javascript:") ||
      /\bon[a-z]+\s*=/.test(text)
    ) {
      return false;
    }
    return text.includes("<svg");
  }
  return false;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    let fileBuffer: Buffer | null = null;
    let mimeType = "";
    let fileName = "upload.png";
    let ownerType = "user_avatar";
    let ownerId: string | null = null;

    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file") as File | null;
      ownerType = String(formData.get("ownerType") || "user_avatar");
      const rawOwnerId = formData.get("ownerId");
      ownerId = rawOwnerId ? String(rawOwnerId) : null;

      if (!file) {
        return NextResponse.json({ success: false, error: "Nenhum arquivo enviado." }, { status: 400 });
      }
      mimeType = file.type;
      fileName = file.name || "imagem";
      const arrBuf = await file.arrayBuffer();
      fileBuffer = Buffer.from(arrBuf);
    } else {
      const body = await req.json();
      ownerType = body.ownerType || "user_avatar";
      ownerId = body.ownerId || null;
      fileName = body.fileName || "imagem";
      const dataUrl: string = body.dataUrl || "";

      const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
      if (!match) {
        return NextResponse.json({ success: false, error: "Formato de imagem inválido." }, { status: 400 });
      }
      mimeType = match[1];
      fileBuffer = Buffer.from(match[2], "base64");
    }

    const allowedOwnerTypes = ["tenant_logo", "user_avatar", "student_photo", "teacher_photo"];
    if (!allowedOwnerTypes.includes(ownerType)) {
      return NextResponse.json({ success: false, error: "Tipo de destino inválido." }, { status: 400 });
    }

    // Validação estrita de permissão por perfil e escopo do tenant
    if (ownerType === "tenant_logo") {
      const access = checkTenantAccess(req, slug);
      if (!access.allowed || access.role === "teacher") {
        return NextResponse.json({ success: false, error: "Apenas administradores podem alterar o logotipo da academia." }, { status: 403 });
      }
    } else if (ownerType === "student_photo") {
      const access = checkStudentAccess(req, slug, ownerId);
      if (!access.allowed) {
        return NextResponse.json({ success: false, error: access.error }, { status: 403 });
      }
      if (access.role === "student" && access.studentId) {
        ownerId = access.studentId;
      }
    } else {
      const access = checkTenantAccess(req, slug);
      if (!access.allowed) {
        return NextResponse.json({ success: false, error: access.error }, { status: 403 });
      }
    }

    if (!ALLOWED_MIMES.has(mimeType)) {
      return NextResponse.json(
        { success: false, error: "Formato não permitido. Utilize PNG, JPEG, WebP ou SVG." },
        { status: 400 }
      );
    }

    if (!fileBuffer || fileBuffer.length === 0 || fileBuffer.length > MAX_BYTES) {
      return NextResponse.json(
        { success: false, error: "O arquivo deve ter tamanho entre 1 byte e 2MB." },
        { status: 400 }
      );
    }

    if (!detectValidImageMagicBytes(fileBuffer, mimeType)) {
      return NextResponse.json(
        { success: false, error: "Arquivo de imagem corrompido ou inseguro." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase
      .from("tenants")
      .select("id, visual_identity")
      .eq("slug", slug)
      .maybeSingle();

    if (!tenant) {
      return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });
    }

    const mediaId = await withTenantDb(tenant.id, async (client) => {
      // Remove mídias anteriores do mesmo dono para evitar acúmulo de lixo no banco
      if (ownerType === "tenant_logo") {
        await client.query(
          `DELETE FROM public.tenant_media WHERE tenant_id = $1 AND owner_type = 'tenant_logo'`,
          [tenant.id]
        );
      } else if (ownerId) {
        await client.query(
          `DELETE FROM public.tenant_media WHERE tenant_id = $1 AND owner_type = $2 AND owner_id = $3`,
          [tenant.id, ownerType, ownerId]
        );
      }

      const { rows } = await client.query(
        `INSERT INTO public.tenant_media (tenant_id, owner_type, owner_id, file_name, mime_type, size_bytes, data)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [tenant.id, ownerType, ownerId || null, fileName.slice(0, 120), mimeType, fileBuffer!.length, fileBuffer]
      );
      return rows[0].id as string;
    });

    const publicUrl = `/api/tenants/${slug}/media/${mediaId}`;

    // Atualiza referência na entidade correspondente
    if (ownerType === "tenant_logo") {
      const currentVisual = (tenant.visual_identity as any) || {};
      await supabase
        .from("tenants")
        .update({
          logo_url: publicUrl,
          visual_identity: { ...currentVisual, logoUrl: publicUrl },
          updated_at: new Date().toISOString(),
        })
        .eq("id", tenant.id);
    } else if (ownerType === "student_photo" && ownerId) {
      const { data: st } = await supabase
        .from("students")
        .select("user_id")
        .eq("id", ownerId)
        .eq("tenant_id", tenant.id)
        .maybeSingle();
      await supabase.from("students").update({ photo_url: publicUrl }).eq("id", ownerId).eq("tenant_id", tenant.id);
      if (st?.user_id) {
        await supabase.from("app_users").update({ avatar_url: publicUrl }).eq("id", st.user_id).eq("tenant_id", tenant.id);
      }
    } else if (ownerType === "teacher_photo" && ownerId) {
      const { data: tch } = await supabase
        .from("teachers")
        .select("user_id")
        .eq("id", ownerId)
        .eq("tenant_id", tenant.id)
        .maybeSingle();
      await supabase.from("teachers").update({ photo_url: publicUrl }).eq("id", ownerId).eq("tenant_id", tenant.id);
      if (tch?.user_id) {
        await supabase.from("app_users").update({ avatar_url: publicUrl }).eq("id", tch.user_id).eq("tenant_id", tenant.id);
      }
    } else if (ownerType === "user_avatar" && ownerId) {
      await supabase.from("app_users").update({ avatar_url: publicUrl }).eq("id", ownerId).eq("tenant_id", tenant.id);
      await supabase.from("students").update({ photo_url: publicUrl }).eq("user_id", ownerId).eq("tenant_id", tenant.id);
      await supabase.from("teachers").update({ photo_url: publicUrl }).eq("user_id", ownerId).eq("tenant_id", tenant.id);
    }

    return NextResponse.json({ success: true, mediaId, url: publicUrl });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message || "Erro ao enviar arquivo." }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const { searchParams } = new URL(req.url);
    const ownerType = searchParams.get("ownerType") || "";
    let ownerId = searchParams.get("ownerId");

    if (ownerType === "tenant_logo") {
      const access = checkTenantAccess(req, slug);
      if (!access.allowed || access.role === "teacher") {
        return NextResponse.json({ success: false, error: "Apenas administradores podem remover o logotipo." }, { status: 403 });
      }
    } else if (ownerType === "student_photo") {
      const access = checkStudentAccess(req, slug, ownerId);
      if (!access.allowed) return NextResponse.json({ success: false, error: access.error }, { status: 403 });
      if (access.role === "student" && access.studentId) ownerId = access.studentId;
    } else {
      const access = checkTenantAccess(req, slug);
      if (!access.allowed) return NextResponse.json({ success: false, error: access.error }, { status: 403 });
    }

    const supabase = createAdminClient();
    const { data: tenant } = await supabase
      .from("tenants")
      .select("id, visual_identity")
      .eq("slug", slug)
      .maybeSingle();
    if (!tenant) return NextResponse.json({ success: false, error: "Academia não encontrada." }, { status: 404 });

    await withTenantDb(tenant.id, async (client) => {
      if (ownerType === "tenant_logo") {
        await client.query(`DELETE FROM public.tenant_media WHERE tenant_id = $1 AND owner_type = 'tenant_logo'`, [tenant.id]);
      } else if (ownerId) {
        await client.query(
          `DELETE FROM public.tenant_media WHERE tenant_id = $1 AND owner_type = $2 AND owner_id = $3`,
          [tenant.id, ownerType, ownerId]
        );
      }
    });

    if (ownerType === "tenant_logo") {
      const currentVisual = (tenant.visual_identity as any) || {};
      await supabase
        .from("tenants")
        .update({
          logo_url: null,
          visual_identity: { ...currentVisual, logoUrl: "" },
          updated_at: new Date().toISOString(),
        })
        .eq("id", tenant.id);
    } else if (ownerType === "student_photo" && ownerId) {
      const { data: st } = await supabase.from("students").select("user_id").eq("id", ownerId).eq("tenant_id", tenant.id).maybeSingle();
      await supabase.from("students").update({ photo_url: null }).eq("id", ownerId).eq("tenant_id", tenant.id);
      if (st?.user_id) await supabase.from("app_users").update({ avatar_url: null }).eq("id", st.user_id).eq("tenant_id", tenant.id);
    } else if (ownerType === "teacher_photo" && ownerId) {
      const { data: tch } = await supabase.from("teachers").select("user_id").eq("id", ownerId).eq("tenant_id", tenant.id).maybeSingle();
      await supabase.from("teachers").update({ photo_url: null }).eq("id", ownerId).eq("tenant_id", tenant.id);
      if (tch?.user_id) await supabase.from("app_users").update({ avatar_url: null }).eq("id", tch.user_id).eq("tenant_id", tenant.id);
    } else if (ownerType === "user_avatar" && ownerId) {
      await supabase.from("app_users").update({ avatar_url: null }).eq("id", ownerId).eq("tenant_id", tenant.id);
      await supabase.from("students").update({ photo_url: null }).eq("user_id", ownerId).eq("tenant_id", tenant.id);
      await supabase.from("teachers").update({ photo_url: null }).eq("user_id", ownerId).eq("tenant_id", tenant.id);
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
