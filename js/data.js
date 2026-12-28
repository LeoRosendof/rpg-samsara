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
  reidemonio: {
    name: 'Depois do Rei Demônio',
    blurb: 'A guerra acabou há muito tempo. O que ficou foram as estradas, as lembranças e o que não morreu.',
    prompt: `História: há 80 anos, quatro heróis atravessaram o mundo e derrotaram o Rei Demônio Vharzul em seu castelo no extremo norte, encerrando quase um século de guerra. Hoje os heróis são estátuas em praças, canções erradas em tavernas e, para alguns velhos, memória de infância.

Mundo hoje: paz frágil, vilas reconstruídas, ruínas cobertas de musgo e flores. A magia é estudada como ofício, com feitiços grandiosos e outros pequenos (como um que só limpa ferrugem). O Norte continua perigoso, e dizem que além dele há um lugar onde é possível falar com os mortos. Humanos vivem pouco, elfos vivem séculos, e isso pesa em toda amizade.

Apóstolos remanescentes (sete serviam Vharzul; alguns caíram, outros desapareceram):
- Seraphe, a Mentirosa: compara o próprio poder com o de quem a enfrenta e escraviza quem tiver menos poder que ela, tomando a vontade da pessoa e transformando-a em serva. Seu exército é feito de quem ela subjugou. Antes de usar isso no personagem do jogador, deixe o perigo perceptível.
- Gorm, o Paciente: selado numa montanha, e o selo está enfraquecendo.
- Ilvane, a Colecionadora: guarda magias roubadas de magos mortos.
- O Sem-Nome: ninguém lembra dele, porque ele apaga a lembrança.
Demônios falam como pessoas, mas usam as palavras como isca e não sentem remorso.

Tom: calmo, melancólico e caloroso. Viagens longas, pequenas tarefas pelo caminho, passagem do tempo e saudade; combates raros, mas intensos. Uma conversa à beira da fogueira vale tanto quanto uma batalha.

Diretrizes: use apenas personagens e nomes originais, nunca os de obras existentes. Revele os Apóstolos aos poucos. A ligação do personagem do jogador com essa história não está definida: deixe que surja em jogo, sem inventar o passado dele.`,
  },
  // Fora do menu; mantido para campanhas já criadas.
  japao: { name: 'Japão Feudal', hidden: true, blurb: '', prompt: '' },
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
