/**
 * Gerador de Payload PIX Padrão Banco Central do Brasil (BR Code EMV / ISO 18004).
 * Gera o código "Copia e Cola" 100% compatível com qualquer aplicativo bancário (Nubank, Itaú, Bradesco, Inter, Santander, BB, Mercado Pago, etc.)
 */

function getByteLength(str: string): number {
  if (typeof Buffer !== "undefined") {
    return Buffer.byteLength(str, "utf8");
  }
  return new TextEncoder().encode(str).length;
}

function formatField(id: string, value: string): string {
  const len = getByteLength(value).toString().padStart(2, "0");
  return `${id}${len}${value}`;
}

/**
 * Cálculo do CRC16-CCITT (Polinômio 0x1021, Valor Inicial 0xFFFF, padrão BACEN).
 */
export function crc16(payload: string): string {
  let crc = 0xffff;
  const polynomial = 0x1021;

  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = (crc << 1) ^ polynomial;
      } else {
        crc <<= 1;
      }
      crc &= 0xffff;
    }
  }

  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/**
 * Sanitiza a chave PIX segundo a norma estrita do Banco Central do Brasil:
 * - CPF: exatamente 11 dígitos numéricos (sem pontos ou traços).
 * - CNPJ: exatamente 14 dígitos numéricos (sem pontuação).
 * - Telefone: formato internacional E.164 com prefixo +55 e DDD (ex: +5511999998888).
 * - E-mail: minúsculo, sem espaços.
 * - Chave Aleatória: minúsculo, sem espaços.
 */
export function cleanPixKey(key: string = "", keyType?: "cpf" | "cnpj" | "phone" | "email" | "random" | string): string {
  if (!key) return "";
  const trimmed = key.trim();
  const digitsOnly = trimmed.replace(/\D/g, "");

  // Se explicitamente telefone, ou se começa com '(' ou '+'
  if (keyType === "phone" || trimmed.startsWith("(") || trimmed.startsWith("+")) {
    if (trimmed.startsWith("+55")) {
      return `+${digitsOnly}`;
    }
    if (digitsOnly.startsWith("55") && (digitsOnly.length === 12 || digitsOnly.length === 13)) {
      return `+${digitsOnly}`;
    }
    return `+55${digitsOnly}`;
  }

  // Se explicitamente CPF ou se possui 11 dígitos numéricos
  if (keyType === "cpf" || (digitsOnly.length === 11 && !trimmed.includes("@"))) {
    return digitsOnly;
  }

  // Se explicitamente CNPJ ou se possui 14 dígitos numéricos
  if (keyType === "cnpj" || digitsOnly.length === 14) {
    return digitsOnly;
  }

  // Se for E-mail
  if (keyType === "email" || trimmed.includes("@")) {
    return trimmed.toLowerCase().replace(/\s+/g, "");
  }

  // Chave Aleatória EVP (UUID) ou outro
  return trimmed.toLowerCase().replace(/\s+/g, "");
}

export interface PixPayloadParams {
  key: string;            // Chave PIX (CPF, CNPJ, E-mail, Celular ou Chave Aleatória)
  keyType?: "cpf" | "cnpj" | "phone" | "email" | "random" | string;
  receiverName: string;   // Nome do titular / academia (máx 25 chars)
  city: string;           // Cidade da academia (máx 15 chars)
  amount?: number;        // Valor opcional (ex: 150.00)
  reference?: string;     // Identificador da fatura / txid
}

export function generatePixPayload(params: PixPayloadParams): string {
  const cleanKey = cleanPixKey(params.key, params.keyType);

  // Sanitização de Nome: apenas ASCII alfanumérico e espaços, máx 25 caracteres
  const cleanName = (params.receiverName || "ACADEMIA")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .trim()
    .substring(0, 25) || "ACADEMIA";

  // Sanitização de Cidade: apenas ASCII MAIÚSCULAS, máx 15 caracteres
  const cleanCity = (params.city || "BRASIL")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .toUpperCase()
    .trim()
    .substring(0, 15) || "BRASIL";

  // Identificador da transação / txid
  let txId = (params.reference || "***").trim();
  if (txId !== "***") {
    txId = txId.replace(/[^a-zA-Z0-9]/g, "").substring(0, 25);
  }
  if (!txId) txId = "***";

  // ID 00: Payload Format Indicator (01)
  const payloadFormat = formatField("00", "01");

  // ID 01: Point of Initiation Method (11 = QR Estático Reutilizável)
  const pointOfInitiation = formatField("01", "11");

  // ID 26: Merchant Account Information (GUI + Chave)
  const gui = formatField("00", "br.gov.bcb.pix");
  const keyField = formatField("01", cleanKey);
  const merchantAccountInfo = formatField("26", `${gui}${keyField}`);

  // ID 52: Merchant Category Code (0000 geral)
  const mcc = formatField("52", "0000");

  // ID 53: Transaction Currency (986 = BRL)
  const currency = formatField("53", "986");

  // ID 54: Transaction Amount (opcional)
  let amountField = "";
  if (params.amount && params.amount > 0) {
    amountField = formatField("54", params.amount.toFixed(2));
  }

  // ID 58: Country Code (BR)
  const countryCode = formatField("58", "BR");

  // ID 59: Merchant Name
  const merchantName = formatField("59", cleanName);

  // ID 60: Merchant City
  const merchantCity = formatField("60", cleanCity);

  // ID 62: Additional Data Field Template (TXID)
  const additionalDataField = formatField("62", formatField("05", txId));

  // Monta payload sem o CRC
  const rawPayload = `${payloadFormat}${pointOfInitiation}${merchantAccountInfo}${mcc}${currency}${amountField}${countryCode}${merchantName}${merchantCity}${additionalDataField}6304`;

  // Calcula e concatena o CRC16 final
  const checksum = crc16(rawPayload);

  return `${rawPayload}${checksum}`;
}
