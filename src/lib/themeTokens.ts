/**
 * FightCore Design System Tokens & White-Label Theme Engine
 * 
 * Padrão Institucional FightCore:
 * - Fundo principal: Preto grafite (#1C1C1C)
 * - Menu lateral: Preto profundo (#191919)
 * - Cards: Grafite (#292929)
 * - Elementos secundários: Cinza escuro (#333333)
 * - Bordas: Cinza (#414141)
 * - Destaque primário: Amarelo (#FFC107)
 * - Destaque secundário: Amarelo escuro (#E5A900)
 * - Texto principal: Branco (#F5F5F5)
 * - Texto secundário: Cinza claro (#A5A5A5)
 * - Sucesso: Verde (#22C55E)
 * - Erro e alertas: Vermelho (#EF4444)
 */

export interface ThemeTokens {
  // Cores de Superfície e Fundo
  colorBackground: string;          // Preto grafite (#1C1C1C)
  colorBackgroundSecondary: string;// Preto profundo / Sidebar (#191919)
  colorSurface: string;             // Cards grafite (#292929)
  colorSurfaceElevated: string;     // Elementos secundários / Cinza escuro (#333333)
  colorBorder: string;              // Bordas cinza (#414141)
  colorBorderHover: string;         // Hover de bordas (#555555)

  // Cores de Identidade FightCore
  colorPrimary: string;             // Amarelo (#FFC107)
  colorPrimaryHover: string;        // Amarelo escuro (#E5A900)
  colorSecondary: string;           // Cinza escuro (#333333)
  colorTextOnPrimary: string;       // Escuro sobre amarelo (#191919)
  colorTextOnSecondary: string;     // Branco sobre cinza (#F5F5F5)

  // Tipografia e Conteúdo
  colorTextPrimary: string;         // Branco (#F5F5F5)
  colorTextSecondary: string;       // Cinza claro (#A5A5A5)
  colorTextMuted: string;           // Cinza escuro / Muted (#777777)

  // Cores Semânticas Funcionais
  colorSuccess: string;             // Verde (#22C55E)
  colorWarning: string;             // Amarelo (#FFC107)
  colorDanger: string;              // Vermelho (#EF4444)
  colorInfo: string;                // Azul (#3B82F6)
}

/**
 * Paleta Institucional Padrão do FightCore
 */
export const DEFAULT_THEME_TOKENS: ThemeTokens = {
  colorBackground: "#1C1C1C",
  colorBackgroundSecondary: "#191919",
  colorSurface: "#292929",
  colorSurfaceElevated: "#333333",
  colorBorder: "#414141",
  colorBorderHover: "#555555",

  colorPrimary: "#FFC107",
  colorPrimaryHover: "#E5A900",
  colorSecondary: "#333333",
  colorTextOnPrimary: "#191919",
  colorTextOnSecondary: "#F5F5F5",

  colorTextPrimary: "#F5F5F5",
  colorTextSecondary: "#A5A5A5",
  colorTextMuted: "#777777",

  colorSuccess: "#22C55E",
  colorWarning: "#FFC107",
  colorDanger: "#EF4444",
  colorInfo: "#3B82F6",
};

/**
 * Normaliza e valida um código hexadecimal
 */
export function sanitizeHex(hex?: string, fallback: string = "#FFC107"): string {
  if (!hex || typeof hex !== "string") return fallback;
  let clean = hex.trim();
  if (!clean.startsWith("#")) clean = `#${clean}`;
  if (/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(clean)) {
    if (clean.length === 4) {
      return `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`.toUpperCase();
    }
    return clean.toUpperCase();
  }
  return fallback;
}

/**
 * Calcula o contraste W3C (YIQ) retornando a cor de texto ideal (#191919 ou #F5F5F5)
 */
export function getAccessibleTextColor(hexColor?: string): string {
  const hex = sanitizeHex(hexColor, "#FFC107").replace("#", "");
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 150 ? "#191919" : "#F5F5F5";
}

/**
 * Gera um tom levemente mais claro ou vibrante para o estado Hover
 */
export function generateHoverColor(hexColor: string, percent: number = 15): string {
  const hex = sanitizeHex(hexColor, "#FFC107").replace("#", "");
  let r = parseInt(hex.substring(0, 2), 16);
  let g = parseInt(hex.substring(2, 4), 16);
  let b = parseInt(hex.substring(4, 6), 16);

  // Aumenta a luminosidade
  r = Math.min(255, Math.floor(r + (255 - r) * (percent / 100)));
  g = Math.min(255, Math.floor(g + (255 - g) * (percent / 100)));
  b = Math.min(255, Math.floor(b + (255 - b) * (percent / 100)));

  const rr = r.toString(16).padStart(2, "0");
  const gg = g.toString(16).padStart(2, "0");
  const bb = b.toString(16).padStart(2, "0");

  return `#${rr}${gg}${bb}`.toUpperCase();
}

/**
 * Constrói o conjunto completo de tokens a partir da identidade visual da academia
 */
export function buildTenantThemeTokens(visualIdentity?: {
  primaryColor?: string;
  secondaryColor?: string;
  customPalette?: Partial<ThemeTokens>;
}): ThemeTokens {
  if (!visualIdentity) {
    return DEFAULT_THEME_TOKENS;
  }

  const primary = sanitizeHex(visualIdentity.primaryColor, DEFAULT_THEME_TOKENS.colorPrimary);
  const secondary = sanitizeHex(visualIdentity.secondaryColor, DEFAULT_THEME_TOKENS.colorBackgroundSecondary);
  const primaryHover = generateHoverColor(primary, 14);

  return {
    ...DEFAULT_THEME_TOKENS,
    colorPrimary: primary,
    colorPrimaryHover: primaryHover,
    colorSecondary: secondary,
    colorTextOnPrimary: getAccessibleTextColor(primary),
    colorTextOnSecondary: getAccessibleTextColor(secondary),
    ...(visualIdentity.customPalette || {}),
  };
}

/**
 * Gera as variáveis CSS em string para injeção via style ou <style> tag
 */
export function generateCssVariablesString(tokens: ThemeTokens): string {
  return `
    --color-background: ${tokens.colorBackground};
    --color-background-secondary: ${tokens.colorBackgroundSecondary};
    --color-surface: ${tokens.colorSurface};
    --color-surface-elevated: ${tokens.colorSurfaceElevated};
    --color-border: ${tokens.colorBorder};
    --color-border-hover: ${tokens.colorBorderHover};
    --color-primary: ${tokens.colorPrimary};
    --color-primary-hover: ${tokens.colorPrimaryHover};
    --color-secondary: ${tokens.colorSecondary};
    --color-text-on-primary: ${tokens.colorTextOnPrimary};
    --color-text-on-secondary: ${tokens.colorTextOnSecondary};
    --color-text-primary: ${tokens.colorTextPrimary};
    --color-text-secondary: ${tokens.colorTextSecondary};
    --color-text-muted: ${tokens.colorTextMuted};
    --color-success: ${tokens.colorSuccess};
    --color-warning: ${tokens.colorWarning};
    --color-danger: ${tokens.colorDanger};
    --color-info: ${tokens.colorInfo};
  `.trim();
}

/**
 * Retorna o objeto CSSProperties para ser aplicado inline no container root do Tenant
 */
export function getTenantStyleObject(tokens: ThemeTokens): React.CSSProperties {
  return {
    "--color-background": tokens.colorBackground,
    "--color-background-secondary": tokens.colorBackgroundSecondary,
    "--color-surface": tokens.colorSurface,
    "--color-surface-elevated": tokens.colorSurfaceElevated,
    "--color-border": tokens.colorBorder,
    "--color-border-hover": tokens.colorBorderHover,
    "--color-primary": tokens.colorPrimary,
    "--color-primary-hover": tokens.colorPrimaryHover,
    "--color-secondary": tokens.colorSecondary,
    "--color-text-on-primary": tokens.colorTextOnPrimary,
    "--color-text-on-secondary": tokens.colorTextOnSecondary,
    "--color-text-primary": tokens.colorTextPrimary,
    "--color-text-secondary": tokens.colorTextSecondary,
    "--color-text-muted": tokens.colorTextMuted,
    "--color-success": tokens.colorSuccess,
    "--color-warning": tokens.colorWarning,
    "--color-danger": tokens.colorDanger,
    "--color-info": tokens.colorInfo,
  } as React.CSSProperties;
}
