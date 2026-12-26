const URL_CHAT = 'https://openrouter.ai/api/v1/chat/completions';

const HINTS = {
  401: 'API key inválida. Confira em Config.',
  402: 'Sem créditos na OpenRouter.',
  404: 'Modelo não encontrado. Confira o ID em Config.',
  429: 'Limite de requisições atingido. Espere um pouco.',
};

// Chama a OpenRouter em streaming. onText recebe o texto acumulado.
export async function chat({ settings, messages, maxTokens, temperature, signal, onText }) {
  const body = {
    model: settings.model.trim(),
    messages,
    temperature: temperature ?? Number(settings.temperature),
    max_tokens: maxTokens ?? Number(settings.maxTokens),
    stream: true,
  };
  if (settings.reasoning === 'off') body.reasoning = { enabled: false };
  else if (settings.reasoning !== 'auto') body.reasoning = { effort: settings.reasoning };

  const res = await fetch(URL_CHAT, {
    method: 'POST',
    headers: { Authorization: `Bearer ${settings.apiKey.trim()}`, 'Content-Type': 'application/json', 'X-Title': 'Samsara RPG' },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) {
    const detail = (await res.json().catch(() => null))?.error?.message ?? '';
    throw new Error(`${HINTS[res.status] ?? `Erro ${res.status}.`} ${detail}`.trim());
  }
  return readStream(res.body, onText);
}

export async function readStream(stream, onText = () => {}) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let text = '';
  let finish = '';
  let done = false;

  while (!done) {
    const chunk = await reader.read();
    done = chunk.done;
    buffer += done ? decoder.decode() + '\n' : decoder.decode(chunk.value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      let json;
      try { json = JSON.parse(payload); } catch { continue; }
      if (json.error) throw new Error(json.error.message || 'A OpenRouter interrompeu a resposta.');
      const choice = json.choices?.[0];
      if (choice?.finish_reason) finish = choice.finish_reason;
      if (choice?.delta?.content) {
        text += choice.delta.content;
        onText(text);
      }
    }
  }
  if (!text.trim()) {
    throw new Error(finish === 'length'
      ? 'O limite de tokens acabou antes do texto. Aumente o tamanho máximo ou desligue o raciocínio em Config.'
      : 'A IA devolveu uma resposta vazia. Tente de novo.');
  }
  return { text, finish };
}
