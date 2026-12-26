import test from 'node:test';
import assert from 'node:assert/strict';
import { newCampaign, systemPrompt, buildMessages, parseSummary, importCampaign, toMarkdown } from '../js/core.js';
import { readStream } from '../js/api.js';
import { PRESET_SHEET } from '../js/data.js';

const make = () => newCampaign({ name: 'T', worldId: 'japao', worldPrompt: 'tom', sheet: PRESET_SHEET, usesRealms: true });

test('system prompt leva ficha, reino ativo e memória', () => {
  const c = make();
  c.realm = 'naraka';
  c.memory.facts = '- jurou proteger a vila';
  const p = systemPrompt(c);
  for (const s of ['Japão Feudal', 'Andarilho Misterioso','Reino ativo agora: Infernal / Naraka', 'jurou proteger']) assert.ok(p.includes(s), s);
});

test('envia só as últimas N mensagens, começando por user', () => {
  const c = make();
  for (let i = 0; i < 10; i++) c.messages.push({ id: String(i), role: i % 2 ? 'assistant' : 'user', content: `m${i}` });
  const out = buildMessages(c, 3);
  assert.equal(out[0].role, 'system');
  assert.equal(out[1].role, 'user');
  assert.deepEqual(out.slice(2).map((m) => m.content), ['m7', 'm8', 'm9']);
});

test('lê resumo cercado de texto e rejeita lixo', () => {
  const m = parseSummary('```json\n{"resumo":"r","fatos":["a"],"npcs":[]}\n```');
  assert.deepEqual(m, { summary: 'r', facts: '- a', npcs: '' });
  assert.throws(() => parseSummary('sem json'));
  assert.throws(() => parseSummary('{"resumo":""}'));
});

test('exporta e importa sem perder conteúdo', () => {
  const c = make();
  c.messages.push({ id: 'x', role: 'user', content: 'olá' });
  c.summarized = 99;
  const d = importCampaign(JSON.parse(JSON.stringify(c)));
  assert.notEqual(d.id, c.id);
  assert.equal(d.messages[0].content, 'olá');
  assert.equal(d.summarized, 1);
  assert.equal(d.realm, 'humano');
  assert.ok(toMarkdown(d).includes('> **Você:** olá'));
  assert.throws(() => importCampaign({ foo: 1 }));
});

test('monta o texto do streaming mesmo com linhas partidas', async () => {
  const parts = [': ping\n\ndata: {"choices":[{"delta":{"content":"Né', 'voa"}}]}\n\ndata: {"choices":[{"delta":{},"finish_reason":"stop"}]}\n\ndata: [DONE]\n'];
  const bytes = new TextEncoder().encode(parts.join(''));
  const stream = new ReadableStream({ start(ctrl) { for (let i = 0; i < bytes.length; i += 7) ctrl.enqueue(bytes.slice(i, i + 7)); ctrl.close(); } });
  assert.deepEqual(await readStream(stream), { text: 'Névoa', finish: 'stop' });
});
