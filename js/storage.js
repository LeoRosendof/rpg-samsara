export const DEFAULTS = {
  apiKey: '', model: 'deepseek/deepseek-v4.1-flash', temperature: 0.9, maxTokens: 1500,
  reasoning: 'off', lastN: 20, autoSummary: true, autoEvery: 6, showQuick: true, fontSize: 18,
};

export function loadSettings() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem('settings') || '{}') };
  } catch {
    return { ...DEFAULTS };
  }
}
export const saveSettings = (s) => localStorage.setItem('settings', JSON.stringify(s));

let dbPromise;
function db() {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('samsara-rpg', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('campaigns', { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function run(mode, fn) {
  const tx = (await db()).transaction('campaigns', mode);
  const req = fn(tx.objectStore('campaigns'));
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export const listCampaigns = async () =>
  (await run('readonly', (s) => s.getAll())).sort((a, b) => b.updatedAt - a.updatedAt);
export const putCampaign = (c) => run('readwrite', (s) => s.put(c));
export const deleteCampaign = (id) => run('readwrite', (s) => s.delete(id));
