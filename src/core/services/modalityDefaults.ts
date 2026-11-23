export interface DefaultRank {
  rankName: string;
  beltColor: string;
  orderIndex: number;
  minClassesRequired: number;
  minMonthsRequired: number;
  maxStripes: number;
}

export interface DefaultModality {
  name: string;
  description: string;
  summary: string;
  focus: string[];
  benefits: string[];
  governingBody: string;
  uniformRules?: string;
  ranks: DefaultRank[];
}

export const DEFAULT_MODALITIES: Record<string, DefaultModality> = {
  "jiu-jitsu": {
    name: "Jiu-Jitsu Brasileiro (BJJ)",
    description: "Arte suave focada em luta de chão, alavancas, transições e finalizações com quimono.",
    summary:
      "O Jiu-Jitsu Brasileiro (BJJ) é uma arte marcial e sistema de defesa pessoal baseado na física, biomecânica e alavancas. Sua premissa fundamental permite que um indivíduo menor ou fisicamente menos favorecido consiga se defender e neutralizar um adversário mais forte e pesado por meio do controle posicional e estrangulamentos ou chaves articulares. O treinamento tradicional com quimono (Gi) estimula o raciocínio estratégico, paciência, antecipação e disciplina sob as normas oficiais da CBJJ / IBJJF.",
    focus: [
      "Defesa pessoal e gerenciamento de distância em combate real",
      "Fundamentos de quedas (judo / wrestling adaptado)",
      "Passagem e retenção de guarda",
      "Controle posicional e estabilização (montada, costas, 100kg)",
      "Finalizações técnicas com alavancas articulares e estrangulamentos",
    ],
    benefits: [
      "Alto gasto calórico e condicionamento cardiorrespiratório de elite",
      "Fortalecimento muscular funcional e flexibilidade articular",
      "Desenvolvimento de resiliência mental e controle emocional",
      "Comunidade acolhedora, respeito mútuo e disciplina pedagógica",
    ],
    governingBody: "CBJJ (Confederação Brasileira de Jiu-Jitsu) & IBJJF (International Brazilian Jiu-Jitsu Federation)",
    uniformRules: "Quimono (Gi) 100% algodão nas cores oficiais permitidas: Branco, Azul Royal ou Preto, com faixa oficial regulamentar.",
    ranks: [
      { rankName: "Faixa Branca", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 60, minMonthsRequired: 6, maxStripes: 4 },
      { rankName: "Faixa Azul", beltColor: "#0052FF", orderIndex: 2, minClassesRequired: 120, minMonthsRequired: 24, maxStripes: 4 },
      { rankName: "Faixa Roxa", beltColor: "#8A2BE2", orderIndex: 3, minClassesRequired: 150, minMonthsRequired: 18, maxStripes: 4 },
      { rankName: "Faixa Marrom", beltColor: "#8B4513", orderIndex: 4, minClassesRequired: 150, minMonthsRequired: 12, maxStripes: 4 },
      { rankName: "Faixa Preta", beltColor: "#000000", orderIndex: 5, minClassesRequired: 300, minMonthsRequired: 36, maxStripes: 6 },
    ],
  },
  "no-gi": {
    name: "No-Gi (Submission Grappling)",
    description: "Luta agarrada dinâmica sem quimono focada em velocidade, wrestling e chaves de perna.",
    summary:
      "O No-Gi (Submission Grappling) é a evolução moderna da luta agarrada sem o uso do quimono tradicional. Praticado com rashguard e bermuda de compressão, o combate ganha velocidade exponencial devido ao menor atrito e ausência de pegadas no tecido. A modalidade integra profundamente técnicas de Wrestling olímpico, Luta Livre esportiva e chaves de perna modernas (Leg Locks / Heel Hooks), sendo essencial tanto para atletas de Jiu-Jitsu competitivo quanto para praticantes de MMA.",
    focus: [
      "Wrestling de alta intensidade e domínio de quedas",
      "Controle por underhooks, head-control e pegadas de punho",
      "Sistema moderno de ataques e defesas de perna (Leg Locks)",
      "Transições explosivas, scrambles e contra-ataques velozes",
    ],
    benefits: [
      "Velocidade de reação e reflexos de combate apurados",
      "Condicionamento físico cardiovascular extremo",
      "Domínio técnico aplicável diretamente ao MMA e grappling esportivo",
    ],
    governingBody: "ADCC & Divisão No-Gi Oficial da IBJJF / CBJJ",
    uniformRules: "Rashguard justa de manga curta ou longa com bermuda esportiva sem bolsos ou zíperes.",
    ranks: [
      { rankName: "Iniciante (White Rank)", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 40, minMonthsRequired: 4, maxStripes: 4 },
      { rankName: "Intermediário (Blue Rank)", beltColor: "#0052FF", orderIndex: 2, minClassesRequired: 100, minMonthsRequired: 18, maxStripes: 4 },
      { rankName: "Avançado (Purple Rank)", beltColor: "#8A2BE2", orderIndex: 3, minClassesRequired: 140, minMonthsRequired: 18, maxStripes: 4 },
      { rankName: "Elite (Brown Rank)", beltColor: "#8B4513", orderIndex: 4, minClassesRequired: 160, minMonthsRequired: 12, maxStripes: 4 },
      { rankName: "Master (Black Rank)", beltColor: "#000000", orderIndex: 5, minClassesRequired: 250, minMonthsRequired: 36, maxStripes: 6 },
    ],
  },
  "kids": {
    name: "Jiu-Jitsu Kids & Juvenil",
    description: "Metodologia lúdica e disciplinar para crianças de 4 a 15 anos com sistema oficial de faixas infantis.",
    summary:
      "O programa Kids & Juvenil é especialmente estruturado para o desenvolvimento psicomotor, cognitivo e emocional de crianças e adolescentes. Utilizando jogos educativos e técnicas não violentas de controle corporal, os jovens atletas aprendem a lidar com frustrações, defender-se de situações de bullying sem agressividade desnecessária, e desenvolver respeito por professores, colegas e pais. Segue rigorosamente a tabela de idades e faixas da CBJJ (Cinza, Amarela, Laranja e Verde).",
    focus: [
      "Coordenação motora global, equilíbrio e agilidade",
      "Defesa pessoal anti-bullying e postura de autoconfiança",
      "Disciplina no tatame, respeito às regras e espírito esportivo",
      "Técnicas de amortecimento de quedas e mobilidade no solo",
    ],
    benefits: [
      "Aumento comprovado da concentração e rendimento escolar",
      "Socialização saudável e afastamento do excesso de telas",
      "Canalização positiva de energia e alívio de ansiedade infantil",
    ],
    governingBody: "Regulamento Infantojuvenil da CBJJ / IBJJF",
    uniformRules: "Quimono oficial nas cores Branco, Azul Royal ou Preto, com faixa infantil correspondente à faixa etária do atleta.",
    ranks: [
      { rankName: "Faixa Branca Kids", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 30, minMonthsRequired: 3, maxStripes: 4 },
      { rankName: "Faixa Cinza e Branca", beltColor: "#9CA3AF", orderIndex: 2, minClassesRequired: 40, minMonthsRequired: 4, maxStripes: 4 },
      { rankName: "Faixa Cinza", beltColor: "#6B7280", orderIndex: 3, minClassesRequired: 50, minMonthsRequired: 4, maxStripes: 4 },
      { rankName: "Faixa Cinza e Preta", beltColor: "#4B5563", orderIndex: 4, minClassesRequired: 50, minMonthsRequired: 4, maxStripes: 4 },
      { rankName: "Faixa Amarela e Branca", beltColor: "#FEF08A", orderIndex: 5, minClassesRequired: 60, minMonthsRequired: 6, maxStripes: 4 },
      { rankName: "Faixa Amarela", beltColor: "#EAB308", orderIndex: 6, minClassesRequired: 60, minMonthsRequired: 6, maxStripes: 4 },
      { rankName: "Faixa Laranja", beltColor: "#F97316", orderIndex: 7, minClassesRequired: 70, minMonthsRequired: 8, maxStripes: 4 },
      { rankName: "Faixa Verde", beltColor: "#22C55E", orderIndex: 8, minClassesRequired: 80, minMonthsRequired: 10, maxStripes: 4 },
    ],
  },
  "muay-thai": {
    name: "Muay Thai Tradicional",
    description: "Arte das oito armas: punhos, cotovelos, joelhos, canelas e clinch tailandês.",
    summary:
      "Originário da Tailândia, o Muay Thai é uma das artes marciais de trocação (striking) mais completas e contundentes do mundo. Conhecido como a 'Arte das Oito Armas', combina o uso eficiente de socos, cotoveladas cirúrgicas, joelhadas e chutes potentes com a tíbia, além de um rico arsenal de projeções a partir do clinch. As aulas combinam trabalho de aparadores (paos), saco de pancadas e drills técnicos que promovem condicionamento físico ímpar.",
    focus: [
      "Golpes traumáticos de pernas, joelhos, cotovelos e punhos",
      "Controle de clinch e desequilíbrios em curta distância",
      "Defesas com bloqueios de canela e esquivas de tronco",
      "Combinações rítmicas e explosivas de combate",
    ],
    benefits: [
      "Queima calórica intensa (até 800 kcal por treino)",
      "Fortalecimento da densidade óssea e musculatura de core e pernas",
      "Aumento expressivo do fôlego e potência aeróbica",
    ],
    governingBody: "CBKB & WMC (World Muaythai Council)",
    uniformRules: "Short tradicional de Muay Thai, bandagens elásticas de punho, luvas de boxe e caneleiras de proteção.",
    ranks: [
      { rankName: "Prajied Branco", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 30, minMonthsRequired: 3, maxStripes: 0 },
      { rankName: "Prajied Amarelo", beltColor: "#FFD700", orderIndex: 2, minClassesRequired: 40, minMonthsRequired: 4, maxStripes: 0 },
      { rankName: "Prajied Laranja", beltColor: "#FFA500", orderIndex: 3, minClassesRequired: 50, minMonthsRequired: 5, maxStripes: 0 },
      { rankName: "Prajied Verde", beltColor: "#008000", orderIndex: 4, minClassesRequired: 60, minMonthsRequired: 6, maxStripes: 0 },
      { rankName: "Prajied Azul", beltColor: "#0000FF", orderIndex: 5, minClassesRequired: 80, minMonthsRequired: 8, maxStripes: 0 },
      { rankName: "Prajied Vermelho", beltColor: "#FF0000", orderIndex: 6, minClassesRequired: 120, minMonthsRequired: 12, maxStripes: 0 },
      { rankName: "Prajied Preto (Kru)", beltColor: "#000000", orderIndex: 7, minClassesRequired: 200, minMonthsRequired: 24, maxStripes: 0 },
    ],
  },
  "judo": {
    name: "Judô Olímpico",
    description: "Caminho suave: máxima eficiência com o mínimo de esforço através de projeções e imobilizações.",
    summary:
      "Criado pelo mestre Jigoro Kano em 1882, o Judô é uma arte marcial japonesa tradicional e esporte olímpico fundamentado no princípio do 'Ju' (suavidade e cessão diante da força adversária). Focado em arremessos espetaculares (Nage-waza), desequilíbrios precisos (Kuzushi) e controle no solo (Katame-waza), ensina a utilizar o peso e a inércia do oponente contra ele mesmo, forjando caráter nobre, respeito e disciplina ética.",
    focus: [
      "Técnicas de projeção com quadril, braços e pernas (Seoi-nage, Osoto-gari)",
      "Fundamentos de desequilíbrio e pegadas no quimono (Kumi-kata)",
      "Imobilizações seguras no solo (Osaekomi-waza)",
      "Amortecimento seguro de quedas (Ukemi)",
    ],
    benefits: [
      "Equilíbrio postural, coordenação motora e agilidade extraordinários",
      "Força funcional nos membros superiores e estabilidade de tronco",
      "Filosofia de melhoria mútua (Jita Kyoei)",
    ],
    governingBody: "CBJ (Confederação Brasileira de Judô) & IJF (International Judo Federation)",
    uniformRules: "Judogi oficial branco ou azul aprovado pelas normas da FIJ.",
    ranks: [
      { rankName: "Faixa Branca (Mukyu)", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 30, minMonthsRequired: 3, maxStripes: 0 },
      { rankName: "Faixa Cinza", beltColor: "#808080", orderIndex: 2, minClassesRequired: 40, minMonthsRequired: 4, maxStripes: 0 },
      { rankName: "Faixa Azul", beltColor: "#0052FF", orderIndex: 3, minClassesRequired: 50, minMonthsRequired: 6, maxStripes: 0 },
      { rankName: "Faixa Amarela", beltColor: "#FFD700", orderIndex: 4, minClassesRequired: 60, minMonthsRequired: 6, maxStripes: 0 },
      { rankName: "Faixa Laranja", beltColor: "#FFA500", orderIndex: 5, minClassesRequired: 70, minMonthsRequired: 8, maxStripes: 0 },
      { rankName: "Faixa Verde", beltColor: "#008000", orderIndex: 6, minClassesRequired: 80, minMonthsRequired: 10, maxStripes: 0 },
      { rankName: "Faixa Roxa", beltColor: "#8A2BE2", orderIndex: 7, minClassesRequired: 100, minMonthsRequired: 12, maxStripes: 0 },
      { rankName: "Faixa Marrom", beltColor: "#8B4513", orderIndex: 8, minClassesRequired: 120, minMonthsRequired: 12, maxStripes: 0 },
      { rankName: "Faixa Preta (Shodan)", beltColor: "#000000", orderIndex: 9, minClassesRequired: 200, minMonthsRequired: 24, maxStripes: 5 },
    ],
  },
  "boxe": {
    name: "Boxe Tradicional",
    description: "Nobre arte: controle de distância, jogo de pernas, timing e golpes precisos com os punhos.",
    summary:
      "A Nobre Arte é um dos esportes de combate mais antigos e refinados da história humana. Baseado exclusivamente no uso dos punhos com luvas almofadadas, o Boxe exige maestria no controle milimétrico de distância, movimentação de pés (footwork), pêndulos defensivos, esquivas e combinações letais de jabs, diretos, cruzados e ganchos. Desenvolve reflexos fulminantes e capacidade de tomada de decisão sob pressão.",
    focus: [
      "Fundamentos de guarda fechada e deslocamentos angulares",
      "Socos em linha (Jab e Direto) e golpes circulares (Cruzados e Uppercuts)",
      "Pêndulos, esquivas rotativas e bloqueios de luva",
      "Combinações no saco pesado e trabalho tático de sparring",
    ],
    benefits: [
      "Coordenação óculo-manual de alto nível e reflexos rápidos",
      "Resistência muscular em ombros, dorsais e abdômen",
      "Alívio profundo do estresse e autoconfiança imediata",
    ],
    governingBody: "CBBoxe (Confederação Brasileira de Boxe) & IBA / Olympic Boxing",
    uniformRules: "Luvas de 12 a 16 oz, bandagens de 4 a 5 metros, protetor bucal e calçado leve com solado de aderência.",
    ranks: [
      { rankName: "Iniciante", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 30, minMonthsRequired: 3, maxStripes: 0 },
      { rankName: "Intermediário", beltColor: "#0052FF", orderIndex: 2, minClassesRequired: 60, minMonthsRequired: 6, maxStripes: 0 },
      { rankName: "Avançado", beltColor: "#FF0000", orderIndex: 3, minClassesRequired: 100, minMonthsRequired: 12, maxStripes: 0 },
      { rankName: "Competidor / Elite", beltColor: "#000000", orderIndex: 4, minClassesRequired: 180, minMonthsRequired: 18, maxStripes: 0 },
    ],
  },
  "karate": {
    name: "Karatê Tradicional",
    description: "Caminho das mãos vazias: golpes rápidos e secos, katas rigorosos e integridade moral.",
    summary:
      "Desenvolvido na ilha de Okinawa, o Karatê é uma arte marcial japonesa que transcende a luta corporal para se tornar um caminho de vida ('Do'). Caracterizado por posturas sólidas, golpes retilíneos e secos de socos (Tsuki), chutes contundentes (Geri) e bloqueios precisos (Uke), o treinamento alia o rigor formal das formas (Kata) à aplicação prática do combate com controle de impacto (Kumite), cultivando humildade, honra e autocontrole.",
    focus: [
      "Posturas fundamentais (Zenkutsu-dachi, Kiba-dachi)",
      "Execução e compreensão dos Katas tradicionais",
      "Kumite de velocidade e precisão com controle absoluto",
      "Kiai (projeção de energia e foco respiratório)",
    ],
    benefits: [
      "Postura corporal impecável, equilíbrio e força explosiva",
      "Foco e autodisciplina interior",
      "Tradição milenar de cortesia e honra marcial",
    ],
    governingBody: "CBK (Confederação Brasileira de Karatê) & WKF (World Karate Federation)",
    uniformRules: "Karategi tradicional branco com faixa graduada correspondente.",
    ranks: [
      { rankName: "Faixa Branca", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 30, minMonthsRequired: 3, maxStripes: 0 },
      { rankName: "Faixa Amarela", beltColor: "#FFD700", orderIndex: 2, minClassesRequired: 40, minMonthsRequired: 4, maxStripes: 0 },
      { rankName: "Faixa Vermelha", beltColor: "#FF0000", orderIndex: 3, minClassesRequired: 50, minMonthsRequired: 6, maxStripes: 0 },
      { rankName: "Faixa Laranja", beltColor: "#FFA500", orderIndex: 4, minClassesRequired: 60, minMonthsRequired: 6, maxStripes: 0 },
      { rankName: "Faixa Verde", beltColor: "#008000", orderIndex: 5, minClassesRequired: 70, minMonthsRequired: 8, maxStripes: 0 },
      { rankName: "Faixa Roxa", beltColor: "#8A2BE2", orderIndex: 6, minClassesRequired: 80, minMonthsRequired: 10, maxStripes: 0 },
      { rankName: "Faixa Marrom", beltColor: "#8B4513", orderIndex: 7, minClassesRequired: 120, minMonthsRequired: 12, maxStripes: 0 },
      { rankName: "Faixa Preta (1º Dan)", beltColor: "#000000", orderIndex: 8, minClassesRequired: 200, minMonthsRequired: 24, maxStripes: 5 },
    ],
  },
  "mma": {
    name: "MMA (Mixed Martial Arts)",
    description: "Artes marciais mistas: integração fluida de striking, wrestling na grade e grappling no solo.",
    summary:
      "As Artes Marciais Mistas (MMA) representam a convergência e evolução dos esportes de combate no século XXI. Ao combinar as armas mais eficazes da luta em pé (Muay Thai e Boxe), do controle de quedas e grade (Wrestling e Judô) e da finalização no chão (Jiu-Jitsu e Luta Livre), o atleta de MMA treina para ser completo em todas as distâncias de um combate real, desenvolvendo a máxima capacidade de adaptação tática.",
    focus: [
      "Transições dinâmicas entre trocação e tentativas de queda",
      "Wrestling de grade (Cage work e quedas contra a parede)",
      "Ground and pound técnico com controle e finalizações",
      "Adaptação de Jiu-Jitsu sem quimono sob regras esportivas unificadas",
    ],
    benefits: [
      "Capacidade atlética total: força, potência, flexibilidade e resistência",
      "Eficácia máxima e comprovada em cenários reais de defesa pessoal",
      "Pensamento estratégico sob estresse fisiológico elevado",
    ],
    governingBody: "CABMMA (Comissão Atlética Brasileira de MMA) & IMMAF",
    uniformRules: "Luvas de 4 a 7 oz com dedos livres, short de compressão ou bermuda esportiva reforçada e protetor bucal.",
    ranks: [
      { rankName: "Nível 1 - Básico", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 40, minMonthsRequired: 4, maxStripes: 0 },
      { rankName: "Nível 2 - Transição", beltColor: "#0052FF", orderIndex: 2, minClassesRequired: 80, minMonthsRequired: 8, maxStripes: 0 },
      { rankName: "Nível 3 - Avançado", beltColor: "#8B4513", orderIndex: 3, minClassesRequired: 120, minMonthsRequired: 12, maxStripes: 0 },
      { rankName: "Nível 4 - Profissional", beltColor: "#000000", orderIndex: 4, minClassesRequired: 200, minMonthsRequired: 24, maxStripes: 0 },
    ],
  },
  "taekwondo": {
    name: "Taekwondo Olímpico (WT)",
    description: "Caminho dos pés e das mãos: velocidade sobre-humana de chutes giratórios, pontuação eletrônica e agilidade.",
    summary:
      "Originário da Coreia, o Taekwondo é uma arte marcial milenar e esporte olímpico célebre pela plasticidade, altura e velocidade estonteante de seus chutes (Chagi). Focado no desenvolvimento da flexibilidade extrema, controle corporal aéreo e precisão cirúrgica de impacto, o Taekwondo integra o treinamento de combate com coletes e capacetes eletrônicos (Kyorugi), formas tradicionais coreanas (Poomsae) e os cinco princípios fundamentais: Cortesia, Integridade, Perseverança, Autocontrole e Espírito Indomável.",
    focus: [
      "Chutes aéreos, giratórios e saltados de alta velocidade (Bandall, Dollyo, Mondollyo)",
      "Deslocamentos ágeis de combate (Step work) e esquivas de tronco",
      "Execução dos Poomsae tradicionais (Taegeuk) com disciplina respiratória",
      "Kyorugi competitivo com sensores eletrônicos de impacto",
    ],
    benefits: [
      "Flexibilidade e amplitude articular dos membros inferiores em nível de elite",
      "Coordenação motora dinâmica, reflexos e equilíbrio estático e aéreo",
      "Valores morais orientais, respeito inegociável a mestres e disciplina rigorosa",
    ],
    governingBody: "CBTKD (Confederação Brasileira de Taekwondo) & World Taekwondo (WT / COI)",
    uniformRules: "Dobok branco tradicional com gola preta para faixas pretas e gola branca/vermelha para menores (Poom). Protetor bucal, caneleira e protetor de antebraço.",
    ranks: [
      { rankName: "Faixa Branca (10º Gub)", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 30, minMonthsRequired: 3, maxStripes: 0 },
      { rankName: "Faixa Amarela (8º Gub)", beltColor: "#FFD700", orderIndex: 2, minClassesRequired: 40, minMonthsRequired: 4, maxStripes: 0 },
      { rankName: "Faixa Verde (6º Gub)", beltColor: "#008000", orderIndex: 3, minClassesRequired: 50, minMonthsRequired: 5, maxStripes: 0 },
      { rankName: "Faixa Azul (4º Gub)", beltColor: "#0052FF", orderIndex: 4, minClassesRequired: 60, minMonthsRequired: 6, maxStripes: 0 },
      { rankName: "Faixa Vermelha (2º Gub)", beltColor: "#FF0000", orderIndex: 5, minClassesRequired: 80, minMonthsRequired: 8, maxStripes: 0 },
      { rankName: "Faixa Vermelha e Preta (1º Gub)", beltColor: "#7F1D1D", orderIndex: 6, minClassesRequired: 90, minMonthsRequired: 9, maxStripes: 0 },
      { rankName: "Faixa Preta (1º Dan)", beltColor: "#000000", orderIndex: 7, minClassesRequired: 200, minMonthsRequired: 24, maxStripes: 9 },
    ],
  },
  "kickboxing": {
    name: "Kickboxing (K-1 & Low Kicks)",
    description: "Trocação dinâmica e veloz: integração letal de socos do boxe ocidental com chutes circulares de canela.",
    summary:
      "O Kickboxing nasceu da fusão perfeita entre a técnica de mãos refinada do Boxe inglês e o poder avassalador dos chutes do Karatê e Muay Thai. Desenvolvido para o combate em pé em ringues e tatames, caracteriza-se por combinações rítmicas de alta intensidade, alternando golpes nos três níveis (cabeça, tronco e pernas/Low Kicks). A modalidade abrange desde o Point Fighting e Light Contact até o Full Contact e o renomado estilo K-1 Rules.",
    focus: [
      "Combinações velozes de socos em linha e chutes de canela contundentes",
      "Low Kicks internos e externos com corte de base e timing",
      "Defesas de antebraço, pêndulos e bloqueios com canela",
      "Trabalho de condicionamento funcional em saco de pancadas e manoplas",
    ],
    benefits: [
      "Gasto calórico intenso (até 900 kcal/hora) e queima acelerada de gordura",
      "Tonificação muscular de membros superiores, inferiores e abdômen",
      "Aumento formidável do poder aeróbico e agilidade de reação",
    ],
    governingBody: "CBKB (Confederação Brasileira de Kickboxing) & WAKO (World Association of Kickboxing Organizations)",
    uniformRules: "Calça comprida de Kickboxing ou bermuda oficial WAKO/K-1, camisa dry-fit, luvas de 10 a 16 oz, caneleira e protetor bucal.",
    ranks: [
      { rankName: "Faixa Branca", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 30, minMonthsRequired: 3, maxStripes: 0 },
      { rankName: "Faixa Amarela", beltColor: "#FFD700", orderIndex: 2, minClassesRequired: 40, minMonthsRequired: 4, maxStripes: 0 },
      { rankName: "Faixa Laranja", beltColor: "#FFA500", orderIndex: 3, minClassesRequired: 50, minMonthsRequired: 5, maxStripes: 0 },
      { rankName: "Faixa Verde", beltColor: "#008000", orderIndex: 4, minClassesRequired: 60, minMonthsRequired: 6, maxStripes: 0 },
      { rankName: "Faixa Azul", beltColor: "#0052FF", orderIndex: 5, minClassesRequired: 80, minMonthsRequired: 8, maxStripes: 0 },
      { rankName: "Faixa Marrom", beltColor: "#8B4513", orderIndex: 6, minClassesRequired: 120, minMonthsRequired: 12, maxStripes: 0 },
      { rankName: "Faixa Preta (1º Dan)", beltColor: "#000000", orderIndex: 7, minClassesRequired: 200, minMonthsRequired: 24, maxStripes: 6 },
    ],
  },
  "wrestling": {
    name: "Wrestling (Luta Olímpica)",
    description: "A arte original do combate corpo a corpo: domínio absoluto de quedas, takedowns, postura e controle físico.",
    summary:
      "Presente desde a Grécia Antiga nos Jogos Olímpicos originais, a Luta Olímpica (Wrestling) é a base de todo esporte de combate moderno. Subdividida em Estilo Livre (onde são permitidos ataques às pernas) e Greco-Romana (exclusiva para ataques da cintura para cima), ensina a impor domínio físico e gravitacional através de takedowns explosivos (Double Leg, Single Leg, Suplex), controle cervical e imobilização de costas no tapete (encostamento/touché).",
    focus: [
      "Postura baixa blindada (Stance and Motion) e proteção de pernas",
      "Takedowns rápidos: Double Leg, Single Leg e High Crotch",
      "Arremessos de tronco e amplitude (Greco-Roman Throws)",
      "Defesa de quedas por Sprawl agressivo e contragolpes no solo",
    ],
    benefits: [
      "Potência muscular inigualável de pernas, glúteos, eretores da espinha e pescoço",
      "Capacidade anaeróbica e resistência ao cansaço de nível olímpico",
      "Fundamento indispensável para atletas que desejam brilhar no MMA e No-Gi",
    ],
    governingBody: "CBW (Confederação Brasileira de Wrestling) & United World Wrestling (UWW / COI)",
    uniformRules: "Singlet elástico oficial (azul ou vermelho), sapatilhas aderentes de sola de borracha para tapete de wrestling e protetor de orelhas opcional.",
    ranks: [
      { rankName: "Iniciante (Nível 1)", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 30, minMonthsRequired: 3, maxStripes: 0 },
      { rankName: "Intermediário (Nível 2)", beltColor: "#0052FF", orderIndex: 2, minClassesRequired: 60, minMonthsRequired: 6, maxStripes: 0 },
      { rankName: "Avançado (Nível 3)", beltColor: "#FF0000", orderIndex: 3, minClassesRequired: 120, minMonthsRequired: 12, maxStripes: 0 },
      { rankName: "Atleta de Competição / Elite", beltColor: "#000000", orderIndex: 4, minClassesRequired: 200, minMonthsRequired: 24, maxStripes: 0 },
    ],
  },
  "capoeira": {
    name: "Capoeira Tradicional (Regional & Angola)",
    description: "Arte, luta, música e patrimônio cultural: ginga contínua, golpes circulares imprevisíveis e jogo de roda.",
    summary:
      "Patrimônio Cultural Imaterial da Humanidade pela UNESCO, a Capoeira é uma expressão marcial genuinamente afro-brasileira desenvolvida como ferramenta de libertação e resistência pelos povos escravizados. Une combate contundente, acrobacias no solo e aéreas, musicalidade rítmica de berimbaus e atabaques e a tradicional 'Ginga'. Seus golpes giratórios (Armadas, Meias-Luas, Queixadas) e rasteiras furtivas usam a gravidade e o engano como forças letais.",
    focus: [
      "Ginga fluida, esquivas baixas (Cocorinha, Negativa, Esquiva Baixa)",
      "Golpes de perna circulares e cabeçadas (Meia-lua de compasso, Benção, Martelo)",
      "Floreios acrobáticos corporais (Au, Macaco, Bananeira) e domínio de espaço",
      "Musicalidade, canto tradicional, palmas e respeito à energia da Roda",
    ],
    benefits: [
      "Mobilidade articular de quadris, coluna vertebral e ombros extraordinária",
      "Ritmo musical apurado, reflexos periféricos e agilidade espacial tridimensional",
      "Conexão histórica profunda com a ancestralidade e cultura brasileira",
    ],
    governingBody: "CBC (Confederação Brasileira de Capoeira) & Grupos e Federações Tradicionais",
    uniformRules: "Abadá branco tradicional com o cordel graduado amarrado na cintura e camiseta do grupo ou evento oficial.",
    ranks: [
      { rankName: "Cordel Cru (Iniciante)", beltColor: "#F3F4F6", orderIndex: 1, minClassesRequired: 30, minMonthsRequired: 3, maxStripes: 0 },
      { rankName: "Cordel Amarelo", beltColor: "#FFD700", orderIndex: 2, minClassesRequired: 50, minMonthsRequired: 6, maxStripes: 0 },
      { rankName: "Cordel Laranja", beltColor: "#FFA500", orderIndex: 3, minClassesRequired: 60, minMonthsRequired: 8, maxStripes: 0 },
      { rankName: "Cordel Azul (Graduado)", beltColor: "#0052FF", orderIndex: 4, minClassesRequired: 90, minMonthsRequired: 12, maxStripes: 0 },
      { rankName: "Cordel Verde (Instrutor)", beltColor: "#008000", orderIndex: 5, minClassesRequired: 120, minMonthsRequired: 18, maxStripes: 0 },
      { rankName: "Cordel Roxo (Professor)", beltColor: "#8A2BE2", orderIndex: 6, minClassesRequired: 160, minMonthsRequired: 24, maxStripes: 0 },
      { rankName: "Cordel Marrom (Contra-Mestre)", beltColor: "#8B4513", orderIndex: 7, minClassesRequired: 200, minMonthsRequired: 36, maxStripes: 0 },
      { rankName: "Cordel Vermelho (Mestre)", beltColor: "#FF0000", orderIndex: 8, minClassesRequired: 300, minMonthsRequired: 48, maxStripes: 0 },
    ],
  },
  "kung-fu": {
    name: "Kung Fu / Wushu Tradicional & Sanda",
    description: "Caminho da sabedoria milenar: formas animais, armas tradicionais e combate de contato chinês (Sanda).",
    summary:
      "Com milhares de anos de história na China, o Kung Fu (Gongfu / Wushu) é a mãe de incontáveis sistemas marciais asiáticos. Compreende estilos internos focados em energia e respiração (como Tai Chi Chuan) e estilos externos rápidos inspirados na natureza e nos animais (Tigre, Garça, Serpente, Leopardo e Louva-a-Deus). Sua vertente moderna de combate, o Sanda (Boxe Chinês), mescla trocação pesada com projeções dinâmicas de perna e quedas aceleradas.",
    focus: [
      "Taolu (Formas coreografadas com rigor muscular, equilíbrio e elegância)",
      "Sanda (Combate esportivo de chutes, socos e projeções com pegada de perna)",
      "Treinamento com armas clássicas (Bastão, Sabre, Espada, Lança)",
      "Filosofia taoísta, equilíbrio do Yin-Yang e condicionamento de ferro",
    ],
    benefits: [
      "Flexibilidade espetacular, harmonia postural e controle neuromuscular fino",
      "Fortalecimento dos tendões, ligamentos e densidade óssea",
      "Serenidade mental, paciência e autodomínio contra a impulsividade",
    ],
    governingBody: "CBKW (Confederação Brasileira de Kungfu Wushu) & International Wushu Federation (IWUF)",
    uniformRules: "Traje chinês tradicional de seda ou algodão (Yifu) com faixa na cintura ou uniforme de Sanda com calção e regata.",
    ranks: [
      { rankName: "Faixa Branca", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 30, minMonthsRequired: 3, maxStripes: 0 },
      { rankName: "Faixa Amarela", beltColor: "#FFD700", orderIndex: 2, minClassesRequired: 40, minMonthsRequired: 4, maxStripes: 0 },
      { rankName: "Faixa Laranja", beltColor: "#FFA500", orderIndex: 3, minClassesRequired: 50, minMonthsRequired: 6, maxStripes: 0 },
      { rankName: "Faixa Verde", beltColor: "#008000", orderIndex: 4, minClassesRequired: 60, minMonthsRequired: 6, maxStripes: 0 },
      { rankName: "Faixa Azul", beltColor: "#0052FF", orderIndex: 5, minClassesRequired: 80, minMonthsRequired: 8, maxStripes: 0 },
      { rankName: "Faixa Vermelha", beltColor: "#FF0000", orderIndex: 6, minClassesRequired: 100, minMonthsRequired: 12, maxStripes: 0 },
      { rankName: "Faixa Marrom", beltColor: "#8B4513", orderIndex: 7, minClassesRequired: 130, minMonthsRequired: 12, maxStripes: 0 },
      { rankName: "Faixa Preta (1º Toan)", beltColor: "#000000", orderIndex: 8, minClassesRequired: 220, minMonthsRequired: 24, maxStripes: 5 },
    ],
  },
  "luta-livre": {
    name: "Luta Livre Esportiva Brasileira",
    description: "Grappling brasileiro tradicional sem quimono: agressividade técnica, torções cervicais e chaves de perna.",
    summary:
      "Criada no Rio de Janeiro na década de 1920 por Euclydes Hatem (o lendário Mestre Tatu), a Luta Livre Esportiva é um sistema brasileiro de combate puro de solo e quedas, sem quimono. Com raízes no Catch Wrestling britânico, foca na busca incessante pela finalização rápida e dominante, empregando posições de pressão implacável, estrangulamentos inovadores (como a Guilhotina e o Anaconda Choke) e um pioneiro repertório de ataques de perna e cervical.",
    focus: [
      "Quedas com ênfase em controle rápido de tronco e pescoço",
      "Guilhotinas e estrangulamentos frontais de alta pressão",
      "Chaves de perna, calcanhar e joelho (Heel hooks, Kneebars, Straight Footlocks)",
      "Controle dinâmico por cima com pesada pressão corporal",
    ],
    benefits: [
      "Explosão muscular e resistência cardiovascular absurda",
      "Mentalidade ofensiva e instinto afiado de finalização",
      "Transição imediata para o MMA profissional",
    ],
    governingBody: "CBLLE (Confederação Brasileira de Luta Livre Esportiva)",
    uniformRules: "Bermuda esportiva resistente e camisa ou rashguard de compressão.",
    ranks: [
      { rankName: "Faixa Branca", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 30, minMonthsRequired: 3, maxStripes: 0 },
      { rankName: "Faixa Amarela", beltColor: "#FFD700", orderIndex: 2, minClassesRequired: 40, minMonthsRequired: 4, maxStripes: 0 },
      { rankName: "Faixa Laranja", beltColor: "#FFA500", orderIndex: 3, minClassesRequired: 50, minMonthsRequired: 6, maxStripes: 0 },
      { rankName: "Faixa Azul", beltColor: "#0052FF", orderIndex: 4, minClassesRequired: 70, minMonthsRequired: 12, maxStripes: 0 },
      { rankName: "Faixa Roxa", beltColor: "#8A2BE2", orderIndex: 5, minClassesRequired: 100, minMonthsRequired: 18, maxStripes: 0 },
      { rankName: "Faixa Marrom", beltColor: "#8B4513", orderIndex: 6, minClassesRequired: 130, minMonthsRequired: 12, maxStripes: 0 },
      { rankName: "Faixa Preta", beltColor: "#000000", orderIndex: 7, minClassesRequired: 220, minMonthsRequired: 24, maxStripes: 5 },
    ],
  },
  "krav-maga": {
    name: "Krav Maga & Defesa Pessoal Tática",
    description: "Sobrevivência real: respostas instintivas e diretas contra agressões, armas e múltiplos oponentes.",
    summary:
      "Desenvolvido por Imi Lichtenfeld para as Forças de Defesa de Israel (IDF), o Krav Maga não é um esporte de ringue com árbitro, mas sim um sistema prático e pragmático de sobrevivência urbana. Seu princípio central baseia-se em neutralizar a ameaça o mais rápido possível e sair da zona de perigo em segurança. Emprega ataques a pontos vitais sensíveis (olhos, garganta, virilha), desarmes de facas e armas de fogo e defesa contra agressões em ambientes confinados.",
    focus: [
      "Defesas instintivas simultâneas a contra-ataques contundentes (Retzvut)",
      "Desarmes e defesas contra ameaças com facas, bastões e armas de fogo",
      "Táticas de evasão, consciência situacional e combate em espaços restritos",
      "Gerenciamento de estresse sob adrenalina extrema e cenários hostis",
    ],
    benefits: [
      "Autodefesa de eficácia comprovada no mundo real para homens e mulheres",
      "Desenvolvimento de atenção situacional e redução de vulnerabilidade cotidiana",
      "Condicionamento físico funcional voltado à resposta imediata",
    ],
    governingBody: "Federações Oficiais de Krav Maga e Associações Internacionais",
    uniformRules: "Calça preta tática ou dojo, camiseta oficial da federação/escola e protetor genital.",
    ranks: [
      { rankName: "Faixa Amarela (Iniciante)", beltColor: "#FFD700", orderIndex: 1, minClassesRequired: 30, minMonthsRequired: 4, maxStripes: 0 },
      { rankName: "Faixa Laranja", beltColor: "#FFA500", orderIndex: 2, minClassesRequired: 50, minMonthsRequired: 6, maxStripes: 0 },
      { rankName: "Faixa Verde", beltColor: "#008000", orderIndex: 3, minClassesRequired: 70, minMonthsRequired: 8, maxStripes: 0 },
      { rankName: "Faixa Azul", beltColor: "#0052FF", orderIndex: 4, minClassesRequired: 100, minMonthsRequired: 12, maxStripes: 0 },
      { rankName: "Faixa Marrom", beltColor: "#8B4513", orderIndex: 5, minClassesRequired: 140, minMonthsRequired: 18, maxStripes: 0 },
      { rankName: "Faixa Preta (Instrutor)", beltColor: "#000000", orderIndex: 6, minClassesRequired: 220, minMonthsRequired: 24, maxStripes: 5 },
    ],
  },
  "aikido": {
    name: "Aikido Tradicional (Aikikai)",
    description: "Harmonia da energia vital: torções articulares suaves, projeções circulares e neutralização da agressividade.",
    summary:
      "Fundado por Morihei Ueshiba (O-Sensei) no Japão, o Aikido é a arte de harmonizar a energia em movimento. Sem foco em competição esportiva, ensina a fundir-se ao fluxo de força do atacante, redirecionando o vetor da agressão por meio de movimentos circulares graciosos, desequilíbrios sutis e chaves de punho e braço (Ikkyo, Nikyo, Kotegaeshi). Desenvolve calma interior imperturbável, postura elegante e resolução pacífica de conflitos.",
    focus: [
      "Redirecionamento circular de ataques retilíneos (Irimi e Tenkan)",
      "Imobilizações e torções de punho e articulações (Kansetsu-waza)",
      "Ukemi refinado (Rolamentos suaves e quedas sem qualquer impacto traumático)",
      "Treinamento com Bokken (espada de madeira) e Jo (bastão curto)",
    ],
    benefits: [
      "Serenidade mental, equilíbrio emocional e alívio do estresse",
      "Fluidez de movimento, flexibilidade articular profunda e postura ereta",
      "Filosofia de não-violência e respeito absoluto à integridade do próximo",
    ],
    governingBody: "Confederação Brasileira de Aikido (CBA) & Aikikai Foundation (Tóquio)",
    uniformRules: "Keikogi tradicional branco e Hakama (saia-calça tradicional preta ou azul marinho para faixas pretas e avançados).",
    ranks: [
      { rankName: "6º Kyu (Branca)", beltColor: "#FFFFFF", orderIndex: 1, minClassesRequired: 30, minMonthsRequired: 3, maxStripes: 0 },
      { rankName: "5º Kyu (Amarela)", beltColor: "#FFD700", orderIndex: 2, minClassesRequired: 40, minMonthsRequired: 4, maxStripes: 0 },
      { rankName: "4º Kyu (Roxa)", beltColor: "#8A2BE2", orderIndex: 3, minClassesRequired: 50, minMonthsRequired: 5, maxStripes: 0 },
      { rankName: "3º Kyu (Verde)", beltColor: "#008000", orderIndex: 4, minClassesRequired: 60, minMonthsRequired: 6, maxStripes: 0 },
      { rankName: "2º Kyu (Azul)", beltColor: "#0052FF", orderIndex: 5, minClassesRequired: 70, minMonthsRequired: 8, maxStripes: 0 },
      { rankName: "1º Kyu (Marrom)", beltColor: "#8B4513", orderIndex: 6, minClassesRequired: 100, minMonthsRequired: 10, maxStripes: 0 },
      { rankName: "Shodan (Faixa Preta 1º Dan)", beltColor: "#000000", orderIndex: 7, minClassesRequired: 200, minMonthsRequired: 24, maxStripes: 6 },
    ],
  },
};
