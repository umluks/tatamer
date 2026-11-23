import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ cep: string }> }
) {
  try {
    const { cep } = await params;
    const cleanCep = (cep || "").replace(/\D/g, "");

    if (cleanCep.length !== 8) {
      return NextResponse.json(
        { success: false, error: "CEP deve conter exatamente 8 dígitos numéricos." },
        { status: 400 }
      );
    }

    // 1. Tenta consulta primária via ViaCEP
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const viacepRes = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`, {
        signal: controller.signal,
        headers: { "User-Agent": "FightCore/1.0" },
      });
      clearTimeout(timeoutId);

      if (viacepRes.ok) {
        const data = await viacepRes.json();
        if (!data.erro) {
          return NextResponse.json({
            success: true,
            street: data.logradouro || "",
            neighborhood: data.bairro || "",
            city: data.localidade || "",
            state: data.uf || "",
            zipCode: data.cep || cleanCep,
            complement: data.complemento || "",
          });
        }
      }
    } catch (viaCepErr) {
      console.warn("[ViaCEP] Falha na consulta, tentando BrasilAPI...", viaCepErr);
    }

    // 2. Fallback via BrasilAPI
    try {
      const brasilApiRes = await fetch(`https://brasilapi.com.br/api/cep/v1/${cleanCep}`, {
        headers: { "User-Agent": "FightCore/1.0" },
      });

      if (brasilApiRes.ok) {
        const data = await brasilApiRes.json();
        return NextResponse.json({
          success: true,
          street: data.street || "",
          neighborhood: data.neighborhood || "",
          city: data.city || "",
          state: data.state || "",
          zipCode: data.cep || cleanCep,
        });
      }
    } catch (brasilApiErr) {
      console.error("[BrasilAPI] Erro ao consultar CEP:", brasilApiErr);
    }

    return NextResponse.json(
      { success: false, error: "CEP não encontrado ou serviço indisponível." },
      { status: 404 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Erro interno ao processar CEP." },
      { status: 500 }
    );
  }
}
