/**
 * ==============================================================================
 * FIGHTCORE — BASE DE REGRAS, NORMAS E CALCULADORAS OFICIAIS POR MODALIDADE
 * ==============================================================================
 * Mapeamento oficial de Federações Internacionais:
 * - Jiu-Jitsu (BJJ): CBJJ / IBJJF
 * - Judô: CBJ / IJF
 * - Boxe: CBBoxe / IBA
 * - Muay Thai: CBKB / WMC
 * - Karatê: CBK / WKF
 * - MMA: CABMMA / Unified Rules
 * - Taekwondo: CBTKD / World Taekwondo
 * - Wrestling: CBW / UWW
 * - No-Gi: ADCC / IBJJF No-Gi
 */

export interface WeightCategoryItem {
  name: string;
  limit: string;
  desc: string;
  maxKg: number | null;
}

export interface MartialRankItem {
  rankName: string;
  beltColor: string;
  orderIndex: number;
  minClassesRequired: number;
  minMonthsRequired: number;
  maxStripes?: number;
  description?: string;
}

export interface ScoringRuleItem {
  points: string;
  action: string;
  desc: string;
  iconName?: string;
}

export interface FoulItem {
  title: string;
  severity: "leve" | "grave" | "desclassificacao";
  desc: string;
}

export interface ModalityRuleProfile {
  id: string;
  name: string;
  badge: string;
  governingBody: string;
  officialLinks: Array<{ label: string; url: string }>;
  headerDescription: string;
  combateTimeDescription: string;
  weights: {
    masculino: WeightCategoryItem[];
    feminino: WeightCategoryItem[];
  };
  ranks: MartialRankItem[];
  scoring: ScoringRuleItem[];
  uniform: {
    title: string;
    guidelines: string[];
    allowedColors: string;
    forbidden: string[];
  };
  fouls: FoulItem[];
  calculateCategory: (params: {
    weightKg: number;
    birthDate: string;
    gender: "Masculino" | "Feminino";
  }) => {
    division: string;
    weightCategory: string;
    maxWeightLimit: number | null;
    limitDescription: string;
    differenceToLimit: number | null;
    matchTime: string;
    notes: string;
  };
}

export const MARTIAL_ARTS_RULES_PROFILES: Record<string, ModalityRuleProfile> = {
  "jiu-jitsu": {
    id: "jiu-jitsu",
    name: "Jiu-Jitsu Brasileiro (BJJ)",
    badge: "Padrão Oficial CBJJ / IBJJF",
    governingBody: "CBJJ & IBJJF",
    officialLinks: [
      { label: "Sistema de Graduação", url: "https://cbjj.com.br/graduation-system" },
      { label: "Livro de Regras & Vídeos", url: "https://cbjj.com.br/books-videos" },
      { label: "Regulamento de Uniformes", url: "https://cbjj.com.br/uniform" },
    ],
    headerDescription:
      "A pedagogia marcial, os critérios de graduação, as tabelas de pontuação e os uniformes seguem integralmente o sistema oficial da Confederação Brasileira e Federação Internacional de Jiu-Jitsu.",
    combateTimeDescription: "Duração dos combates varia de 5 a 10 minutos conforme a faixa e idade (Adulto Preta: 10 min, Marrom: 8 min, Roxa: 7 min, Azul: 6 min, Branca: 5 min).",
    weights: {
      masculino: [
        { name: "Galo (Rooster)", limit: "Até 57,50 kg", desc: "Com kimono completo", maxKg: 57.5 },
        { name: "Pluma (Light Feather)", limit: "Até 64,00 kg", desc: "Com kimono completo", maxKg: 64.0 },
        { name: "Pena (Feather)", limit: "Até 70,00 kg", desc: "Com kimono completo", maxKg: 70.0 },
        { name: "Leve (Light)", limit: "Até 76,00 kg", desc: "Com kimono completo", maxKg: 76.0 },
        { name: "Médio (Middle)", limit: "Até 82,30 kg", desc: "Com kimono completo", maxKg: 82.3 },
        { name: "Meio-Pesado (Medium Heavy)", limit: "Até 88,30 kg", desc: "Com kimono completo", maxKg: 88.3 },
        { name: "Pesado (Heavy)", limit: "Até 94,30 kg", desc: "Com kimono completo", maxKg: 94.3 },
        { name: "Super-Pesado (Super Heavy)", limit: "Até 100,50 kg", desc: "Com kimono completo", maxKg: 100.5 },
        { name: "Pesadíssimo (Ultra Heavy)", limit: "Sem limite (> 100,50 kg)", desc: "Com kimono completo", maxKg: null },
      ],
      feminino: [
        { name: "Galo (Rooster)", limit: "Até 48,50 kg", desc: "Com kimono completo", maxKg: 48.5 },
        { name: "Pluma (Light Feather)", limit: "Até 53,50 kg", desc: "Com kimono completo", maxKg: 53.5 },
        { name: "Pena (Feather)", limit: "Até 58,50 kg", desc: "Com kimono completo", maxKg: 58.5 },
        { name: "Leve (Light)", limit: "Até 64,00 kg", desc: "Com kimono completo", maxKg: 64.0 },
        { name: "Médio (Middle)", limit: "Até 69,00 kg", desc: "Com kimono completo", maxKg: 69.0 },
        { name: "Meio-Pesado (Medium Heavy)", limit: "Até 74,00 kg", desc: "Com kimono completo", maxKg: 74.0 },
        { name: "Pesado (Heavy)", limit: "Até 79,30 kg", desc: "Com kimono completo", maxKg: 79.3 },
        { name: "Super-Pesado (Super Heavy)", limit: "Sem limite (> 79,30 kg)", desc: "Com kimono completo", maxKg: null },
      ],
    },
    ranks: [
      { rankName: "Faixa Branca", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 60, minMonthsRequired: 6, maxStripes: 4, description: "Fundamentos, alavancas, defesa pessoal e sobrevivência no tatame." },
      { rankName: "Faixa Azul", beltColor: "#0052FF", orderIndex: 2, minClassesRequired: 120, minMonthsRequired: 24, maxStripes: 4, description: "Carência mínima CBJJ de 2 anos. Domínio de guardas e transições." },
      { rankName: "Faixa Roxa", beltColor: "#8A2BE2", orderIndex: 3, minClassesRequired: 150, minMonthsRequired: 18, maxStripes: 4, description: "Carência mínima CBJJ de 18 meses. Refinamento de fluxo e antecipação." },
      { rankName: "Faixa Marrom", beltColor: "#8B4513", orderIndex: 4, minClassesRequired: 150, minMonthsRequired: 12, maxStripes: 4, description: "Carência mínima CBJJ de 1 ano. Polimento técnico e maturidade." },
      { rankName: "Faixa Preta", beltColor: "#000000", orderIndex: 5, minClassesRequired: 300, minMonthsRequired: 36, maxStripes: 6, description: "Idade mínima de 19 anos. Maestria pedagógica e legado esportivo." },
    ],
    scoring: [
      { points: "4 Pontos", action: "Montada e Pegada pelas Costas", desc: "Exige estabilização de 3 segundos com controle e ganchos encaixados." },
      { points: "3 Pontos", action: "Passagem de Guarda", desc: "Superar a linha das pernas do oponente e manter controle lateral (100kg) por 3s." },
      { points: "2 Pontos", action: "Quedas, Raspagens e Joelho na Barriga", desc: "Levar o adversário ao solo ou inverter da guarda estabilizando por 3 segundos." },
      { points: "Vantagens", action: "Tentativas Quase Completas", desc: "Ataques de finalização que exigem defesa emergencial ou quase-passagens." },
    ],
    uniform: {
      title: "Regulamento Oficial de Quimono (Gi)",
      guidelines: [
        "Tecido trançado 100% algodão ou similar de alta resistência.",
        "Monocromático: paletó e calça estritamente da mesma cor.",
        "Mangas até no máximo 2 cm do punho e calça até 2 cm do tornozelo.",
        "Faixa com 4 a 5 cm de largura com ponteira preta oficial.",
      ],
      allowedColors: "Branco, Azul Royal e Preto",
      forbidden: ["Quimonos camuflados ou de duas cores", "Bolsos ou zíperes", "Patches sobre áreas proibidas pela CBJJ"],
    },
    fouls: [
      { title: "Bate-Estaca (Slam)", severity: "desclassificacao", desc: "Bater o oponente no chão para escapar de guarda ou finalização acarreta desclassificação direta (DQ)." },
      { title: "Chave de Calcanhar no Kimono (Heel Hook)", severity: "desclassificacao", desc: "Estritamente proibida em todas as faixas nas competições oficiais com kimono." },
      { title: "Fuga da Área de Luta sob Finalização", severity: "desclassificacao", desc: "Sair deliberadamente do tatame quando engatado em golpe de submissão resulta em derrota imediata." },
      { title: "Falta de Combatividade (Stalling)", severity: "grave", desc: "Amarrar a luta resulta em punições sucessivas (20s de inatividade): advertência, vantagem ao adversário, 2 pontos e DQ." },
    ],
    calculateCategory: (params) => {
      const currentYear = 2026;
      const birthYear = new Date(params.birthDate).getFullYear();
      const age = currentYear - birthYear;

      let division = "Adulto (18 a 29 anos)";
      let matchTime = "10 minutos (Preta) / 6 minutos (Azul)";
      if (age < 16) {
        division = age <= 5 ? "Pré-Mirim (4 a 5 anos)" : age <= 7 ? "Mirim 1 e 2 (6 a 7 anos)" : age <= 9 ? "Infantil 1 e 2 (8 a 9 anos)" : age <= 11 ? "Infantil 3 (10 a 11 anos)" : age <= 13 ? "Infanto-Juvenil 1 e 2 (12 a 13 anos)" : "Infanto-Juvenil 3 (14 a 15 anos)";
        matchTime = `${Math.min(2 + Math.floor(age / 3), 4)} minutos`;
      } else if (age < 18) {
        division = "Juvenil (16 a 17 anos)";
        matchTime = "5 minutos";
      } else if (age >= 30) {
        const masterNum = Math.floor((age - 30) / 5) + 1;
        division = `Master ${masterNum} (${age} anos no ano civil)`;
        matchTime = "5 minutos";
      }

      const weightList = params.gender === "Feminino" ? MARTIAL_ARTS_RULES_PROFILES["jiu-jitsu"].weights.feminino : MARTIAL_ARTS_RULES_PROFILES["jiu-jitsu"].weights.masculino;
      let matched = weightList[weightList.length - 1];
      for (const w of weightList) {
        if (w.maxKg && params.weightKg <= w.maxKg) {
          matched = w;
          break;
        }
      }

      const diff = matched.maxKg ? Number((matched.maxKg - params.weightKg).toFixed(2)) : null;

      return {
        division,
        weightCategory: matched.name,
        maxWeightLimit: matched.maxKg,
        limitDescription: matched.limit,
        differenceToLimit: diff,
        matchTime,
        notes: "Pesagem oficial realizada imediatamente antes da primeira luta, vestindo o kimono e faixa oficiais.",
      };
    },
  },

  "judo": {
    id: "judo",
    name: "Judô Olímpico",
    badge: "Padrão Oficial CBJ / IJF",
    governingBody: "CBJ & FIJ (Federação Internacional de Judô)",
    officialLinks: [
      { label: "Federação Internacional (IJF)", url: "https://www.ijf.org" },
      { label: "Confederação Brasileira de Judô", url: "https://cbj.com.br" },
      { label: "Regulamento Esportivo Oficial", url: "https://www.ijf.org/rules" },
    ],
    headerDescription:
      "O Judô Olímpico fundamenta-se nos princípios do mestre Jigoro Kano: Seiryoku Zen'yo (Máxima Eficiência com o Mínimo de Esforço) e Jita Kyoei (Amizade e Prosperidade Mútua). Todas as categorias, regras de Ippon e Judogis seguem as diretrizes da FIJ e CBJ.",
    combateTimeDescription: "4 minutos de combate efetivo (tempo cronometrado) para homens e mulheres Sênior e Júnior. Em caso de empate, disputa por Golden Score sem limite de tempo.",
    weights: {
      masculino: [
        { name: "Extra-Ligeiro (-60 kg)", limit: "Até 60,00 kg", desc: "Pesagem oficial oficial", maxKg: 60.0 },
        { name: "Ligeiro (-66 kg)", limit: "Até 66,00 kg", desc: "Pesagem oficial oficial", maxKg: 66.0 },
        { name: "Leve (-73 kg)", limit: "Até 73,00 kg", desc: "Pesagem oficial oficial", maxKg: 73.0 },
        { name: "Meio-Médio (-81 kg)", limit: "Até 81,00 kg", desc: "Pesagem oficial oficial", maxKg: 81.0 },
        { name: "Médio (-90 kg)", limit: "Até 90,00 kg", desc: "Pesagem oficial oficial", maxKg: 90.0 },
        { name: "Meio-Pesado (-100 kg)", limit: "Até 100,00 kg", desc: "Pesagem oficial oficial", maxKg: 100.0 },
        { name: "Pesado (+100 kg)", limit: "Sem limite (> 100,00 kg)", desc: "Pesagem oficial oficial", maxKg: null },
      ],
      feminino: [
        { name: "Extra-Ligeiro (-48 kg)", limit: "Até 48,00 kg", desc: "Pesagem oficial oficial", maxKg: 48.0 },
        { name: "Ligeiro (-52 kg)", limit: "Até 52,00 kg", desc: "Pesagem oficial oficial", maxKg: 52.0 },
        { name: "Leve (-57 kg)", limit: "Até 57,00 kg", desc: "Pesagem oficial oficial", maxKg: 57.0 },
        { name: "Meio-Médio (-63 kg)", limit: "Até 63,00 kg", desc: "Pesagem oficial oficial", maxKg: 63.0 },
        { name: "Médio (-70 kg)", limit: "Até 70,00 kg", desc: "Pesagem oficial oficial", maxKg: 70.0 },
        { name: "Meio-Pesado (-78 kg)", limit: "Até 78,00 kg", desc: "Pesagem oficial oficial", maxKg: 78.0 },
        { name: "Pesado (+78 kg)", limit: "Sem limite (> 78,00 kg)", desc: "Pesagem oficial oficial", maxKg: null },
      ],
    },
    ranks: [
      { rankName: "Faixa Branca (Mukyu)", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 30, minMonthsRequired: 3, description: "Início do caminho, postura (Shisei) e rolamentos amortecedores de queda (Ukemi)." },
      { rankName: "Faixa Cinza / Azul", beltColor: "#0052FF", orderIndex: 2, minClassesRequired: 50, minMonthsRequired: 6, description: "Desequilíbrios (Kuzushi) e primeiras projeções fundamentais de quadril e braço." },
      { rankName: "Faixa Amarela", beltColor: "#FFD700", orderIndex: 3, minClassesRequired: 60, minMonthsRequired: 6, description: "Técnicas de Nage-waza (Seoi-nage, O-soto-gari) e imobilizações no solo (Osaekomi)." },
      { rankName: "Faixa Laranja / Verde", beltColor: "#008000", orderIndex: 4, minClassesRequired: 80, minMonthsRequired: 10, description: "Combinações de técnicas (Renraku-waza) e contragolpes precisos (Kaeshi-waza)." },
      { rankName: "Faixa Roxa / Marrom", beltColor: "#8B4513", orderIndex: 5, minClassesRequired: 120, minMonthsRequired: 12, description: "Domínio avançado de pegadas (Kumi-kata), estrangulamentos e chaves articulares." },
      { rankName: "Faixa Preta (Shodan a 5º Dan)", beltColor: "#000000", orderIndex: 6, minClassesRequired: 250, minMonthsRequired: 24, description: "Execução exemplar do Nage-no-Kata e Katame-no-Kata, ética e liderança no tatame." },
      { rankName: "Faixa Coral (6º a 8º Dan)", beltColor: "#DC2626", orderIndex: 7, minClassesRequired: 500, minMonthsRequired: 72, description: "Faixa Vermelha e Branca. Honraria máxima concedida por dedicação histórica ao Judô." },
    ],
    scoring: [
      { points: "Ippon (Vitória Total)", action: "Arremesso Perfeito ou Finalização", desc: "Projeção com velocidade, força e impacto nítido de costas no tatame, ou imobilização por 20 segundos, ou submissão por desistência." },
      { points: "Waza-ari (Meio Ponto)", action: "Arremesso Parcial ou Osaekomi 10-19s", desc: "Projeção faltando um dos requisitos do Ippon. Dois Waza-ari somados convertem-se em Ippon (Waza-ari-awasete-Ippon)." },
      { points: "Golden Score", action: "Prorrogação Decisiva", desc: "Em caso de empate nos 4 minutos normais, o combate vai para Golden Score: a primeira pontuação (ou desclassificação por Shido) encerra a luta." },
    ],
    uniform: {
      title: "Judogi Oficial Certificado pela FIJ",
      guidelines: [
        "Tecido trançado de alta gramatura (650 a 750 g/m²).",
        "Disputas internacionais exigem um atleta de Judogi Branco e outro de Judogi Azul.",
        "Selo ótico vermelho de homologação oficial da FIJ na jaqueta, calça e faixa.",
        "Comprimento da manga até a articulação do punho com folga mínima de 10 a 15 cm.",
      ],
      allowedColors: "Branco Tradicional e Azul Royal",
      forbidden: ["Judogi preto ou de outras cores", "Patches desregulamentados", "Bordados fora dos padrões FIJ"],
    },
    fouls: [
      { title: "Shido (Infração Leve / Amarela)", severity: "leve", desc: "Passividade (não atacar), evitar pegada (Kumi-kata), colocar dedos dentro da manga ou sair da área. 3 Shidos = Hansoku-make (desclassificação)." },
      { title: "Pegar nas Pernas em Pé (Leg Grab)", severity: "grave", desc: "Tocar intencionalmente as pernas do adversário durante a luta em pé é penalizado com Shido." },
      { title: "Hansoku-make Direto (Desclassificação)", severity: "desclassificacao", desc: "Ações perigosas que colocam em risco o pescoço/coluna, mergulhar de cabeça no tatame (diving) ou gestos antidesportivos." },
    ],
    calculateCategory: (params) => {
      const currentYear = 2026;
      const birthYear = new Date(params.birthDate).getFullYear();
      const age = currentYear - birthYear;

      let division = "Sênior (21 anos ou mais)";
      let matchTime = "4 minutos + Golden Score";
      if (age < 11) {
        division = "Sub-11 (Infantil)";
        matchTime = "2 minutos";
      } else if (age <= 12) {
        division = "Sub-13 (Infantil)";
        matchTime = "2 minutos";
      } else if (age <= 14) {
        division = "Sub-15 (Pré-Juvenil)";
        matchTime = "3 minutos";
      } else if (age <= 17) {
        division = "Sub-18 (Cadete)";
        matchTime = "4 minutos";
      } else if (age <= 20) {
        division = "Sub-21 (Júnior)";
        matchTime = "4 minutos + Golden Score";
      } else if (age >= 30) {
        division = `Veteranos / Master (${age} anos)`;
        matchTime = "3 minutos";
      }

      const weightList = params.gender === "Feminino" ? MARTIAL_ARTS_RULES_PROFILES["judo"].weights.feminino : MARTIAL_ARTS_RULES_PROFILES["judo"].weights.masculino;
      let matched = weightList[weightList.length - 1];
      for (const w of weightList) {
        if (w.maxKg && params.weightKg <= w.maxKg) {
          matched = w;
          break;
        }
      }

      const diff = matched.maxKg ? Number((matched.maxKg - params.weightKg).toFixed(2)) : null;

      return {
        division,
        weightCategory: matched.name,
        maxWeightLimit: matched.maxKg,
        limitDescription: matched.limit,
        differenceToLimit: diff,
        matchTime,
        notes: "Pesagem oficial realizada no dia anterior ou na manhã da competição sem o Judogi (em trajes íntimos com tolerância regulamentar).",
      };
    },
  },

  "boxe": {
    id: "boxe",
    name: "Boxe Tradicional (Nobre Arte)",
    badge: "Padrão Oficial CBBoxe / IBA / COI",
    governingBody: "CBBoxe & IBA (International Boxing Association)",
    officialLinks: [
      { label: "Confederação Brasileira de Boxe", url: "https://cbboxe.org.br" },
      { label: "International Boxing Association", url: "https://www.iba.sport" },
      { label: "Regras Olímpicas de Boxe", url: "https://olympics.com/en/sports/boxing/" },
    ],
    headerDescription:
      "A Nobre Arte fundamenta-se na destreza de punhos, controle de distância e footwork impecável. Os combates seguem as regras oficiais da CBBoxe e IBA com sistema de pontuação 10-Point Must.",
    combateTimeDescription: "Boxe Olímpico: 3 rounds de 3 minutos com 1 minuto de descanso. Boxe Profissional: de 4 a 12 rounds de 3 minutos.",
    weights: {
      masculino: [
        { name: "Mosca (-51 kg)", limit: "Até 51,00 kg", desc: "Categoria Olímpica", maxKg: 51.0 },
        { name: "Pena (-57 kg)", limit: "Até 57,00 kg", desc: "Categoria Olímpica", maxKg: 57.0 },
        { name: "Leve (-63,5 kg)", limit: "Até 63,50 kg", desc: "Categoria Olímpica", maxKg: 63.5 },
        { name: "Meio-Médio (-71 kg)", limit: "Até 71,00 kg", desc: "Categoria Olímpica", maxKg: 71.0 },
        { name: "Médio (-80 kg)", limit: "Até 80,00 kg", desc: "Categoria Olímpica", maxKg: 80.0 },
        { name: "Pesado (-92 kg)", limit: "Até 92,00 kg", desc: "Categoria Olímpica", maxKg: 92.0 },
        { name: "Super-Pesado (+92 kg)", limit: "Sem limite (> 92,00 kg)", desc: "Categoria Olímpica", maxKg: null },
      ],
      feminino: [
        { name: "Mosca (-50 kg)", limit: "Até 50,00 kg", desc: "Categoria Olímpica", maxKg: 50.0 },
        { name: "Galo (-54 kg)", limit: "Até 54,00 kg", desc: "Categoria Olímpica", maxKg: 54.0 },
        { name: "Pena (-57 kg)", limit: "Até 57,00 kg", desc: "Categoria Olímpica", maxKg: 57.0 },
        { name: "Leve (-60 kg)", limit: "Até 60,00 kg", desc: "Categoria Olímpica", maxKg: 60.0 },
        { name: "Meio-Médio (-66 kg)", limit: "Até 66,00 kg", desc: "Categoria Olímpica", maxKg: 66.0 },
        { name: "Médio (-75 kg)", limit: "Até 75,00 kg", desc: "Categoria Olímpica", maxKg: 75.0 },
        { name: "Pesado (+75 kg)", limit: "Sem limite (> 75,00 kg)", desc: "Categoria Internacional", maxKg: null },
      ],
    },
    ranks: [
      { rankName: "Iniciante (Luva Branca)", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 30, minMonthsRequired: 3, description: "Postura de guarda fechada, deslocamentos lineares, Jab e Direto fundamentais." },
      { rankName: "Intermediário (Luva Azul)", beltColor: "#0052FF", orderIndex: 2, minClassesRequired: 60, minMonthsRequired: 6, description: "Golpes circulares (Cruzados e Uppercuts), pêndulos e esquivas rotativas." },
      { rankName: "Avançado (Luva Vermelha)", beltColor: "#DC2626", orderIndex: 3, minClassesRequired: 100, minMonthsRequired: 12, description: "Controle refinado de ringue, combinações de 4 a 6 golpes e sparring controlado." },
      { rankName: "Competidor / Elite (Luva Preta / Dourada)", beltColor: "#000000", orderIndex: 4, minClassesRequired: 180, minMonthsRequired: 18, description: "Atletas ranqueados CBBoxe, preparação tática de torneios e maestria defensiva." },
    ],
    scoring: [
      { points: "10-9 Round Padrão", action: "Vitória do Round por Domínio", desc: "O boxeador que acertou mais golpes contundentes e dominou o centro do ringue recebe 10 pontos; o adversário recebe 9." },
      { points: "10-8 Round Dominante / Knockdown", action: "Queda Oficial ou Castigo Severo", desc: "Quando um atleta sofre knockdown ou abertura de contagem protetora, o round é pontuado em 10-8 para o autor." },
      { points: "Nocaute (KO) / TKO", action: "Interrupção pelo Árbitro", desc: "Se o pugilista não se levantar até a contagem de 10 do árbitro, ou o médico/árbitro interromper para preservar a saúde do atleta." },
    ],
    uniform: {
      title: "Equipamentos Obrigatórios de Boxe",
      guidelines: [
        "Luvas de competição regulamentadas (10 oz até 67kg e 12 oz acima de 67kg).",
        "Bandagens elásticas de 4 a 5 metros enroladas nos punhos e articulações dos dedos.",
        "Protetor bucal personalizado moldado.",
        "Sapatilhas de sola plana emborrachada para aderência ao tablado do ringue.",
      ],
      allowedColors: "Cores tradicionais de uniforme esportivo (Vermelho ou Azul no corner oficial)",
      forbidden: ["Golpear de luva aberta ou sem bandagem", "Adulteração nas espumas das luvas", "Objetos rígidos dentro da bandagem"],
    },
    fouls: [
      { title: "Golpe Abaixo da Cintura (Low Blow)", severity: "grave", desc: "Socos na virilha ou abaixo do umbigo concedem até 5 minutos de recuperação ao atleta atingido e perda de pontos ao infrator." },
      { title: "Golpe de Nuca (Rabbit Punch)", severity: "desclassificacao", desc: "Socos atrás da cabeça ou na medula espinhal são infrações gravíssimas passíveis de desclassificação imediata." },
      { title: "Cabeçada e Empurrões", severity: "grave", desc: "Usar a cabeça para abrir cortes ou segurar os braços do oponente (holding excessivo) acarreta perda de 1 ponto." },
    ],
    calculateCategory: (params) => {
      const currentYear = 2026;
      const birthYear = new Date(params.birthDate).getFullYear();
      const age = currentYear - birthYear;

      let division = "Elite / Adulto (19 a 40 anos)";
      let matchTime = "3 rounds de 3 minutos (1 min descanso)";
      if (age < 15) {
        division = "Infantil / Escolar (até 14 anos)";
        matchTime = "3 rounds de 1,5 minuto";
      } else if (age <= 16) {
        division = "Cadete (15 a 16 anos)";
        matchTime = "3 rounds de 2 minutos";
      } else if (age <= 18) {
        division = "Juvenil (17 a 18 anos)";
        matchTime = "3 rounds de 3 minutos";
      } else if (age > 40) {
        division = `Master (+40 anos - ${age} anos)`;
        matchTime = "3 rounds de 2 minutos";
      }

      const weightList = params.gender === "Feminino" ? MARTIAL_ARTS_RULES_PROFILES["boxe"].weights.feminino : MARTIAL_ARTS_RULES_PROFILES["boxe"].weights.masculino;
      let matched = weightList[weightList.length - 1];
      for (const w of weightList) {
        if (w.maxKg && params.weightKg <= w.maxKg) {
          matched = w;
          break;
        }
      }

      const diff = matched.maxKg ? Number((matched.maxKg - params.weightKg).toFixed(2)) : null;

      return {
        division,
        weightCategory: matched.name,
        maxWeightLimit: matched.maxKg,
        limitDescription: matched.limit,
        differenceToLimit: diff,
        matchTime,
        notes: "Pesagem oficial realizada descalço com calção de banho ou roupa íntima nas manhãs de combate sob supervisão da comissão médica.",
      };
    },
  },

  "muay-thai": {
    id: "muay-thai",
    name: "Muay Thai Tradicional",
    badge: "Padrão Oficial CBKB / WMC / IFMA",
    governingBody: "CBKB & WMC (World Muaythai Council)",
    officialLinks: [
      { label: "World Muaythai Council", url: "https://www.wmc.muaythai.sport" },
      { label: "Confederação Brasileira de Kickboxing / Muay Thai", url: "https://cbkb.com.br" },
    ],
    headerDescription:
      "A Arte das Oito Armas utiliza com perfeição socos, cotoveladas, joelhadas e chutes com a tíbia, associados à luta de clinch. Segue a pontuação e tradição dos estádios da Tailândia.",
    combateTimeDescription: "Circuito Profissional Tradicional: 5 rounds de 3 minutos com 2 minutos de descanso. Amador: 3 rounds de 3 minutos.",
    weights: {
      masculino: [
        { name: "Mosca (-50,8 kg)", limit: "Até 50,80 kg", desc: "Flyweight", maxKg: 50.8 },
        { name: "Galo (-53,5 kg)", limit: "Até 53,50 kg", desc: "Bantamweight", maxKg: 53.5 },
        { name: "Pena (-57,1 kg)", limit: "Até 57,10 kg", desc: "Featherweight", maxKg: 57.1 },
        { name: "Leve (-61,2 kg)", limit: "Até 61,20 kg", desc: "Lightweight", maxKg: 61.2 },
        { name: "Meio-Médio (-66,7 kg)", limit: "Até 66,70 kg", desc: "Welterweight", maxKg: 66.7 },
        { name: "Médio (-72,5 kg)", limit: "Até 72,50 kg", desc: "Middleweight", maxKg: 72.5 },
        { name: "Meio-Pesado (-79,4 kg)", limit: "Até 79,40 kg", desc: "Light Heavyweight", maxKg: 79.4 },
        { name: "Pesado (-86 kg)", limit: "Até 86,00 kg", desc: "Heavyweight", maxKg: 86.0 },
        { name: "Super-Pesado (+86 kg)", limit: "Sem limite (> 86,00 kg)", desc: "Super Heavyweight", maxKg: null },
      ],
      feminino: [
        { name: "Mini-Mosca (-48 kg)", limit: "Até 48,00 kg", desc: "Mini Flyweight", maxKg: 48.0 },
        { name: "Mosca (-51 kg)", limit: "Até 51,00 kg", desc: "Flyweight", maxKg: 51.0 },
        { name: "Galo (-54 kg)", limit: "Até 54,00 kg", desc: "Bantamweight", maxKg: 54.0 },
        { name: "Pena (-57 kg)", limit: "Até 57,00 kg", desc: "Featherweight", maxKg: 57.0 },
        { name: "Leve (-60 kg)", limit: "Até 60,00 kg", desc: "Lightweight", maxKg: 60.0 },
        { name: "Médio (-66 kg)", limit: "Até 66,00 kg", desc: "Middleweight", maxKg: 66.0 },
        { name: "Pesado (+66 kg)", limit: "Sem limite (> 66,00 kg)", desc: "Heavyweight", maxKg: null },
      ],
    },
    ranks: [
      { rankName: "Prajied Branco", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 30, minMonthsRequired: 3, description: "Postura de combate, deslocamento (step) e socos básicos." },
      { rankName: "Prajied Amarelo / Laranja", beltColor: "#FFA500", orderIndex: 2, minClassesRequired: 50, minMonthsRequired: 5, description: "Chutes circulares de tíbia (Teip) e primeiros bloqueios de canela." },
      { rankName: "Prajied Verde / Azul", beltColor: "#0052FF", orderIndex: 3, minClassesRequired: 80, minMonthsRequired: 8, description: "Joelhadas (Khao) e domínio de clinch básico (Chap Kho)." },
      { rankName: "Prajied Vermelho", beltColor: "#DC2626", orderIndex: 4, minClassesRequired: 120, minMonthsRequired: 12, description: "Cotoveladas (Sok), projeções do clinch e resistência cardiovascular." },
      { rankName: "Prajied Preto (Kru / Instrutor)", beltColor: "#000000", orderIndex: 5, minClassesRequired: 200, minMonthsRequired: 24, description: "Graduação de mestre / professor (Kru). Domínio do Wai Kru e Ram Muay." },
    ],
    scoring: [
      { points: "Golpes Limpos de Tíbia e Joelho", action: "Pontuação Máxima", desc: "Chutes contundentes no tronco e joelhadas penetrantes sem bloqueio têm o maior valor para os juízes tailandeses." },
      { points: "Controle no Clinch e Desequilíbrios", action: "Domínio Territorial", desc: "Rodar o oponente e fazê-lo cair de costas no ringue a partir do clinch pontua fortemente a favor do executor." },
      { points: "Dano e Postura (Muay Thai Posture)", action: "Equilíbrio Inabalável", desc: "Absorver golpes sem recuar ou vacilar conta pontos decisivos sobre o equilíbrio e controle psicológico." },
    ],
    uniform: {
      title: "Vestimenta e Proteções Oficiais",
      guidelines: [
        "Short tradicional tailandês de cetim com cintura elástica reforçada.",
        "Prajied amarrado em um ou ambos os braços.",
        "Mongkhon na cabeça durante a cerimônia pré-luta do Wai Kru (removido antes do 1º round).",
        "Luvas de 10 a 14 oz e caneleiras para competições amadoras.",
      ],
      allowedColors: "Livre para o calção tradicional com identidade visual tailandesa",
      forbidden: ["Camisetas durante o combate profissional", "Zíperes ou partes metálicas", "Calçados de qualquer tipo (luta descalça)"],
    },
    fouls: [
      { title: "Golpes Genitais Intencionais", severity: "grave", desc: "Golpear intencionalmente a coquilha acarreta perda de ponto ou desclassificação." },
      { title: "Mordidas e Cabeçadas", severity: "desclassificacao", desc: "Usar a cabeça ou dentes em qualquer momento do clinch é proibido com punição severa." },
      { title: "Quedas por Alavanca de Quadril de Judô", severity: "grave", desc: "Arremessar com o quadril ou torcer a coluna cervical sem ação de joelho é falta no clinch do Muay Thai." },
    ],
    calculateCategory: (params) => {
      const currentYear = 2026;
      const birthYear = new Date(params.birthDate).getFullYear();
      const age = currentYear - birthYear;

      let division = "Sênior / Adulto (18 a 38 anos)";
      let matchTime = "5 rounds de 3 minutos (2 min descanso)";
      if (age < 14) {
        division = "Cadete Infantil";
        matchTime = "3 rounds de 1,5 minuto";
      } else if (age < 18) {
        division = "Juvenil (15 a 17 anos)";
        matchTime = "3 rounds de 2 minutos";
      } else if (age >= 39) {
        division = `Master (${age} anos)`;
        matchTime = "3 rounds de 2 minutos";
      }

      const weightList = params.gender === "Feminino" ? MARTIAL_ARTS_RULES_PROFILES["muay-thai"].weights.feminino : MARTIAL_ARTS_RULES_PROFILES["muay-thai"].weights.masculino;
      let matched = weightList[weightList.length - 1];
      for (const w of weightList) {
        if (w.maxKg && params.weightKg <= w.maxKg) {
          matched = w;
          break;
        }
      }

      const diff = matched.maxKg ? Number((matched.maxKg - params.weightKg).toFixed(2)) : null;

      return {
        division,
        weightCategory: matched.name,
        maxWeightLimit: matched.maxKg,
        limitDescription: matched.limit,
        differenceToLimit: diff,
        matchTime,
        notes: "Pesagem oficial na balança regulamentar pela manhã do evento com hidratação monitorada.",
      };
    },
  },

  "karate": {
    id: "karate",
    name: "Karatê Tradicional (WKF / Shotokan)",
    badge: "Padrão Oficial CBK / WKF",
    governingBody: "CBK & WKF (World Karate Federation)",
    officialLinks: [
      { label: "Confederação Brasileira de Karatê", url: "https://karatedobrasil.com" },
      { label: "World Karate Federation", url: "https://www.wkf.net" },
    ],
    headerDescription:
      "O Karatê-Do (Caminho das Mãos Vazias) combina katas formais e kumite de extrema velocidade, controle e precisão de impacto sob as regras olímpicas da WKF.",
    combateTimeDescription: "Kumite Sênior Masculino e Feminino: 3 minutos contínuos (com cronômetro travado nas interrupções do árbitro).",
    weights: {
      masculino: [
        { name: "Até 60 kg (-60 kg)", limit: "Até 60,00 kg", desc: "Categoria WKF", maxKg: 60.0 },
        { name: "Até 67 kg (-67 kg)", limit: "Até 67,00 kg", desc: "Categoria WKF", maxKg: 67.0 },
        { name: "Até 75 kg (-75 kg)", limit: "Até 75,00 kg", desc: "Categoria WKF", maxKg: 75.0 },
        { name: "Até 84 kg (-84 kg)", limit: "Até 84,00 kg", desc: "Categoria WKF", maxKg: 84.0 },
        { name: "Acima de 84 kg (+84 kg)", limit: "Sem limite (> 84,00 kg)", desc: "Categoria WKF", maxKg: null },
      ],
      feminino: [
        { name: "Até 50 kg (-50 kg)", limit: "Até 50,00 kg", desc: "Categoria WKF", maxKg: 50.0 },
        { name: "Até 55 kg (-55 kg)", limit: "Até 55,00 kg", desc: "Categoria WKF", maxKg: 55.0 },
        { name: "Até 61 kg (-61 kg)", limit: "Até 61,00 kg", desc: "Categoria WKF", maxKg: 61.0 },
        { name: "Até 68 kg (-68 kg)", limit: "Até 68,00 kg", desc: "Categoria WKF", maxKg: 68.0 },
        { name: "Acima de 68 kg (+68 kg)", limit: "Sem limite (> 68,00 kg)", desc: "Categoria WKF", maxKg: null },
      ],
    },
    ranks: [
      { rankName: "Faixa Branca (7º Kyu)", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 30, minMonthsRequired: 3, description: "Bases fundamentais (Zenkutsu-dachi), socos retos (Choku-zuki) e Kiai." },
      { rankName: "Faixa Amarela / Vermelha", beltColor: "#FFD700", orderIndex: 2, minClassesRequired: 40, minMonthsRequired: 4, description: "Heian Shodan / Nidan, chutes frontais (Mae-geri) e bloqueios Age-uke." },
      { rankName: "Faixa Laranja / Verde", beltColor: "#008000", orderIndex: 3, minClassesRequired: 70, minMonthsRequired: 8, description: "Chutes circulares (Mawashi-geri), Heian Sandan / Yondan e Ippon Kumite." },
      { rankName: "Faixa Roxa / Marrom", beltColor: "#8B4513", orderIndex: 4, minClassesRequired: 120, minMonthsRequired: 12, description: "Katas avançados (Bassai Dai, Kanku Dai, Tekki) e Kumite competitivo." },
      { rankName: "Faixa Preta (1º ao 10º Dan)", beltColor: "#000000", orderIndex: 5, minClassesRequired: 200, minMonthsRequired: 24, description: "Maestria no Bunkai, filosofia budo e formação de novos atletas." },
    ],
    scoring: [
      { points: "Ippon (3 Pontos)", action: "Chute Jodan (Cabeça) ou Projeção + Soco", desc: "Chutes na cabeça ou golpear o adversário no solo após desequilíbrio limpo com Zanshin." },
      { points: "Waza-ari (2 Pontos)", action: "Chute Chudan (Tronco)", desc: "Chute circular ou frontal com encaixe preciso no abdômen ou costelas do adversário." },
      { points: "Yuko (1 Ponto)", action: "Soco Chudan ou Jodan", desc: "Socos Tsuki retos ou invertidos desferidos com controle milimétrico e distância correta." },
    ],
    uniform: {
      title: "Karategi Homologado WKF",
      guidelines: [
        "Karategi branco limpo e passado com etiqueta oficial de aprovação WKF.",
        "Protetores de punho e luvas WKF nas cores Azul e Vermelha.",
        "Caneleiras com protetor de pé acoplado nas cores Azul e Vermelha.",
        "Protetor bucal e protetor de tronco interno feminino e masculino.",
      ],
      allowedColors: "Branco Puro para o Quimono",
      forbidden: ["Karategi de cores escuras em competições oficiais", "Relógios, anéis ou brincos"],
    },
    fouls: [
      { title: "Contato Excessivo (Categoria 1)", severity: "grave", desc: "Golpes traumáticos sem controle na cabeça ou garganta acarretam avisos e penalidades Chukoku, Keikoku e Hansoku." },
      { title: "Falta de Conduta (Categoria 2)", severity: "leve", desc: "Sair deliberadamente do tatame (Jogai), simular lesão (feigning) ou evitar combate por mais de 10 segundos." },
      { title: "Hansoku (Desclassificação)", severity: "desclassificacao", desc: "Acúmulo de faltas de Categoria 1 ou conduta violenta que fira a honra e integridade moral do Karatê-Do." },
    ],
    calculateCategory: (params) => {
      const currentYear = 2026;
      const birthYear = new Date(params.birthDate).getFullYear();
      const age = currentYear - birthYear;

      let division = "Sênior (18 anos ou mais)";
      let matchTime = "3 minutos de Kumite";
      if (age < 12) {
        division = "Infantil WKF";
        matchTime = "1,5 minuto";
      } else if (age <= 14) {
        division = "Sub-14 (12 a 13 anos)";
        matchTime = "2 minutos";
      } else if (age <= 16) {
        division = "Cadete (14 a 15 anos)";
        matchTime = "2 minutos";
      } else if (age <= 17) {
        division = "Júnior (16 a 17 anos)";
        matchTime = "2 minutos";
      }

      const weightList = params.gender === "Feminino" ? MARTIAL_ARTS_RULES_PROFILES["karate"].weights.feminino : MARTIAL_ARTS_RULES_PROFILES["karate"].weights.masculino;
      let matched = weightList[weightList.length - 1];
      for (const w of weightList) {
        if (w.maxKg && params.weightKg <= w.maxKg) {
          matched = w;
          break;
        }
      }

      const diff = matched.maxKg ? Number((matched.maxKg - params.weightKg).toFixed(2)) : null;

      return {
        division,
        weightCategory: matched.name,
        maxWeightLimit: matched.maxKg,
        limitDescription: matched.limit,
        differenceToLimit: diff,
        matchTime,
        notes: "Diferença de 8 pontos no placar encerra o combate por superioridade técnica antes do tempo regulamentar.",
      };
    },
  },

  "mma": {
    id: "mma",
    name: "MMA (Mixed Martial Arts)",
    badge: "Padrão Oficial CABMMA / Unified Rules",
    governingBody: "CABMMA & IMMAF",
    officialLinks: [
      { label: "CABMMA (Comissão Atlética Brasileira de MMA)", url: "https://cabmma.org.br" },
      { label: "Unified Rules of MMA", url: "https://www.abcboxing.com/unified-mma-rules/" },
    ],
    headerDescription:
      "As Regras Unificadas das Artes Marciais Mistas regulamentam a integração de striking, wrestling e grappling na grade e no solo, sob supervisão médica rigorosa.",
    combateTimeDescription: "Combate Profissional Padrão: 3 rounds de 5 minutos com 1 minuto de descanso. Lutas Principais ou Disputas de Cinturão: 5 rounds de 5 minutos.",
    weights: {
      masculino: [
        { name: "Peso Mosca (-56,7 kg / 125 lbs)", limit: "Até 56,70 kg", desc: "Flyweight", maxKg: 56.7 },
        { name: "Peso Galo (-61,2 kg / 135 lbs)", limit: "Até 61,20 kg", desc: "Bantamweight", maxKg: 61.2 },
        { name: "Peso Pena (-65,8 kg / 145 lbs)", limit: "Até 65,80 kg", desc: "Featherweight", maxKg: 65.8 },
        { name: "Peso Leve (-70,3 kg / 155 lbs)", limit: "Até 70,30 kg", desc: "Lightweight", maxKg: 70.3 },
        { name: "Peso Meio-Médio (-77,1 kg / 170 lbs)", limit: "Até 77,10 kg", desc: "Welterweight", maxKg: 77.1 },
        { name: "Peso Médio (-83,9 kg / 185 lbs)", limit: "Até 83,90 kg", desc: "Middleweight", maxKg: 83.9 },
        { name: "Peso Meio-Pesado (-93,0 kg / 205 lbs)", limit: "Até 93,00 kg", desc: "Light Heavyweight", maxKg: 93.0 },
        { name: "Peso Pesado (-120,2 kg / 265 lbs)", limit: "Até 120,20 kg", desc: "Heavyweight", maxKg: 120.2 },
      ],
      feminino: [
        { name: "Peso Palha (-52,2 kg / 115 lbs)", limit: "Até 52,20 kg", desc: "Strawweight", maxKg: 52.2 },
        { name: "Peso Mosca (-56,7 kg / 125 lbs)", limit: "Até 56,70 kg", desc: "Flyweight", maxKg: 56.7 },
        { name: "Peso Galo (-61,2 kg / 135 lbs)", limit: "Até 61,20 kg", desc: "Bantamweight", maxKg: 61.2 },
        { name: "Peso Pena (-65,8 kg / 145 lbs)", limit: "Até 65,80 kg", desc: "Featherweight", maxKg: 65.8 },
      ],
    },
    ranks: [
      { rankName: "Nível 1 - Fundamentos", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 40, minMonthsRequired: 4, description: "Defesa de quedas básica (Sprawl), striking em pé e movimentação de guarda." },
      { rankName: "Nível 2 - Transição e Grade", beltColor: "#0052FF", orderIndex: 2, minClassesRequired: 80, minMonthsRequired: 8, description: "Wrestling de grade (Cage work), takedowns com controle e clinch ativo." },
      { rankName: "Nível 3 - Avançado", beltColor: "#8B4513", orderIndex: 3, minClassesRequired: 120, minMonthsRequired: 12, description: "Ground and pound técnico, saídas de solo e finalizações sob regras de MMA." },
      { rankName: "Nível 4 - Profissional", beltColor: "#000000", orderIndex: 4, minClassesRequired: 200, minMonthsRequired: 24, description: "Atletas com cartel profissional ativo, controle aeróbico e estratégia tática." },
    ],
    scoring: [
      { points: "Efetividade no Striking e Grappling", action: "Critério Prioritário (Top Priority)", desc: "Golpes pesados com impacto imediato ou cumulativo e tentativas reais de finalização ou quedas dominantes." },
      { points: "Agressividade Efetiva", action: "Segundo Critério", desc: "Buscar o encerramento do combate de forma proativa quando a efetividade for equivalente." },
      { points: "Controle da Área de Luta", action: "Terceiro Critério", desc: "Determinar o ritmo, o local e a distância do combate dentro do cage ou ringue." },
    ],
    uniform: {
      title: "Equipamento Regulamentar no Cage",
      guidelines: [
        "Bermudas esportivas reforçadas sem bolsos, zíperes ou fechos metálicos.",
        "Luvas oficiais de 4 oz para profissionais (dedos livres para pegadas).",
        "Protetor bucal adaptado e coquilha anatômica protetora.",
        "Vaselina aplicada apenas nas áreas faciais regulamentadas pelo cutman oficial.",
      ],
      allowedColors: "Bermudas esportivas regulamentadas",
      forbidden: ["Sapatilhas ou meias no cage", "Camisas masculinas", "Graxa ou substâncias escorregadias no corpo"],
    },
    fouls: [
      { title: "Golpes na Nuca e Espinha", severity: "desclassificacao", desc: "Golpear intencionalmente a parte posterior da cabeça ou coluna acarreta dedução de pontos ou desclassificação." },
      { title: "Dedada nos Olhos (Eye Poking)", severity: "grave", desc: "Manter os dedos apontados para os olhos do oponente acarreta advertência formal e perda de pontos." },
      { title: "Joelhada na Cabeça no Chão", severity: "grave", desc: "Proibido desferir joelhadas na cabeça de atleta com qualquer apoio além dos pés no solo (grounded fighter)." },
    ],
    calculateCategory: (params) => {
      const currentYear = 2026;
      const birthYear = new Date(params.birthDate).getFullYear();
      const age = currentYear - birthYear;

      let division = "Profissional / Sênior (18+ anos)";
      let matchTime = "3 rounds de 5 minutos";
      if (age < 18) {
        division = "MMA Juvenil / Amador IMMAF";
        matchTime = "3 rounds de 3 minutos (sem cotoveladas e sem torções de calcanhar)";
      }

      const weightList = params.gender === "Feminino" ? MARTIAL_ARTS_RULES_PROFILES["mma"].weights.feminino : MARTIAL_ARTS_RULES_PROFILES["mma"].weights.masculino;
      let matched = weightList[weightList.length - 1];
      for (const w of weightList) {
        if (w.maxKg && params.weightKg <= w.maxKg) {
          matched = w;
          break;
        }
      }

      const diff = matched.maxKg ? Number((matched.maxKg - params.weightKg).toFixed(2)) : null;

      return {
        division,
        weightCategory: matched.name,
        maxWeightLimit: matched.maxKg,
        limitDescription: matched.limit,
        differenceToLimit: diff,
        matchTime,
        notes: "Tolerância oficial de 1 lb (0,45 kg) em lutas que não valem título. Disputas de cinturão exigem peso cravado.",
      };
    },
  },

  "taekwondo": {
    id: "taekwondo",
    name: "Taekwondo Olímpico (WT)",
    badge: "Padrão Oficial CBTKD / World Taekwondo",
    governingBody: "CBTKD & World Taekwondo (WT / COI)",
    officialLinks: [
      { label: "Confederação Brasileira de Taekwondo", url: "https://cbtkd.org.br" },
      { label: "World Taekwondo", url: "https://www.worldtaekwondo.org" },
    ],
    headerDescription:
      "Esporte olímpico célebre pela velocidade de chutes aéreos, giratórios e pontuação eletrônica PSS nos protetores corporais e capacetes sob regras mundiais da WT.",
    combateTimeDescription: "Melhor de 3 rounds de 2 minutos (com 1 minuto de descanso entre rounds). Vence o atleta que conquistar 2 rounds individuais.",
    weights: {
      masculino: [
        { name: "Mosca (-58 kg)", limit: "Até 58,00 kg", desc: "Categoria Olímpica", maxKg: 58.0 },
        { name: "Pena (-68 kg)", limit: "Até 68,00 kg", desc: "Categoria Olímpica", maxKg: 68.0 },
        { name: "Médio (-80 kg)", limit: "Até 80,00 kg", desc: "Categoria Olímpica", maxKg: 80.0 },
        { name: "Pesado (+80 kg)", limit: "Sem limite (> 80,00 kg)", desc: "Categoria Olímpica", maxKg: null },
      ],
      feminino: [
        { name: "Mosca (-49 kg)", limit: "Até 49,00 kg", desc: "Categoria Olímpica", maxKg: 49.0 },
        { name: "Pena (-57 kg)", limit: "Até 57,00 kg", desc: "Categoria Olímpica", maxKg: 57.0 },
        { name: "Médio (-67 kg)", limit: "Até 67,00 kg", desc: "Categoria Olímpica", maxKg: 67.0 },
        { name: "Pesado (+67 kg)", limit: "Sem limite (> 67,00 kg)", desc: "Categoria Olímpica", maxKg: null },
      ],
    },
    ranks: [
      { rankName: "Faixa Branca (10º Gub)", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 30, minMonthsRequired: 3, description: "Bases (Ap-kubi, Ap-seogi), soco reto (Momtong Jireugi) e chute frontal (Ap-chagi)." },
      { rankName: "Faixa Amarela (8º Gub)", beltColor: "#FFD700", orderIndex: 2, minClassesRequired: 40, minMonthsRequired: 4, description: "Taegeuk Il-Jang, chute circular (Bandal-chagi / Dollyo-chagi)." },
      { rankName: "Faixa Verde (6º Gub)", beltColor: "#008000", orderIndex: 3, minClassesRequired: 50, minMonthsRequired: 5, description: "Taegeuk Sam-Jang, chute lateral (Yeop-chagi) e esquivas com steps." },
      { rankName: "Faixa Azul (4º Gub)", beltColor: "#0052FF", orderIndex: 4, minClassesRequired: 60, minMonthsRequired: 6, description: "Chutes giratórios de calcanhar (Dwi-chagi, Mondollyo-chagi) e Kyorugi com colete." },
      { rankName: "Faixa Vermelha (2º Gub)", beltColor: "#DC2626", orderIndex: 5, minClassesRequired: 80, minMonthsRequired: 8, description: "Chutes saltados acrobáticos, combinações rítmicas e Taegeuk Chil-Jang." },
      { rankName: "Faixa Preta (1º ao 9º Dan)", beltColor: "#000000", orderIndex: 6, minClassesRequired: 200, minMonthsRequired: 24, description: "Certificação Kukkiwon internacional, arbitragem e Poomsae superior (Koryo)." },
    ],
    scoring: [
      { points: "5 Pontos", action: "Chute Giratório na Cabeça", desc: "Chute com rotação total atingindo o capacete do adversário com impacto registrado pelos sensores." },
      { points: "3 a 4 Pontos", action: "Chute na Cabeça / Giratório no Tronco", desc: "Chute direto no capacete vale 3 pontos; chute giratório com impacto no colete vale 4 pontos." },
      { points: "2 Pontos", action: "Chute Direto no Colete", desc: "Chute convencional de pé ou calcanhar no tronco com potência de impacto registrada eletronicamente." },
      { points: "1 Ponto", action: "Soco no Tronco", desc: "Soco reto com nó dos dedos acertando o colete eletrônico com som e força perceptíveis." },
    ],
    uniform: {
      title: "Dobok Oficial e Sistema Eletrônico PSS",
      guidelines: [
        "Dobok branco clássico de gola V (gola preta para faixas pretas).",
        "Colete protetor (Hogu) eletrônico PSS homologado WT.",
        "Capacete eletrônico com viseira ou sensores magnéticos.",
        "Meias eletrônicas especiais com ímãs de detecção de impacto.",
      ],
      allowedColors: "Dobok Branco Tradicional",
      forbidden: ["Meias sem sensores homologados", "Uniformes rasgados"],
    },
    fouls: [
      { title: "Gam-jeom (Penalidade)", severity: "leve", desc: "Cair intencionalmente, segurar o oponente, chutar abaixo da cintura ou pisar fora da área octogonal concede 1 ponto ao adversário." },
      { title: "5 Gam-jeoms no Round", severity: "grave", desc: "Acumular 5 Gam-jeoms em um único round resulta na perda automática daquele round." },
    ],
    calculateCategory: (params) => {
      const currentYear = 2026;
      const birthYear = new Date(params.birthDate).getFullYear();
      const age = currentYear - birthYear;

      let division = "Sênior (18+ anos)";
      let matchTime = "Melhor de 3 rounds de 2 minutos";
      if (age < 12) {
        division = "Infantil Cadete WT";
        matchTime = "3 rounds de 1 minuto";
      } else if (age <= 14) {
        division = "Cadete (12 a 14 anos)";
        matchTime = "Melhor de 3 rounds de 1,5 minuto";
      } else if (age <= 17) {
        division = "Júnior (15 a 17 anos)";
        matchTime = "Melhor de 3 rounds de 2 minutos";
      }

      const weightList = params.gender === "Feminino" ? MARTIAL_ARTS_RULES_PROFILES["taekwondo"].weights.feminino : MARTIAL_ARTS_RULES_PROFILES["taekwondo"].weights.masculino;
      let matched = weightList[weightList.length - 1];
      for (const w of weightList) {
        if (w.maxKg && params.weightKg <= w.maxKg) {
          matched = w;
          break;
        }
      }

      const diff = matched.maxKg ? Number((matched.maxKg - params.weightKg).toFixed(2)) : null;

      return {
        division,
        weightCategory: matched.name,
        maxWeightLimit: matched.maxKg,
        limitDescription: matched.limit,
        differenceToLimit: diff,
        matchTime,
        notes: "Pesagem oficial com tolerância de 100g para calção leve sob supervisão do árbitro geral.",
      };
    },
  },

  "wrestling": {
    id: "wrestling",
    name: "Wrestling (Luta Olímpica)",
    badge: "Padrão Oficial CBW / UWW / COI",
    governingBody: "CBW & United World Wrestling (UWW)",
    officialLinks: [
      { label: "Confederação Brasileira de Wrestling", url: "https://cbw.org.br" },
      { label: "United World Wrestling (UWW)", url: "https://uww.org" },
    ],
    headerDescription:
      "A arte ancestral de domínio gravitacional e quedas, dividida entre Estilo Livre e Luta Greco-Romana sob as regras olímpicas da UWW.",
    combateTimeDescription: "2 períodos de 3 minutos com 30 segundos de intervalo para atletas Sênior e Júnior.",
    weights: {
      masculino: [
        { name: "Mosca (-57 kg)", limit: "Até 57,00 kg", desc: "Estilo Livre", maxKg: 57.0 },
        { name: "Pena (-65 kg)", limit: "Até 65,00 kg", desc: "Estilo Livre", maxKg: 65.0 },
        { name: "Leve (-74 kg)", limit: "Até 74,00 kg", desc: "Estilo Livre", maxKg: 74.0 },
        { name: "Médio (-86 kg)", limit: "Até 86,00 kg", desc: "Estilo Livre", maxKg: 86.0 },
        { name: "Meio-Pesado (-97 kg)", limit: "Até 97,00 kg", desc: "Estilo Livre", maxKg: 97.0 },
        { name: "Pesado (-125 kg)", limit: "Até 125,00 kg", desc: "Estilo Livre", maxKg: 125.0 },
      ],
      feminino: [
        { name: "Mosca (-50 kg)", limit: "Até 50,00 kg", desc: "Livre Feminino", maxKg: 50.0 },
        { name: "Galo (-53 kg)", limit: "Até 53,00 kg", desc: "Livre Feminino", maxKg: 53.0 },
        { name: "Pena (-57 kg)", limit: "Até 57,00 kg", desc: "Livre Feminino", maxKg: 57.0 },
        { name: "Leve (-62 kg)", limit: "Até 62,00 kg", desc: "Livre Feminino", maxKg: 62.0 },
        { name: "Médio (-68 kg)", limit: "Até 68,00 kg", desc: "Livre Feminino", maxKg: 68.0 },
        { name: "Pesado (-76 kg)", limit: "Até 76,00 kg", desc: "Livre Feminino", maxKg: 76.0 },
      ],
    },
    ranks: [
      { rankName: "Nível 1 - Iniciante", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 30, minMonthsRequired: 3, description: "Stance and Motion, penetração de pernas, Sprawl defensivo e rolamentos." },
      { rankName: "Nível 2 - Intermediário", beltColor: "#0052FF", orderIndex: 2, minClassesRequired: 60, minMonthsRequired: 6, description: "Double Leg, Single Leg, High Crotch e controle de punho (Wrist control)." },
      { rankName: "Nível 3 - Avançado", beltColor: "#DC2626", orderIndex: 3, minClassesRequired: 120, minMonthsRequired: 12, description: "Arremessos de tronco (Greco-Roman Throws), Suplex e defesa de passividade." },
      { rankName: "Nível 4 - Elite Olímpica", beltColor: "#000000", orderIndex: 4, minClassesRequired: 200, minMonthsRequired: 24, description: "Atletas de seleção, domínio de encostamento (Fall) e superioridade técnica." },
    ],
    scoring: [
      { points: "Touché / Fall (Vitória Instantânea)", action: "Encostamento das Omoplatas", desc: "Prender as duas espáduas do adversário contra o tapete por tempo suficiente para confirmação do árbitro encerra a luta na hora." },
      { points: "4 ou 5 Pontos", action: "Queda de Grande Amplitude", desc: "Arremessar o oponente tirando seus pés do chão e projetando-o em arco diretamente em posição de perigo." },
      { points: "2 Pontos", action: "Takedown Padrão", desc: "Derrubar o oponente levando-o ao tapete e assumindo o controle pelas costas." },
      { points: "1 Ponto", action: "Reversão ou Passividade", desc: "Escapar do controle por baixo e assumir a posição superior ou pontuar em zona passiva." },
    ],
    uniform: {
      title: "Singlet Oficial UWW",
      guidelines: [
        "Singlet de lycra elástica sem costuras ásperas (um atleta de Azul, outro de Vermelho).",
        "Sapatilhas de sola de borracha antiderrapante com cadarços cobertos ou presos.",
        "Protetor auricular flexível de wrestling (opcional).",
        "Lenço de tecido no peito para conter sangramento rápido.",
      ],
      allowedColors: "Azul e Vermelho Regulamentares",
      forbidden: ["Partes metálicas ou fivelas", "Sapatilhas de sola rígida ou com travas"],
    },
    fouls: [
      { title: "Torcer Dedos ou Golpes Articulares", severity: "grave", desc: "Proibido segurar menos de 4 dedos ou aplicar chaves de finalização no estilo wrestling olímpico." },
      { title: "Ataque às Pernas na Greco-Romana", severity: "desclassificacao", desc: "Na modalidade Greco-Romana, qualquer tentativa de segurar ou usar as pernas resulta em falta gravíssima." },
    ],
    calculateCategory: (params) => {
      const currentYear = 2026;
      const birthYear = new Date(params.birthDate).getFullYear();
      const age = currentYear - birthYear;

      let division = "Sênior (+20 anos)";
      let matchTime = "2 períodos de 3 minutos (30s descanso)";
      if (age < 15) {
        division = "U15 (Infantil UWW)";
        matchTime = "2 períodos de 2 minutos";
      } else if (age <= 17) {
        division = "U17 / Cadete (15 a 17 anos)";
        matchTime = "2 períodos de 2 minutos";
      } else if (age <= 20) {
        division = "U20 / Júnior (18 a 20 anos)";
        matchTime = "2 períodos de 3 minutos";
      }

      const weightList = params.gender === "Feminino" ? MARTIAL_ARTS_RULES_PROFILES["wrestling"].weights.feminino : MARTIAL_ARTS_RULES_PROFILES["wrestling"].weights.masculino;
      let matched = weightList[weightList.length - 1];
      for (const w of weightList) {
        if (w.maxKg && params.weightKg <= w.maxKg) {
          matched = w;
          break;
        }
      }

      const diff = matched.maxKg ? Number((matched.maxKg - params.weightKg).toFixed(2)) : null;

      return {
        division,
        weightCategory: matched.name,
        maxWeightLimit: matched.maxKg,
        limitDescription: matched.limit,
        differenceToLimit: diff,
        matchTime,
        notes: "Diferença de 10 pontos no Estilo Livre ou 8 pontos na Greco-Romana encerra a luta por Superioridade Técnica.",
      };
    },
  },

  "no-gi": {
    id: "no-gi",
    name: "No-Gi (Submission Grappling)",
    badge: "Padrão Oficial ADCC / IBJJF No-Gi",
    governingBody: "ADCC & Divisão No-Gi IBJJF",
    officialLinks: [
      { label: "ADCC World Federation", url: "https://adcombat.com" },
      { label: "Livro de Regras IBJJF No-Gi", url: "https://cbjj.com.br/books-videos" },
    ],
    headerDescription:
      "A luta agarrada moderna sem quimono focada em velocidade, wrestling explosivo e sistema moderno de chaves de perna (Leg Locks / Heel Hooks) sob as regras oficiais do ADCC.",
    combateTimeDescription: "ADCC: 10 minutos (15 minutos em finais). Primeiros 5 minutos sem contagem de pontos (somente finalizações); últimos 5 minutos com contagem de pontos.",
    weights: {
      masculino: [
        { name: "Até 65,9 kg (-66 kg)", limit: "Até 65,90 kg", desc: "ADCC World Div", maxKg: 65.9 },
        { name: "Até 76,9 kg (-77 kg)", limit: "Até 76,90 kg", desc: "ADCC World Div", maxKg: 76.9 },
        { name: "Até 87,9 kg (-88 kg)", limit: "Até 87,90 kg", desc: "ADCC World Div", maxKg: 87.9 },
        { name: "Até 98,9 kg (-99 kg)", limit: "Até 98,90 kg", desc: "ADCC World Div", maxKg: 98.9 },
        { name: "Acima de 99 kg (+99 kg)", limit: "Sem limite (> 99,00 kg)", desc: "ADCC World Div", maxKg: null },
      ],
      feminino: [
        { name: "Até 55 kg (-55 kg)", limit: "Até 55,00 kg", desc: "ADCC World Div", maxKg: 55.0 },
        { name: "Até 65 kg (-65 kg)", limit: "Até 65,00 kg", desc: "ADCC World Div", maxKg: 65.0 },
        { name: "Acima de 65 kg (+65 kg)", limit: "Sem limite (> 65,00 kg)", desc: "ADCC World Div", maxKg: null },
      ],
    },
    ranks: [
      { rankName: "Iniciante (White Rank)", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 40, minMonthsRequired: 4, description: "Wrestling básico, defesas de finalização e passagem de guarda aberta." },
      { rankName: "Intermediário (Blue Rank)", beltColor: "#0052FF", orderIndex: 2, minClassesRequired: 100, minMonthsRequired: 18, description: "Ataques de guilhotina, kimura traps e introdução ao controle de pernas (Ashi Garami)." },
      { rankName: "Avançado (Purple Rank)", beltColor: "#8A2BE2", orderIndex: 3, minClassesRequired: 140, minMonthsRequired: 18, description: "Heel hooks internos e externos, escapes dinâmicos e scrambles velozes." },
      { rankName: "Elite / Master (Black Rank)", beltColor: "#000000", orderIndex: 4, minClassesRequired: 250, minMonthsRequired: 36, description: "Atletas de torneios mundiais ADCC, wrestling refinado e transições sem atrito." },
    ],
    scoring: [
      { points: "4 Pontos", action: "Montada Limpa e Pegada de Costas", desc: "Estabilizar por 3 segundos com ambos os ganchos inseridos nas costas ou na montada completa." },
      { points: "3 Pontos", action: "Passagem de Guarda", desc: "Ultrapassar as pernas do adversário e controlar a posição superior sem recuperação de guarda." },
      { points: "2 Pontos", action: "Quedas e Raspagens", desc: "Levar o adversário ao solo a partir da luta em pé ou reverter a posição a partir da guarda." },
      { points: "-1 Ponto (Penalidade Negativa)", action: "Puxar para a Guarda com Pontos", desc: "Puxar para a guarda durante a etapa de pontos do ADCC resulta em dedução de 1 ponto no placar." },
    ],
    uniform: {
      title: "Uniforme Oficial de Submission Grappling",
      guidelines: [
        "Rashguard justa elástica de manga curta ou longa.",
        "Bermuda esportiva sem bolsos, zíperes, botões ou ilhoses metálicos.",
        "Permitido calça legging de compressão por baixo do calção.",
        "Unhas cortadas rentes e cabelos longos amarrados.",
      ],
      allowedColors: "Cores esportivas sem restrição rígida de monocromatismo",
      forbidden: ["Segurar na roupa ou bermuda do adversário", "Substâncias oleosas no corpo"],
    },
    fouls: [
      { title: "Segurar a Roupa (Gripping Shorts)", severity: "grave", desc: "Agarrar a bermuda ou rashguard do oponente acarreta penalidade imediata de perda de ponto." },
      { title: "Bater o Oponente (Slam fora de finalização)", severity: "grave", desc: "Slam só é permitido no ADCC para tentar escapar de finalizações travadas; fora disso acarreta DQ." },
    ],
    calculateCategory: (params) => {
      const currentYear = 2026;
      const birthYear = new Date(params.birthDate).getFullYear();
      const age = currentYear - birthYear;

      let division = "Adulto / Pro ADCC (18 a 35 anos)";
      let matchTime = "10 minutos (5 min sem pontos / 5 min com pontos)";
      if (age < 18) {
        division = "Juvenil No-Gi (até 17 anos)";
        matchTime = "5 minutos (chaves de calcanhar restritas)";
      } else if (age > 35) {
        division = `Master ADCC (+35 anos - ${age} anos)`;
        matchTime = "6 minutos";
      }

      const weightList = params.gender === "Feminino" ? MARTIAL_ARTS_RULES_PROFILES["no-gi"].weights.feminino : MARTIAL_ARTS_RULES_PROFILES["no-gi"].weights.masculino;
      let matched = weightList[weightList.length - 1];
      for (const w of weightList) {
        if (w.maxKg && params.weightKg <= w.maxKg) {
          matched = w;
          break;
        }
      }

      const diff = matched.maxKg ? Number((matched.maxKg - params.weightKg).toFixed(2)) : null;

      return {
        division,
        weightCategory: matched.name,
        maxWeightLimit: matched.maxKg,
        limitDescription: matched.limit,
        differenceToLimit: diff,
        matchTime,
        notes: "Pesagem oficial com tolerância zero vestindo o uniforme de luta (rashguard e bermuda).",
      };
    },
  },
};
