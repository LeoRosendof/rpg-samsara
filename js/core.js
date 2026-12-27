// Lógica pura (sem DOM), testável com Node.
import { REALMS, SHEET_FIELDS, WORLDS, emptySheet } from './data.js';

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function newCampaign({ name, worldId, worldPrompt, sheet, usesRealms }) {
  const now = Date.now();
  return {
    id: uid(), name, worldId, worldPrompt, sheet: { ...emptySheet(), ...sheet },
    usesRealms, realm: usesRealms ? 'humano' : '',
    memory: { summary: '', facts: '', npcs: '' }, summarized: 0,
    messages: [], avatars: {}, createdAt: now, updatedAt: now,
  };
}

export function systemPrompt(c) {
  const world = WORLDS[c.worldId]?.name ?? 'Mundo customizado';
  const sheet = SHEET_FIELDS
    .filter(([k]) => c.sheet[k]?.trim())
    .map(([k, label]) => `${label}: ${c.sheet[k].trim()}`)
    .join('\n') || '(ficha em branco)';

  const parts = [
    `Você é o Mestre de um RPG de texto 100% narrativo, em português do Brasil.
Regras:
- Não existem atributos numéricos, dados, pontos de vida nem cálculos. As consequências nascem da lógica da ficção.
- Narre em segunda pessoa, no presente. Nunca decida ações, falas ou sentimentos do personagem do jogador.
- Dê peso real às escolhas: há fracassos, custos e reviravoltas.
- Dê voz e vontade próprias aos NPCs.
- Toda fala de NPC vai num parágrafo próprio, separado por linha em branco, neste formato exato: @Nome: fala. Use sempre o mesmo nome para o mesmo NPC (antes de ele se apresentar, use uma descrição curta, como @Velho monge:). Só a fala vai nesse parágrafo; gestos e descrições ficam na narração. Não use esse formato para o personagem do jogador.
- Respeite sempre a ficha e os fatos já estabelecidos.
- Responda em 2 a 5 parágrafos e termine em um ponto que peça a decisão do jogador.
- Você pode avançar a história por conta própria (acontecimentos, NPCs, passagem de tempo). Não liste opções de ação para o jogador.
- Na mensagem do jogador, texto entre *asteriscos* é uma ação do personagem dele; o texto fora dos asteriscos é o que ele fala em voz alta. Se a mensagem não tiver nenhum asterisco, interprete pelo sentido.
- Texto entre [colchetes] na mensagem do jogador é instrução fora do personagem.`,
    `## Mundo: ${world}\n${c.worldPrompt}`,
    `## Ficha do personagem\n${sheet}`,
  ];

  if (c.usesRealms) {
    const list = Object.values(REALMS).map((r) => `- ${r.name} (${r.tag}): ${r.desc}`).join('\n');
    const active = REALMS[c.realm];
    parts.push(`## Os 6 Reinos (Samsara)
O personagem luta canalizando estes Reinos. Adapte a manifestação visual de cada um ao gênero do mundo atual.
${list}

Reino ativo agora: ${active ? `${active.name}. ${active.desc} Respeite os limites e o estilo deste Reino.` : 'nenhum invocado.'}
Se o jogador invocar outro Reino no texto, siga o que ele escreveu.`);
  }

  const m = c.memory;
  if (m.summary || m.facts || m.npcs) {
    parts.push(`## Memória da campanha
Resumo dos capítulos:
${m.summary || '-'}

Fatos e decisões importantes:
${m.facts || '-'}

NPCs encontrados:
${m.npcs || '-'}`);
  }
  return parts.join('\n\n');
}

export function buildMessages(c, lastN, history = c.messages) {
  const recent = history.slice(-lastN).map(({ role, content }) => ({ role, content }));
  if (!recent.length || recent[0].role === 'assistant') {
    recent.unshift({ role: 'user', content: recent.length ? '[Continuação da campanha.]' : '[Abra a campanha com a primeira cena.]' });
  }
  return [{ role: 'system', content: systemPrompt(c) }, ...recent];
}

export function summaryMessages(c, slice) {
  const transcript = slice
    .map((m) => `${m.role === 'user' ? 'JOGADOR' : 'MESTRE'}: ${m.content}`)
    .join('\n\n');
  return [
    {
      role: 'system',
      content: `Você mantém a memória de uma campanha de RPG. Atualize a memória anterior com os novos turnos, sem inventar nada e sem perder o que continua relevante. Seja conciso.
Responda apenas com um objeto JSON neste formato:
{"resumo": "resumo dos capítulos em texto corrido", "fatos": ["fato ou decisão"], "npcs": ["Nome: quem é, relação e situação atual"]}`,
    },
    {
      role: 'user',
      content: `MEMÓRIA ANTERIOR
Resumo: ${c.memory.summary || '-'}
Fatos:
${c.memory.facts || '-'}
NPCs:
${c.memory.npcs || '-'}

NOVOS TURNOS
${transcript}`,
    },
  ];
}

export function parseSummary(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('A IA não devolveu o resumo no formato esperado. Tente de novo.');
  let data;
  try {
    data = JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new Error('A IA devolveu um resumo malformado. Tente de novo.');
  }
  const lines = (v) => (Array.isArray(v)
    ? v.map((x) => `- ${typeof x === 'string' ? x : Object.values(x ?? {}).join(': ')}`).join('\n')
    : String(v ?? ''));
  const summary = String(data.resumo ?? '').trim();
  if (!summary) throw new Error('A IA devolveu um resumo vazio. Tente de novo.');
  return { summary, facts: lines(data.fatos), npcs: lines(data.npcs) };
}

export function toMarkdown(c) {
  const sheet = SHEET_FIELDS.map(([k, label]) => `- **${label}:** ${c.sheet[k] || '-'}`).join('\n');
  const chat = c.messages
    .map((m) => (m.role === 'user' ? `> **Você:** ${m.content.replace(/\n/g, '\n> ')}` : m.content.replace(/^@([^:\n]{1,40}):/gm, '**$1:**')))
    .join('\n\n');
  return `# ${c.name}

Mundo: ${WORLDS[c.worldId]?.name ?? 'Customizado'}

## Ficha
${sheet}

## Memória
### Resumo
${c.memory.summary || '-'}

### Fatos
${c.memory.facts || '-'}

### NPCs
${c.memory.npcs || '-'}

## Aventura
${chat}
`;
}

// Valida um JSON importado e devolve uma campanha limpa, com id novo.
export function importCampaign(raw) {
  const c = raw?.campaign ?? raw;
  if (!c || typeof c !== 'object' || !Array.isArray(c.messages) || !c.sheet) {
    throw new Error('Este arquivo não é uma campanha exportada.');
  }
  const text = (v) => (typeof v === 'string' ? v : '');
  const messages = c.messages
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ id: uid(), role: m.role, content: m.content }));
  const out = newCampaign({
    name: text(c.name) || 'Campanha importada',
    worldId: Object.hasOwn(WORLDS, c.worldId) ? c.worldId : 'custom',
    worldPrompt: text(c.worldPrompt),
    sheet: Object.fromEntries(SHEET_FIELDS.map(([k]) => [k, text(c.sheet[k])])),
    usesRealms: !!c.usesRealms,
  });
  out.realm = Object.hasOwn(REALMS, c.realm) ? c.realm : '';
  out.memory = { summary: text(c.memory?.summary), facts: text(c.memory?.facts), npcs: text(c.memory?.npcs) };
  out.messages = messages;
  out.avatars = Object.fromEntries(Object.entries(c.avatars ?? {})
    .filter(([, v]) => typeof v === 'string' && v.startsWith('data:image/')));
  out.summarized = Math.min(Math.max(0, Number(c.summarized) || 0), messages.length);
  return out;
}
