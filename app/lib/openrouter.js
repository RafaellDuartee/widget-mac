'use strict';
// Chamadas ao OpenRouter (feitas pelo processo principal, nunca pela interface).

const BASE = 'https://openrouter.ai/api/v1';

async function request(url, options, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs || 60000);
  try {
    return await fetch(url, Object.assign({}, options, { signal: ctrl.signal }));
  } catch (e) {
    if (e && e.name === 'AbortError') throw new Error('A conexão com o OpenRouter demorou demais.');
    throw new Error('Não foi possível conectar ao OpenRouter. Verifique a internet.');
  } finally {
    clearTimeout(timer);
  }
}

function authHeaders(key) {
  return {
    Authorization: 'Bearer ' + key,
    'Content-Type': 'application/json',
    'X-Title': 'Painel de Projetos'
  };
}

async function errorMessage(res) {
  let msg = 'Erro ' + res.status;
  try {
    const body = await res.json();
    if (body && body.error && body.error.message) msg += ': ' + body.error.message;
  } catch (e) {
    /* corpo sem JSON */
  }
  return msg;
}

async function testKey(key) {
  let res = await request(BASE + '/key', { headers: authHeaders(key) }, 20000);
  if (res.status === 404) res = await request(BASE + '/auth/key', { headers: authHeaders(key) }, 20000);
  if (res.status === 401 || res.status === 403) throw new Error('Chave recusada pelo OpenRouter.');
  if (!res.ok) throw new Error(await errorMessage(res));
  return true;
}

async function listModels() {
  const res = await request(BASE + '/models', {}, 30000);
  if (!res.ok) throw new Error(await errorMessage(res));
  return res.json();
}

async function chat(key, model, messages) {
  async function once(useFormat) {
    const body = { model: model, messages: messages, temperature: 0 };
    if (useFormat) body.response_format = { type: 'json_object' };
    return request(BASE + '/chat/completions', { method: 'POST', headers: authHeaders(key), body: JSON.stringify(body) }, 90000);
  }
  let res = await once(true);
  if (!res.ok && (res.status === 400 || res.status === 404)) res = await once(false);
  if (res.status === 401 || res.status === 403) throw new Error('Chave recusada pelo OpenRouter.');
  if (!res.ok) throw new Error(await errorMessage(res));
  const json = await res.json();
  const content = json && json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content;
  if (!content) throw new Error('A IA devolveu uma resposta vazia.');
  return content;
}

module.exports = { testKey, listModels, chat };
