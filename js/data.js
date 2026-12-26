export const WORLDS = {
  gotico: {
    name: 'Terror Gótico',
    blurb: 'Névoa, ruínas, segredos de família e coisas que não deveriam estar vivas.',
    prompt: 'Tom: opressivo, melancólico, de suspense lento. Vocabulário: rebuscado e sensorial (velas, pedra úmida, sinos, veludo apodrecido). Atmosfera: decadência, culpa, segredos, o sobrenatural sugerido antes de revelado. Perigos: maldições, mortos inquietos, nobres predadores, cultos, a perda da sanidade.',
  },
  medieval: {
    name: 'Fantasia Medieval',
    blurb: 'Reinos em guerra, estradas perigosas, juramentos e feras antigas.',
    prompt: 'Tom: aventura épica com os pés no chão. Vocabulário: feudal europeu (estalagem, suserano, juramento, ferreiro). Atmosfera: estradas enlameadas, vilas, castelos, ruínas de impérios. Perigos: bandidos, feras, intrigas nobres, guerra, feitiçaria temida.',
  },
  japao: {
    name: 'Japão Feudal',
    blurb: 'Honra, lâminas, santuários e yokai à beira da estrada.',
    prompt: 'Tom: contido, contemplativo, com violência súbita. Vocabulário: japonês feudal com moderação (ronin, daimyo, torii, sake). Atmosfera: estações do ano, arrozais, templos, etiqueta e honra. Perigos: samurais, clãs rivais, bandidos, yokai, oni, a desonra.',
  },
  cyberpunk: {
    name: 'Distópico / Cyberpunk',
    blurb: 'Néon, megacorporações e corpos pela metade de metal.',
    prompt: 'Tom: noir, cínico, urgente. Vocabulário: gíria urbana e tecnológica (implante, netrunner, corpo, drone). Atmosfera: chuva ácida, néon, favelas verticais, vigilância total. Perigos: segurança corporativa, gangues, IAs, dívidas, traições.',
  },
  magico: {
    name: 'Reinos Mágicos',
    blurb: 'Ilhas flutuantes, pactos feéricos e magia que tem vontade própria.',
    prompt: 'Tom: maravilhamento com perigo real. Vocabulário: lírico e luminoso. Atmosfera: florestas conscientes, cidades arcanas, criaturas fantásticas, leis mágicas. Perigos: pactos enganosos, magia instável, entidades antigas, fendas entre planos.',
  },
  posapocalipse: {
    name: 'Pós-Apocalíptico',
    blurb: 'O mundo acabou; o que sobrou é escasso e disputado.',
    prompt: 'Tom: áspero, seco, de sobrevivência, com raros momentos de esperança. Vocabulário: direto, de sucata e racionamento. Atmosfera: cidades engolidas, poeira, silêncio, comunidades frágeis. Perigos: fome, sede, saqueadores, mutações, zonas contaminadas.',
  },
  custom: { name: 'Mundo customizado', blurb: 'Descreva o seu próprio cenário.', prompt: '' },
};

export const REALMS = {
  deva: { name: 'Deva', tag: 'Totalmente defensivo', desc: 'Barreiras espirituais, serenidade absoluta, anulação e redirecionamento de impactos.' },
  asura: { name: 'Asura', tag: 'Ofensivo', desc: 'Fúria marcial, ataques implacáveis, quebra de defesas e alta pressão ofensiva.' },
  humano: { name: 'Humano', tag: 'Equilibrado', desc: 'Versatilidade, clareza mental, adaptação tática e domínio técnico.' },
  animal: { name: 'Animal / Tiryag', tag: 'Instinto e mobilidade', desc: 'Reflexos predatórios, velocidade explosiva, leitura do terreno e perseguição.' },
  preta: { name: 'Fantasma Faminto / Preta', tag: 'Dreno e controle', desc: 'Absorção de energia e fôlego, enfraquecimento e imobilização do oponente.' },
  naraka: { name: 'Infernal / Naraka', tag: 'Alto risco', desc: 'Poder destrutivo extremo baseado em punição e dor, que sempre cobra um preço do próprio personagem.' },
};

export const SHEET_FIELDS = [
  ['nome', 'Nome'], ['conceito', 'Conceito'], ['aparencia', 'Aparência'],
  ['personalidade', 'Personalidade'], ['historico', 'Histórico'], ['objetivos', 'Objetivos'],
  ['vinculos', 'Vínculos'], ['itens', 'Itens / Equipamentos simbólicos'], ['notas', 'Notas'],
];

// Personalidade, histórico e objetivos são provisórios: edite à vontade.
export const PRESET_SHEET = {
  nome: 'Leo, conhecido como o Andarilho Misterioso',
  conceito: 'Andarilho errante que luta canalizando o poder dos 6 Reinos do Budismo (Samsara).',
  aparencia: 'Estatura mediana (1,72 m), pele morena, cabelos pretos curtos e espetados, olhos pretos, estreitos e afiados, corpo magro e forte. Roupa escura e simples, de gola alta, sem armas. Carrega um rosário de contas escuras, com seis contas maiores, uma para cada Reino.',
  personalidade: 'Reservado, observador, compassivo sem ser ingênuo.',
  historico: 'Caminha há anos entre terras, carregando algo que ainda não conseguiu expiar.',
  objetivos: 'Compreender o ciclo do Samsara e o próprio lugar nele.',
  vinculos: '',
  itens: 'Rosário das seis contas, roupas simples. Não carrega armas.',
  notas: '',
};

export const emptySheet = () => Object.fromEntries(SHEET_FIELDS.map(([k]) => [k, '']));
