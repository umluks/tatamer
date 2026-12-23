import { NextRequest, NextResponse } from "next/server";
import { z, type ZodType } from "zod";

export type ParsedBodyResult<T> =
  | { success: true; data: T }
  | { success: false; response: NextResponse };

/**
 * Faz o parse seguro do corpo JSON de uma requisição HTTP e valida contra um schema Zod.
 * Retorna HTTP 400 com mensagem legível em caso de JSON inválido ou violação de contrato.
 */
export async function parseRequestBody<T>(
  req: NextRequest,
  schema: ZodType<T>
): Promise<ParsedBodyResult<T>> {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return {
      success: false,
      response: NextResponse.json(
        { success: false, error: "Corpo da requisição JSON inválido ou vazio." },
        { status: 400 }
      ),
    };
  }

  const parsed = schema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const pathLabel = firstIssue?.path?.length ? `${firstIssue.path.join(".")}: ` : "";
    return {
      success: false,
      response: NextResponse.json(
        {
          success: false,
          error: `Dados inválidos: ${pathLabel}${firstIssue?.message || "verifique os campos enviados."}`,
          issues: parsed.error.issues.map((i) => ({
            path: i.path.join("."),
            message: i.message,
          })),
        },
        { status: 400 }
      ),
    };
  }

  return { success: true, data: parsed.data };
}

/** Schema reutilizável para UUIDs válidos. */
export const uuidSchema = z.string().uuid("Identificador UUID inválido.");

/** Schema reutilizável para datas ISO YYYY-MM-DD. */
export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}/, "Data deve estar no formato YYYY-MM-DD.");
