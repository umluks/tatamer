/**
 * ==============================================================================
 * TATAMER — SERVIÇO INTEGRADO OFICIAL DA CBJJ / IBJJF
 * ==============================================================================
 * Fontes Oficiais Integradas:
 * 1. Livro de Regras & Vídeos: https://cbjj.com.br/books-videos
 * 2. Regulamento de Uniformes: https://cbjj.com.br/uniform
 * 3. Sistema de Graduação:     https://cbjj.com.br/graduation-system
 */

import { RAGService } from "@/core/ai/ragService";
import { MultiLLMService } from "@/core/ai/llmProvider";
import { getFirstNameOrAlias, summarizeMedicalFlag } from "@/core/ai/piiSanitizer";

export interface CBJJValidationInput {
  birthDate: string; // YYYY-MM-DD
  currentBelt: string;
  currentStripes?: number;
  monthsInCurrentBelt?: number;
  targetBelt: string;
  targetStripes?: number;
  isWorldChampionAdult?: boolean;
}

export interface CBJJValidationOutput {
  eligible: boolean;
  athleteAge: number;
  minAgeRequired: number;
  minMonthsRequired: number;
  reasons: string[];
  warnings: string[];
  officialSource: string;
}

export interface CBJJUniformValidationInput {
  modality: "gi" | "nogi";
  jacketColor?: string; // Para Gi (Branco, Azul Royal, Preto)
  pantsColor?: string;  // Para Gi
  beltColor?: string;
  rashguardPrimaryColor?: string; // Para No-Gi
  shortsColor?: string;
  hasPocketsOrZippers?: boolean;
}

export interface CBJJUniformValidationOutput {
  compliant: boolean;
  issues: string[];
  recommendations: string[];
  officialSource: string;
}

export interface CBJJAgeCategory {
  age: number;
  divisionName: string;
  isKids: boolean;
  isMinor: boolean;
  allowedBelts: string[];
  beltRulesSummary: string;
  uniformGuidelines: {
    gi: string;
    noGi: string;
  };
}

export interface StudentRegistrationValidationInput {
  birthDate: string;
  fullName?: string;
  isMinor?: boolean;
  gender?: string;
  modalityName?: string;
  rankName?: string;
  stripes?: number;
}

export interface StudentRegistrationValidationOutput {
  valid: boolean;
  cbjjAge: number;
  division: string;
  isKids: boolean;
  isMinor: boolean;
  recommendedBelts: string[];
  errors: string[];
  warnings: string[];
  officialSource: string;
}

export class CBJJService {
  public static readonly OFFICIAL_GRADUATION = "https://cbjj.com.br/graduation-system";
  public static readonly OFFICIAL_UNIFORMS = "https://cbjj.com.br/uniform";
  public static readonly OFFICIAL_RULES_VIDEOS = "https://cbjj.com.br/books-videos";

  /**
   * Calcula a idade oficial CBJJ pelo ano civil (Ano Atual - Ano de Nascimento)
   * sem deslocamento de fuso horário UTC.
   */
  public static calculateCBJJAge(birthDateString: string): number {
    const currentYear = new Date().getFullYear();
    const yearPart = String(birthDateString || "").trim().split("T")[0].split("-")[0];
    const birthYear = Number(yearPart);
    if (!Number.isFinite(birthYear) || birthYear < 1900) {
      return 0;
    }
    return currentYear - birthYear;
  }

  /**
   * Obtém a divisão etária oficial CBJJ e as faixas elegíveis para a idade civil do atleta (Kids vs Adulto).
   */
  public static getCBJJAgeDivision(birthDateString: string): CBJJAgeCategory {
    const age = this.calculateCBJJAge(birthDateString);
    let divisionName = "Adulto";
    let isKids = false;
    const isMinor = age < 18;
    let allowedBelts: string[] = [];
    let beltRulesSummary = "";

    if (age < 4) {
      divisionName = "Baby / Pré-Escolar (Menos de 4 anos)";
      isKids = true;
      allowedBelts = ["Branca"];
      beltRulesSummary = "A CBJJ estabelece idade mínima de 4 anos no ano civil para ingresso no sistema de graduação infantil.";
    } else if (age >= 4 && age <= 6) {
      divisionName = "Pré-Mirim (4 a 6 anos)";
      isKids = true;
      allowedBelts = ["Branca", "Cinza e Branca", "Cinza", "Cinza e Preta"];
      beltRulesSummary = "Permitidas apenas Faixa Branca e Grupo Cinza (Cinza/Branca, Cinza, Cinza/Preta). Proibido faixas Amarela, Laranja, Verde e faixas adultas.";
    } else if (age >= 7 && age <= 9) {
      divisionName = "Mirim (7 a 9 anos)";
      isKids = true;
      allowedBelts = [
        "Branca",
        "Cinza e Branca", "Cinza", "Cinza e Preta",
        "Amarela e Branca", "Amarela", "Amarela e Preta"
      ];
      beltRulesSummary = "Permitidas Faixas Branca, Grupo Cinza e Grupo Amarelo. Idade mínima de 7 anos para o grupo amarelo.";
    } else if (age >= 10 && age <= 12) {
      divisionName = "Infantil (10 a 12 anos)";
      isKids = true;
      allowedBelts = [
        "Branca",
        "Cinza e Branca", "Cinza", "Cinza e Preta",
        "Amarela e Branca", "Amarela", "Amarela e Preta",
        "Laranja e Branca", "Laranja", "Laranja e Preta"
      ];
      beltRulesSummary = "Permitidas Faixas Branca, Grupos Cinza, Amarelo e Laranja. Idade mínima de 10 anos para o grupo laranja.";
    } else if (age >= 13 && age <= 15) {
      divisionName = "Infanto-Juvenil (13 a 15 anos)";
      isKids = true;
      allowedBelts = [
        "Branca",
        "Cinza e Branca", "Cinza", "Cinza e Preta",
        "Amarela e Branca", "Amarela", "Amarela e Preta",
        "Laranja e Branca", "Laranja", "Laranja e Preta",
        "Verde e Branca", "Verde", "Verde e Preta"
      ];
      beltRulesSummary = "Permitidas Faixas Branca, Grupos Cinza, Amarelo, Laranja e Verde. Faixas Azul e acima são expressamente proibidas para menores de 16 anos.";
    } else if (age >= 16 && age <= 17) {
      divisionName = "Juvenil (16 e 17 anos)";
      isKids = false;
      allowedBelts = ["Branca", "Azul", "Roxa"];
      beltRulesSummary = "Transição para o sistema adulto. Permitidas Faixas Branca, Azul e Roxa. Faixas Marrom e Preta são proibidas para menores de 18 anos.";
    } else if (age >= 18 && age <= 29) {
      divisionName = "Adulto (18 a 29 anos)";
      isKids = false;
      allowedBelts = ["Branca", "Azul", "Roxa", "Marrom", "Preta"];
      beltRulesSummary = "Sistema adulto completo. Idade mínima de 18 anos para Faixa Marrom e 19 anos para Faixa Preta (ou 18 anos para campeões mundiais adultos na marrom).";
    } else if (age >= 30 && age <= 35) {
      divisionName = "Master 1 (30 a 35 anos)";
      isKids = false;
      allowedBelts = ["Branca", "Azul", "Roxa", "Marrom", "Preta"];
      beltRulesSummary = "Categoria Master 1. Faixas Branca a Preta.";
    } else if (age >= 36 && age <= 40) {
      divisionName = "Master 2 (36 a 40 anos)";
      isKids = false;
      allowedBelts = ["Branca", "Azul", "Roxa", "Marrom", "Preta"];
      beltRulesSummary = "Categoria Master 2. Faixas Branca a Preta.";
    } else if (age >= 41 && age <= 45) {
      divisionName = "Master 3 (41 a 45 anos)";
      isKids = false;
      allowedBelts = ["Branca", "Azul", "Roxa", "Marrom", "Preta"];
      beltRulesSummary = "Categoria Master 3. Faixas Branca a Preta.";
    } else if (age >= 46 && age <= 50) {
      divisionName = "Master 4 (46 a 50 anos)";
      isKids = false;
      allowedBelts = ["Branca", "Azul", "Roxa", "Marrom", "Preta"];
      beltRulesSummary = "Categoria Master 4. Faixas Branca a Preta.";
    } else if (age >= 51 && age <= 55) {
      divisionName = "Master 5 (51 a 55 anos)";
      isKids = false;
      allowedBelts = ["Branca", "Azul", "Roxa", "Marrom", "Preta"];
      beltRulesSummary = "Categoria Master 5. Faixas Branca a Preta.";
    } else if (age >= 56 && age <= 60) {
      divisionName = "Master 6 (56 a 60 anos)";
      isKids = false;
      allowedBelts = ["Branca", "Azul", "Roxa", "Marrom", "Preta"];
      beltRulesSummary = "Categoria Master 6. Faixas Branca a Preta.";
    } else {
      divisionName = `Master 7 (${age} anos)`;
      isKids = false;
      allowedBelts = ["Branca", "Azul", "Roxa", "Marrom", "Preta", "Coral (Vermelha e Preta)", "Vermelha e Branca", "Vermelha"];
      beltRulesSummary = `Categoria Master 7 (${age} anos). Elegível para altas graduações de mestre e grão-mestre conforme carência acumulada.`;
    }

    return {
      age,
      divisionName,
      isKids,
      isMinor,
      allowedBelts,
      beltRulesSummary,
      uniformGuidelines: {
        gi: isKids
          ? "Kimono trançado ou leve nas cores Branco, Azul Royal ou Preto. Gola e calça da mesma cor. Manga até 2cm do punho e calça até 2cm do maléolo."
          : "Kimono padrão oficial CBJJ em tecido trançado 100% algodão ou similar, cores Branco, Azul Royal ou Preto monocromático.",
        noGi: isKids
          ? "Bermuda de elástico sem zíperes, bolsos ou fechos metálicos para evitar lesões nos dedos. Camiseta dry-fit ou rashguard."
          : "Rashguard com no mínimo 10% da cor da faixa do atleta. Bermuda sem bolsos, fechos ou zíperes, comprimento acima do joelho.",
      },
    };
  }

  /**
   * Valida o cadastro de um atleta (Kids ou Adulto) em conformidade com as normas CBJJ.
   */
  public static validateStudentRegistration(
    input: StudentRegistrationValidationInput
  ): StudentRegistrationValidationOutput {
    const category = this.getCBJJAgeDivision(input.birthDate);
    const errors: string[] = [];
    const warnings: string[] = [];
    let valid = true;

    const isBJJ = Boolean(
      input.modalityName &&
      (input.modalityName.toLowerCase().includes("jiu") ||
       input.modalityName.toLowerCase().includes("bjj") ||
       input.modalityName.toLowerCase().includes("arte suave"))
    );

    if (!isBJJ) {
      return {
        valid: true,
        cbjjAge: category.age,
        division: category.divisionName,
        isKids: category.isKids,
        isMinor: category.isMinor,
        recommendedBelts: [],
        errors: [],
        warnings: [],
        officialSource: "Regulamento Próprio da Modalidade",
      };
    }

    if (isBJJ && input.rankName) {
      const rank = input.rankName.toLowerCase();

      // Menor de 16 anos tentando usar faixa adulta
      if (category.age < 16) {
        if (rank.includes("azul") || rank.includes("roxa") || rank.includes("marrom") || rank.includes("preta")) {
          valid = false;
          errors.push(
            `Violação do Sistema Geral de Graduação CBJJ: Atletas menores de 16 anos (${category.age} anos no ano civil) não podem receber faixas adultas (${input.rankName}). O atleta deve ser cadastrado nas faixas infantis (Branca, Cinza, Amarela, Laranja ou Verde).`
          );
        }

        // Crianças menores de 7 anos tentando Amarela
        if (category.age < 7 && rank.includes("amarel")) {
          valid = false;
          errors.push(
            `Idade mínima para Faixa Amarela na CBJJ é de 7 anos. O atleta possui ${category.age} anos.`
          );
        }

        // Menores de 10 anos tentando Laranja
        if (category.age < 10 && rank.includes("laranja")) {
          valid = false;
          errors.push(
            `Idade mínima para Faixa Laranja na CBJJ é de 10 anos. O atleta possui ${category.age} anos.`
          );
        }

        // Menores de 13 anos tentando Verde
        if (category.age < 13 && rank.includes("verde")) {
          valid = false;
          errors.push(
            `Idade mínima para Faixa Verde na CBJJ é de 13 anos. O atleta possui ${category.age} anos.`
          );
        }
      }

      // Juvenil (16-17) tentando Marrom ou Preta
      if (category.age >= 16 && category.age <= 17) {
        if (rank.includes("marrom") || rank.includes("preta")) {
          valid = false;
          errors.push(
            `Violação CBJJ: Idade mínima para Faixa Marrom é de 18 anos e para Faixa Preta é de 19 anos. Atleta juvenil (${category.age} anos) só pode graduar até Faixa Roxa.`
          );
        }
      }

      // Adulto (18+) tentando faixa infantil
      if (category.age >= 18) {
        if (rank.includes("cinza") || rank.includes("amarel") || rank.includes("laranja") || rank.includes("verde")) {
          valid = false;
          errors.push(
            `Atletas com 18 anos ou mais no ano civil não utilizam faixas infantis (${input.rankName}). Devem ingressar na Faixa Branca ou graduação adulta correspondente.`
          );
        }
      }
    }

    if (category.isMinor && input.isMinor === false) {
      warnings.push(
        `O atleta possui ${category.age} anos no ano civil (menor de 18 anos). É mandatório o cadastro do Responsável Legal para fins jurídicos e segurança no tatame.`
      );
    }

    return {
      valid,
      cbjjAge: category.age,
      division: category.divisionName,
      isKids: category.isKids,
      isMinor: category.isMinor,
      recommendedBelts: category.allowedBelts,
      errors,
      warnings,
      officialSource: this.OFFICIAL_GRADUATION,
    };
  }

  /**
   * 1. Validação de Graduação (https://cbjj.com.br/graduation-system)
   */
  public static validateGraduation(input: CBJJValidationInput): CBJJValidationOutput {
    const age = this.calculateCBJJAge(input.birthDate);
    const target = input.targetBelt.toLowerCase();
    const current = input.currentBelt.toLowerCase();
    const months = input.monthsInCurrentBelt || 0;
    const isChamp = !!input.isWorldChampionAdult;

    const reasons: string[] = [];
    const warnings: string[] = [];
    let eligible = true;
    let minAgeRequired = 0;
    let minMonthsRequired = 0;

    // Regras de Idade Mínima & Carência
    if (target.includes("azul")) {
      minAgeRequired = 16;
      minMonthsRequired = 0;
      if (age < 16) {
        eligible = false;
        reasons.push(`A idade mínima oficial para a Faixa Azul é de 16 anos completos no ano civil. O atleta possui ${age} anos.`);
      }
    } else if (target.includes("roxa")) {
      minAgeRequired = 16;
      minMonthsRequired = isChamp ? 0 : 24;
      if (age < 16) {
        eligible = false;
        reasons.push(`A idade mínima oficial para a Faixa Roxa é de 16 anos. O atleta possui ${age} anos.`);
      }
      if (current.includes("azul") && months < 24 && !isChamp) {
        eligible = false;
        reasons.push(`A carência mínima na Faixa Azul para promoção à Roxa é de 2 anos (24 meses). Tempo decorrido: ${months} meses.`);
      }
    } else if (target.includes("marrom")) {
      minAgeRequired = 18;
      minMonthsRequired = isChamp ? 0 : 18;
      if (age < 18) {
        eligible = false;
        reasons.push(`A idade mínima oficial para a Faixa Marrom é de 18 anos. O atleta possui ${age} anos.`);
      }
      if (current.includes("roxa") && months < 18 && !isChamp) {
        eligible = false;
        reasons.push(`A carência mínima na Faixa Roxa para promoção à Marrom é de 1 ano e meio (18 meses). Tempo decorrido: ${months} meses.`);
      }
    } else if (target.includes("preta")) {
      minAgeRequired = isChamp ? 18 : 19;
      minMonthsRequired = isChamp ? 0 : 12;
      if (age < minAgeRequired) {
        eligible = false;
        reasons.push(`A idade mínima oficial para a Faixa Preta é de 19 anos (18 anos para campeões mundiais adultos na marrom). O atleta possui ${age} anos.`);
      }
      if (current.includes("marrom") && months < 12 && !isChamp) {
        eligible = false;
        reasons.push(`A carência mínima na Faixa Marrom para promoção à Preta é de 1 ano (12 meses). Tempo decorrido: ${months} meses.`);
      }
      warnings.push("A homologação de Faixa Preta na CBJJ requer ainda: Curso de Regras de Arbitragem nos últimos 12 meses, Curso de Primeiros Socorros e assinatura de um Faixa Preta diplomado com no mínimo 2º grau.");
    }

    if (eligible && reasons.length === 0) {
      reasons.push("O atleta atende aos requisitos oficiais de idade civil e carência temporal da CBJJ/IBJJF para esta promoção.");
    }

    return {
      eligible,
      athleteAge: age,
      minAgeRequired,
      minMonthsRequired,
      reasons,
      warnings,
      officialSource: this.OFFICIAL_GRADUATION,
    };
  }

  /**
   * 2. Validação de Uniforme (https://cbjj.com.br/uniform)
   */
  public static validateUniform(input: CBJJUniformValidationInput): CBJJUniformValidationOutput {
    const issues: string[] = [];
    const recommendations: string[] = [];
    let compliant = true;

    if (input.modality === "gi") {
      const allowedGiColors = ["branco", "azul", "preto", "white", "blue", "black"];
      const jColor = (input.jacketColor || "").toLowerCase().trim();
      const pColor = (input.pantsColor || "").toLowerCase().trim();

      if (!allowedGiColors.some((c) => jColor.includes(c))) {
        compliant = false;
        issues.push(`A cor do paletó (${input.jacketColor}) é irregular. Cores permitidas: Branco, Azul Royal ou Preto.`);
      }

      if (!allowedGiColors.some((c) => pColor.includes(c))) {
        compliant = false;
        issues.push(`A cor da calça (${input.pantsColor}) é irregular. Cores permitidas: Branco, Azul Royal ou Preto.`);
      }

      if (jColor !== pColor && jColor && pColor) {
        compliant = false;
        issues.push("O paletó e a calça devem ser estritamente da mesma cor (é proibido o uso de kimono bicolor ou gola de cor diferente).");
      }

      recommendations.push("As mangas devem alcançar até no máximo 2 cm da articulação do punho e a calça até 2 cm do osso do tornozelo.");
      recommendations.push("A faixa deve ter entre 4 e 5 cm de largura, com ponteira preta e 20 a 30 cm de pontas após o nó duplo.");
    } else {
      // No-Gi
      if (input.hasPocketsOrZippers) {
        compliant = false;
        issues.push("Bermudas e shorts com bolsos, botões, zíperes ou partes metálicas/plásticas são expressamente proibidos em competições No-Gi.");
      }

      recommendations.push("A camisa rashguard elástica deve conter no mínimo 10% da cor correspondente à faixa do atleta ou ser predominantemente na cor da graduação.");
      recommendations.push("A bermuda deve ser de cor preta, branca ou na cor da faixa, sem bolsos e com comprimento acima do joelho.");
      recommendations.push("Unhas dos pés e mãos devem estar aparadas curtas e cabelos longos presos.");
    }

    return {
      compliant,
      issues,
      recommendations,
      officialSource: this.OFFICIAL_UNIFORMS,
    };
  }

  /**
   * 3. Consulta Unificada ao Ecossistema Oficial CBJJ / IBJJF (LLM + RAG)
   */
  public static async queryCBJJSystem(
    userQuery: string,
    _topicCategory?: "graduation" | "uniform" | "rules" | "all",
    tenantId?: string
  ): Promise<{
    answer: string;
    sources: string[];
    model: string;
    provider: string;
    latencyMs?: number;
  }> {
    // Busca contexto enriquecido no RAG (híbrido multi-tenant + global)
    const chunks = await RAGService.queryKnowledge(userQuery, {
      category: "martial_arts_rules",
      tenantId,
      limit: 5,
    });
    const ragContext = RAGService.formatContextForPrompt(chunks);
    const retrievalMode = chunks[0]?.retrievalMode || "none";

    const systemPrompt = `Você é o Consultor Técnico e Normativo Oficial da CBJJ / IBJJF integrado à plataforma TATAMER.
Sua base de conhecimento unifica os três pilares oficiais da entidade:
1. Livro Oficial de Regras, Pontuação & Faltas: ${this.OFFICIAL_RULES_VIDEOS}
2. Regulamento Oficial de Uniformes (Gi & No-Gi): ${this.OFFICIAL_UNIFORMS}
3. Sistema Geral de Graduação e Carências: ${this.OFFICIAL_GRADUATION}

Diretrizes obrigatórias:
1. Responda em português do Brasil com rigor técnico, didática esportiva e fundamentação normativa.
2. Pontuação Oficial: Estabilização de 3 segundos obrigatória (Montada 4pts, Costas 4pts, Passagem 3pts, Queda 2pts, Raspagem 2pts, Joelho na barriga 2pts).
3. Golpes Ilegais: Bate-estaca (slam) é falta gravíssima (DQ) em todas as categorias; Chave de calcanhar (heel hook) é proibida no Gi em todas as faixas; Mão de vaca proibida para branca e Kids; Chave de bíceps e panturrilha apenas Marrom e Preta adulto.
4. Uniforme: Gi apenas Branco, Azul Royal ou Preto (monocromático). No-Gi exige rashguard com pelo menos 10% da cor da faixa e bermuda sem bolsos/zíperes.
5. Graduação: Idade calculada pelo ano civil (Ano Atual - Ano Nascimento). Azul 2 anos, Roxa 1,5 anos, Marrom 1 ano, Preta 19 anos.
6. Ao final da resposta, cite os links oficiais pertinentes.

${ragContext}`;

    const response = await MultiLLMService.complete({
      systemPrompt,
      prompt: userQuery,
      tier: _topicCategory === "all" ? "balanced" : "fast",
      temperature: 0.2,
      tenantId,
      feature: "cbjj_consultant",
      ragChunksCount: chunks.length,
      retrievalMode,
    });

    const sources = [this.OFFICIAL_GRADUATION, this.OFFICIAL_UNIFORMS, this.OFFICIAL_RULES_VIDEOS];

    return {
      answer: response.text,
      sources,
      model: response.model,
      provider: response.provider,
      latencyMs: response.latencyMs,
    };
  }

  /**
   * 4. Gera parecer pedagógico e boas-vindas do tatame assistido por IA (LLM + RAG)
   */
  public static async generateStudentLLMOnboarding(input: {
    fullName: string;
    birthDate: string;
    gender?: string;
    isMinor?: boolean;
    modalityName?: string;
    rankName?: string;
    stripes?: number;
    medicalNotes?: string;
    tenantId?: string;
  }): Promise<{
    advice: string;
    division: string;
    cbjjAge: number;
    officialLinks: string[];
    model: string;
  }> {
    const category = this.getCBJJAgeDivision(input.birthDate);
    const firstName = getFirstNameOrAlias(input.fullName);
    const safeMedicalFlag = summarizeMedicalFlag(input.medicalNotes);
    const userPrompt = `O atleta "${firstName}" (${input.gender || "Não informado"}, idade civil CBJJ: ${category.age} anos, divisão: ${category.divisionName}, ${category.isKids ? "KIDS" : "ADULTO"}) está sendo matriculado na modalidade "${input.modalityName || "Jiu-Jitsu"}" com a faixa "${input.rankName || "Branca"}" e ${input.stripes || 0} grau(s).
${safeMedicalFlag ? `Sinalização médica (LGPD): "${safeMedicalFlag}".` : ""}

Com base nos 3 pilares oficiais da CBJJ/IBJJF (Graduação, Uniformes e Livro de Regras):
1. Confirme a adequação da faixa e idade para esta categoria segundo as tabelas oficiais da CBJJ.
2. Forneça 3 diretrizes essenciais de uniforme oficial (Gi e No-Gi) para este atleta e orientações para o atleta ou seus responsáveis legais.
3. Se for Kids, forneça recomendações pedagógicas de desenvolvimento motor, disciplina e segurança infantil no tatame. Se for Adulto, ressalte o respeito mútuo, tempos de luta e carência para as próximas graduações.
4. Conclua com boas-vindas oficiais do tatame TATAMER.`;

    const result = await this.queryCBJJSystem(userPrompt, "all", input.tenantId);

    return {
      advice: result.answer,
      division: category.divisionName,
      cbjjAge: category.age,
      officialLinks: result.sources,
      model: result.model,
    };
  }

  /**
   * 5. Calcula a categoria de peso e idade oficial CBJJ / IBJJF (com Kimono / Gi)
   */
  public static getCBJJWeightCategory(params: {
    weightKg: number;
    birthDate: string;
    gender?: string;
  }): {
    division: string;
    weightCategory: string;
    maxWeightLimit: number | null;
    limitDescription: string;
    athleteWeight: number;
    differenceToLimit: number | null;
    officialSource: string;
  } {
    const age = this.calculateCBJJAge(params.birthDate);
    const ageCategory = this.getCBJJAgeDivision(params.birthDate);
    const isFemale = (params.gender || "").toLowerCase().startsWith("f");
    const weight = params.weightKg;

    let categoryName = "Médio";
    let maxLimit: number | null = 82.3;

    if (age >= 18) {
      // Adulto e Master
      if (isFemale) {
        if (weight <= 48.5) {
          categoryName = "Galo (Rooster)";
          maxLimit = 48.5;
        } else if (weight <= 53.5) {
          categoryName = "Pluma (Light Feather)";
          maxLimit = 53.5;
        } else if (weight <= 58.5) {
          categoryName = "Pena (Feather)";
          maxLimit = 58.5;
        } else if (weight <= 64.0) {
          categoryName = "Leve (Light)";
          maxLimit = 64.0;
        } else if (weight <= 69.0) {
          categoryName = "Médio (Middle)";
          maxLimit = 69.0;
        } else if (weight <= 74.0) {
          categoryName = "Meio-Pesado (Medium Heavy)";
          maxLimit = 74.0;
        } else if (weight <= 79.3) {
          categoryName = "Pesado (Heavy)";
          maxLimit = 79.3;
        } else {
          categoryName = "Super-Pesado (Super Heavy)";
          maxLimit = null;
        }
      } else {
        // Masculino Adulto / Master
        if (weight <= 57.5) {
          categoryName = "Galo (Rooster)";
          maxLimit = 57.5;
        } else if (weight <= 64.0) {
          categoryName = "Pluma (Light Feather)";
          maxLimit = 64.0;
        } else if (weight <= 70.0) {
          categoryName = "Pena (Feather)";
          maxLimit = 70.0;
        } else if (weight <= 76.0) {
          categoryName = "Leve (Light)";
          maxLimit = 76.0;
        } else if (weight <= 82.3) {
          categoryName = "Médio (Middle)";
          maxLimit = 82.3;
        } else if (weight <= 88.3) {
          categoryName = "Meio-Pesado (Medium Heavy)";
          maxLimit = 88.3;
        } else if (weight <= 94.3) {
          categoryName = "Pesado (Heavy)";
          maxLimit = 94.3;
        } else if (weight <= 100.5) {
          categoryName = "Super-Pesado (Super Heavy)";
          maxLimit = 100.5;
        } else {
          categoryName = "Pesadíssimo (Ultra Heavy)";
          maxLimit = null;
        }
      }
    } else if (age >= 16) {
      // Juvenil (16 e 17 anos)
      if (isFemale) {
        if (weight <= 44.3) { categoryName = "Galo"; maxLimit = 44.3; }
        else if (weight <= 48.5) { categoryName = "Pluma"; maxLimit = 48.5; }
        else if (weight <= 52.5) { categoryName = "Pena"; maxLimit = 52.5; }
        else if (weight <= 56.5) { categoryName = "Leve"; maxLimit = 56.5; }
        else if (weight <= 60.5) { categoryName = "Médio"; maxLimit = 60.5; }
        else if (weight <= 65.0) { categoryName = "Meio-Pesado"; maxLimit = 65.0; }
        else if (weight <= 69.0) { categoryName = "Pesado"; maxLimit = 69.0; }
        else { categoryName = "Super-Pesado"; maxLimit = null; }
      } else {
        if (weight <= 53.5) { categoryName = "Galo"; maxLimit = 53.5; }
        else if (weight <= 58.5) { categoryName = "Pluma"; maxLimit = 58.5; }
        else if (weight <= 64.0) { categoryName = "Pena"; maxLimit = 64.0; }
        else if (weight <= 69.0) { categoryName = "Leve"; maxLimit = 69.0; }
        else if (weight <= 74.0) { categoryName = "Médio"; maxLimit = 74.0; }
        else if (weight <= 79.3) { categoryName = "Meio-Pesado"; maxLimit = 79.3; }
        else if (weight <= 84.3) { categoryName = "Pesado"; maxLimit = 84.3; }
        else if (weight <= 89.3) { categoryName = "Super-Pesado"; maxLimit = 89.3; }
        else { categoryName = "Pesadíssimo"; maxLimit = null; }
      }
    } else {
      // Divisões Kids (Infanto-Juvenil, Infantil, Mirim, Pré-Mirim)
      if (weight <= 28.0) {
        categoryName = "Pena Kids";
        maxLimit = 28.0;
      } else if (weight <= 36.0) {
        categoryName = "Leve Kids";
        maxLimit = 36.0;
      } else if (weight <= 45.0) {
        categoryName = "Médio Kids";
        maxLimit = 45.0;
      } else if (weight <= 55.0) {
        categoryName = "Meio-Pesado Kids";
        maxLimit = 55.0;
      } else if (weight <= 65.0) {
        categoryName = "Pesado Kids";
        maxLimit = 65.0;
      } else {
        categoryName = "Pesadíssimo Kids";
        maxLimit = null;
      }
    }

    const differenceToLimit = maxLimit ? parseFloat((maxLimit - weight).toFixed(1)) : null;
    const limitDescription = maxLimit ? `Até ${maxLimit} kg (com kimono)` : "Acima de 100,5 kg (sem limite de peso)";

    return {
      division: ageCategory.divisionName,
      weightCategory: categoryName,
      maxWeightLimit: maxLimit,
      limitDescription,
      athleteWeight: weight,
      differenceToLimit,
      officialSource: "https://cbjj.com.br/books-videos (Tabela Oficial de Peso com Kimono)",
    };
  }
}
