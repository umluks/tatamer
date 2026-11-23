/**
 * Utilitários de Máscaras e Formatação em Tempo Real para o FightCore
 * Suporte a: CPF, CNPJ, Telefone/Celular (8 e 9 dígitos), CEP, Data, Hora, Moeda e Email.
 */

/**
 * Remove qualquer caractere que não seja numérico.
 */
export function unmask(value: string = ""): string {
  return value.replace(/\D/g, "");
}

/**
 * Máscara progressiva de CPF: 000.000.000-00
 */
export function maskCpf(value: string = ""): string {
  const digits = unmask(value).slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
}

/**
 * Máscara progressiva de CNPJ: 00.000.000/0000-00
 */
export function maskCnpj(value: string = ""): string {
  const digits = unmask(value).slice(0, 14);
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
  if (digits.length <= 12) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12, 14)}`;
}

/**
 * Máscara dinâmica CPF ou CNPJ (híbrida para logins ou chaves PIX)
 */
export function maskCpfCnpj(value: string = ""): string {
  const digits = unmask(value);
  if (digits.length <= 11) {
    return maskCpf(digits);
  }
  return maskCnpj(digits);
}

/**
 * Máscara progressiva de Telefone ou Celular:
 * - Fixo: (00) 0000-0000 (10 dígitos)
 * - Celular: (00) 00000-0000 (11 dígitos)
 */
export function maskPhone(value: string = ""): string {
  const digits = unmask(value).slice(0, 11);
  if (digits.length === 0) return "";
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  // Celular com 9 dígitos
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
}

/**
 * Máscara progressiva de CEP: 00000-000
 */
export function maskCep(value: string = ""): string {
  const digits = unmask(value).slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5, 8)}`;
}

/**
 * Máscara de Data: DD/MM/AAAA
 */
export function maskDate(value: string = ""): string {
  const digits = unmask(value).slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
}

/**
 * Converte data ISO (AAAA-MM-DD) para formato exibido (DD/MM/AAAA)
 */
export function isoToBrDate(isoDate: string = ""): string {
  if (!isoDate) return "";
  const [year, month, day] = isoDate.split("-");
  if (!year || !month || !day) return isoDate;
  return `${day}/${month}/${year}`;
}

/**
 * Converte formato exibido (DD/MM/AAAA) para formato ISO (AAAA-MM-DD)
 */
export function brDateToIso(brDate: string = ""): string {
  if (!brDate) return "";
  const parts = brDate.split("/");
  if (parts.length === 3) {
    const [day, month, year] = parts;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }
  return brDate;
}

/**
 * Máscara de Horário: HH:MM
 */
export function maskTime(value: string = ""): string {
  const digits = unmask(value).slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2, 4)}`;
}

/**
 * Sanitização e normalização de Email:
 * - Remove espaços no início, meio e fim
 * - Converte para minúsculas
 */
export function maskEmail(value: string = ""): string {
  return value.trim().toLowerCase().replace(/\s+/g, "");
}

/**
 * Máscara em tempo real de Moeda em Reais (R$ 0,00)
 * Aceita digitação contínua (ex: digitando 15000 vira R$ 150,00)
 */
export function maskCurrency(value: string | number = ""): string {
  const rawString = typeof value === "number" ? Math.round(value * 100).toString() : unmask(value);
  if (!rawString) return "R$ 0,00";
  const intValue = parseInt(rawString, 10);
  if (isNaN(intValue)) return "R$ 0,00";
  const floatValue = intValue / 100;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
  }).format(floatValue);
}

/**
 * Converte string mascarada de moeda "R$ 150,00" para número decimal 150.00
 */
export function unmaskCurrency(maskedValue: string = ""): number {
  const digits = unmask(maskedValue);
  if (!digits) return 0;
  return parseFloat(digits) / 100;
}

/**
 * Máscara inteligente para Chave PIX com base no tipo
 */
export function maskPixKey(key: string = "", type: "cpf" | "cnpj" | "phone" | "email" | "random" | string): string {
  if (!key) return "";
  switch (type) {
    case "cpf":
      return maskCpf(key);
    case "cnpj":
      return maskCnpj(key);
    case "phone":
      return maskPhone(key);
    case "email":
      return maskEmail(key);
    default:
      return key.trim();
  }
}
