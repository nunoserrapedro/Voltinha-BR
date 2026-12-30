/**
 * Real-Time AI Judge for Voltinha Brasil ("Isso devia contar!").
 * Grounds candidate answers with pt.wikipedia.org / en.wikipedia.org search snippets
 * and evaluates factual validity via Vertex AI Gemini Flash (global).
 */

import { GoogleAuth } from 'google-auth-library';
import { PUBLIC_SITE_URL } from '../config/brand.js';
import {
  parseExampleAnswersFallback,
  sanitizeCalibratedAnswers,
} from './calibrationSanitizer.js';

export { parseExampleAnswersFallback, sanitizeCalibratedAnswers };

const GCP_PROJECT = process.env.GOOGLE_CLOUD_PROJECT || 'voltinha-br-game';
const VERTEX_LOCATION = 'global';
const VERTEX_MODEL = 'gemini-3-flash-preview';

function getVertexEndpoint() {
  const host =
    VERTEX_LOCATION === 'global'
      ? 'aiplatform.googleapis.com'
      : `${VERTEX_LOCATION}-aiplatform.googleapis.com`;
  return `https://${host}/v1/projects/${GCP_PROJECT}/locations/${VERTEX_LOCATION}/publishers/google/models/${VERTEX_MODEL}:generateContent`;
}

let cachedAuth = null;

async function getVertexAccessToken() {
  if (!cachedAuth) {
    cachedAuth = new GoogleAuth({
      scopes: ['https://www.googleapis.com/auth/cloud-platform'],
    });
  }
  const client = await cachedAuth.getClient();
  const tokenRes = await client.getAccessToken();
  return typeof tokenRes === 'string' ? tokenRes : tokenRes?.token || '';
}

async function fetchWikiContext(query, lang = 'pt') {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2200);
  try {
    const url = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      query
    )}&srlimit=3&utf8=1&format=json`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': `VoltinhaBR/1.0 (${PUBLIC_SITE_URL})` },
    });
    if (!res.ok) return '';
    const data = await res.json();
    const hits = data?.query?.search || [];
    if (!hits.length) return '';
    return hits
      .map((h) => `- ${h.title}: ${String(h.snippet || '').replace(/<[^>]+>/g, '')}`)
      .join('\n');
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

export async function judgeAnswerWithAI({
  prompt,
  ruleNote = '',
  category = '',
  existingSample = [],
  submittedText,
  isSub15 = false,
}) {
  const cleanText = String(submittedText || '').trim();
  if (cleanText.length < 2 || cleanText.length > 60) {
    return { evaluated: false, valid: false, reason: 'Texto inválido.' };
  }

  // 1. Gather fast factual grounding from Wikipedia (PT first, EN fallback)
  let wikiNotes = await fetchWikiContext(cleanText, 'pt');
  if (!wikiNotes) {
    wikiNotes = await fetchWikiContext(cleanText, 'en');
  }

  // 2. Call Vertex AI Gemini Flash
  let token = '';
  try {
    token = await getVertexAccessToken();
  } catch (err) {
    return { evaluated: false, valid: false, reason: `Auth unavailable: ${err.message}` };
  }
  if (!token) {
    return { evaluated: false, valid: false, reason: 'No Vertex token' };
  }

  const endpoint = getVertexEndpoint();

  const systemPrompt = [
    'Você é o Juiz Oficial do jogo brasileiro de cultura geral Voltinha Brasil (semelhante ao Pointless).',
    'Sua tarefa é decidir com RIGOR FACTUAL se a resposta enviada por um jogador é 100% válida para a pergunta e a regra indicadas.',
    'REGRAS ESTRITAS:',
    '1. Só aprove (valid: true) se tiver certeza factual absoluta de que a resposta atende à pergunta E à nota de regra.',
    '2. Rejeite (valid: false) respostas vagas/genéricas demais (ex.: "Arroz" quando se pede um prato típico específico, "Dom Pedro" sem especificar I ou II), categorias erradas, nomes inventados, insultos ou frases irrelevantes.',
    '3. Se for válida, devolva o nome canônico bem escrito em Português do Brasil (pt-BR) em canonicalName.',
    '4. Atribua km de raridade com rigor extremo: 55 (conhecida/comum), 75 (rara / ótima resposta de especialista — Arara-azul, PADRÃO para respostas difíceis como "Paranapiacaba" ou "Tuna Luso"), ou 100 EXCLUSIVAMENTE para respostas lendárias de "1 em 200 pessoas no Brasil em 30 segundos" (Onça-pintada — ex.: um município brasileiro <2.000 hab., um clube histórico esquecido ou fato histórico muito obscuro). Na dúvida, devolva SEMPRE 75.',
    '5. Responda APENAS em JSON válido com os campos: {"valid": boolean, "canonicalName": string, "km": 55|75|100, "reason": string (curto, pt-BR)}.',
  ].join('\n');

  const userPrompt = [
    `Modo: ${isSub15 ? 'Voltinha Júnior (Sub-15)' : 'Voltinha Brasil Clássico'}`,
    `Categoria: ${category}`,
    `Pergunta: ${prompt}`,
    ruleNote ? `Regra: ${ruleNote}` : '',
    existingSample.length > 0 ? `Exemplos já aceitos: ${existingSample.slice(0, 12).join(', ')}` : '',
    `Resposta do jogador: "${cleanText}"`,
    wikiNotes ? `Contexto Wikipédia:\n${wikiNotes}` : 'Contexto Wikipédia: (nenhum resultado direto)',
  ]
    .filter(Boolean)
    .join('\n');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6500);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 220,
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
    });

    if (!res.ok) {
      const errTxt = await res.text().catch(() => '');
      console.warn(`[aiJudge] Vertex HTTP ${res.status}: ${errTxt.slice(0, 180)}`);
      return { evaluated: false, valid: false, reason: `Vertex HTTP ${res.status}: ${errTxt.slice(0, 120)}` };
    }

    const data = await res.json();
    const rawJson = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(rawJson);
    const valid = Boolean(parsed?.valid);
    const km = [55, 75, 100].includes(Number(parsed?.km)) ? Number(parsed.km) : 75;
    const canonicalName = String(parsed?.canonicalName || cleanText).trim().slice(0, 64);
    const reason = String(parsed?.reason || '').trim().slice(0, 160);

    return {
      evaluated: true,
      valid,
      canonicalName: canonicalName || cleanText,
      km,
      reason,
    };
  } catch (err) {
    return { evaluated: false, valid: false, reason: err.message || 'AI judge timeout' };
  } finally {
    clearTimeout(timer);
  }
}

const bombAiCache = new Map();

/**
 * Turbo live AI judge for Bomba Voltinha (~400-700ms, 2.5s hard timeout).
 * Skips Wikipedia lookup for speed and caches results in memory so repeated
 * answers resolve in 0ms.
 */
export async function judgeBombAnswerFast({
  prompt,
  ruleNote = '',
  category = '',
  existingSample = [],
  submittedText,
  isSub15 = false,
}) {
  const cleanText = String(submittedText || '').trim();
  if (cleanText.length < 2 || cleanText.length > 50) {
    return { evaluated: false, valid: false };
  }

  const cacheKey = `${String(prompt || '').toLowerCase().trim()}::${cleanText.toLowerCase()}`;
  if (bombAiCache.has(cacheKey)) {
    return bombAiCache.get(cacheKey);
  }

  let token = '';
  try {
    token = await getVertexAccessToken();
  } catch {
    return { evaluated: false, valid: false };
  }
  if (!token) return { evaluated: false, valid: false };

  const endpoint = getVertexEndpoint();

  const systemPrompt = [
    'Você é o juiz ultrarrápido do jogo brasileiro Bomba Voltinha.',
    'Decida se a resposta do jogador é factualmente válida para a pergunta e a regra.',
    'Seja justo com pequenos erros ortográficos ou nomes populares (ex.: "nike", "neymar", "stranger things", "brigadeiro"), mas rejeite respostas inventadas, vagas demais, erradas ou insultos.',
    'Responda APENAS JSON: {"valid": boolean, "canonicalName": string, "km": 55|75|100}.',
  ].join('\n');

  const userPrompt = [
    `Modo: ${isSub15 ? 'Júnior' : 'Clássico'}`,
    `Categoria: ${category}`,
    `Pergunta: ${prompt}`,
    ruleNote ? `Regra: ${ruleNote}` : '',
    existingSample.length > 0 ? `Exemplos válidos: ${existingSample.slice(0, 8).join(', ')}` : '',
    `Resposta: "${cleanText}"`,
  ]
    .filter(Boolean)
    .join('\n');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.05,
          maxOutputTokens: 110,
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
    });

    if (!res.ok) {
      const errTxt = await res.text().catch(() => '');
      console.warn(`[aiJudge/bomb] Vertex HTTP ${res.status}: ${errTxt.slice(0, 140)}`);
      return { evaluated: false, valid: false };
    }
    const data = await res.json();
    const rawJson = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(rawJson);
    const result = {
      evaluated: true,
      valid: Boolean(parsed?.valid),
      canonicalName: String(parsed?.canonicalName || cleanText).trim().slice(0, 56) || cleanText,
      km: [55, 75, 100].includes(Number(parsed?.km)) ? Number(parsed.km) : 75,
    };

    if (bombAiCache.size > 1000) {
      const firstKey = bombAiCache.keys().next().value;
      if (firstKey) bombAiCache.delete(firstKey);
    }
    bombAiCache.set(cacheKey, result);
    return result;
  } catch {
    return { evaluated: false, valid: false };
  } finally {
    clearTimeout(timer);
  }
}

const dailyAiCache = new Map();

/**
 * Live AI Judge fallback for the Daily Game (POST /api/journeys/:id/check).
 * Runs automatically on local `no_match` (~450-800ms, 3.8s hard timeout, cached in memory)
 * so genuinely valid rare Brazilian answers (or minor preposition/spelling variants)
 * are accepted immediately without forcing a manual appeal under a 30s clock.
 */
export async function judgeDailyAnswerLive({
  prompt,
  ruleNote = '',
  category = '',
  existingSample = [],
  submittedText,
  isSub15 = false,
}) {
  const cleanText = String(submittedText || '').trim();
  if (cleanText.length < 2 || cleanText.length > 56) {
    return { evaluated: false, valid: false };
  }

  const cacheKey = `${isSub15 ? 'sub15' : 'classic'}::${String(prompt || '').toLowerCase().trim()}::${cleanText.toLowerCase()}`;
  if (dailyAiCache.has(cacheKey)) {
    return dailyAiCache.get(cacheKey);
  }

  let token = '';
  try {
    token = await getVertexAccessToken();
  } catch {
    return { evaluated: false, valid: false };
  }
  if (!token) return { evaluated: false, valid: false };

  const endpoint = getVertexEndpoint();

  const systemPrompt = [
    'Você é o Juiz Oficial em tempo real do jogo diário brasileiro Voltinha Brasil (cultura geral e Brasil, estilo Pointless).',
    'Decida com RIGOR FACTUAL se a resposta do jogador é 100% válida para a pergunta e a regra indicadas.',
    'REGRAS:',
    '1. Aprove (valid: true) se for factualmente correta e atender à pergunta E à regra, mesmo sendo rara/obscura (ex.: cidade mineira "Tiradentes", prato regional "Maniçoba", clube tradicional "Bangu", gíria brasileira "Massa").',
    '2. Aceite pequenos deslizes de preposição, acento ou ortografia (ex.: "Sao Jose do Rio Preto" -> canonicalName "São José do Rio Preto").',
    '3. Rejeite (valid: false) respostas vagas/genéricas demais, categorias erradas, nomes inventados, insultos ou frases irrelevantes.',
    '4. Devolva canonicalName bem escrito em Português do Brasil (pt-BR) e km de raridade com rigor extremo: 55 (conhecida/comum), 75 (rara / ótima resposta de especialista — Arara-azul, PADRÃO para respostas difíceis como "Paranapiacaba" ou "Tuna Luso"), ou 100 EXCLUSIVAMENTE para respostas lendárias de "1 em 200 pessoas no Brasil em 30 segundos" (Onça-pintada — ex.: um município brasileiro <2.000 hab., um clube histórico esquecido ou fato histórico muito obscuro). Na dúvida, devolva SEMPRE 75.',
    '5. Responda APENAS JSON válido: {"valid": boolean, "canonicalName": string, "km": 55|75|100, "reason": string}.',
  ].join('\n');

  const userPrompt = [
    `Modo: ${isSub15 ? 'Voltinha Júnior (Sub-15)' : 'Voltinha Brasil Clássico'}`,
    `Categoria: ${category}`,
    `Pergunta: ${prompt}`,
    ruleNote ? `Regra: ${ruleNote}` : '',
    existingSample.length > 0 ? `Exemplos já aceitos: ${existingSample.slice(0, 10).join(', ')}` : '',
    `Resposta do jogador: "${cleanText}"`,
  ]
    .filter(Boolean)
    .join('\n');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3800);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.05,
          maxOutputTokens: 150,
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
    });

    if (!res.ok) {
      const errTxt = await res.text().catch(() => '');
      console.warn(`[aiJudge/daily] Vertex HTTP ${res.status}: ${errTxt.slice(0, 140)}`);
      return { evaluated: false, valid: false };
    }

    const data = await res.json();
    const rawJson = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(rawJson);
    const result = {
      evaluated: true,
      valid: Boolean(parsed?.valid),
      canonicalName: String(parsed?.canonicalName || cleanText).trim().slice(0, 64) || cleanText,
      km: [55, 75, 100].includes(Number(parsed?.km)) ? Number(parsed.km) : 75,
      reason: String(parsed?.reason || '').trim().slice(0, 140),
    };

    if (dailyAiCache.size > 1500) {
      const firstKey = dailyAiCache.keys().next().value;
      if (firstKey) dailyAiCache.delete(firstKey);
    }
    dailyAiCache.set(cacheKey, result);
    return result;
  } catch (err) {
    console.warn('[aiJudge/daily] error:', err?.message || err);
    return { evaluated: false, valid: false };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Vertex AI Curator Calibration for Community Suggestions.
 * Expands and calibrates a player-suggested question into 24-38 factually verified
 * Brazilian answers across 10/25/40/55/75/100 km (strictly at most 2 at 100 km — Onça-pintada),
 * preserving valid player examples and natural pt-BR aliases.
 * Passes all output through `sanitizeCalibratedAnswers(..., 2)` and falls back cleanly
 * to `parseExampleAnswersFallback` if Vertex AI is unavailable or returns insufficient data.
 */
export async function generateCalibratedAnswersForSuggestion({
  prompt,
  category = 'Vida Brasileira',
  ruleNote = '',
  exampleAnswers = '',
}) {
  const cleanPrompt = String(prompt || '').trim().slice(0, 200);
  const cleanRuleNote = String(ruleNote || '').trim().slice(0, 220);
  const cleanCategory = String(category || 'Vida Brasileira').trim().slice(0, 64);
  const cleanExamples = String(exampleAnswers || '').trim().slice(0, 800);

  const fallback = (warning) => ({
    calibratedPrompt: cleanPrompt,
    calibratedRuleNote: cleanRuleNote,
    answers: parseExampleAnswersFallback(cleanExamples),
    usedAi: false,
    warning: warning || 'Calibração automática via Vertex AI indisponível; exemplos do jogador foram limpos localmente.',
  });

  if (cleanPrompt.length < 6) {
    return fallback('Pergunta muito curta para calibração via IA.');
  }

  let token = '';
  try {
    token = await getVertexAccessToken();
  } catch (err) {
    console.warn('[aiJudge/calibrate] Auth unavailable:', err?.message || err);
    return fallback(`Autenticação Vertex AI indisponível (${err?.message || 'erro'}). Exemplos limpos localmente.`);
  }
  if (!token) {
    return fallback('Token Vertex AI indisponível; exemplos limpos localmente.');
  }

  const endpoint = getVertexEndpoint();

  const systemPrompt = [
    'Você é o Curador Editorial Oficial do jogo brasileiro de cultura geral Voltinha Brasil (estilo Pointless).',
    'Sua tarefa é calibrar uma sugestão de pergunta enviada por um jogador para entrar no banco de perguntas do jogo diário.',
    'REGRAS ESTRITAS DE CURADORIA (pt-BR):',
    '1. Revise o enunciado (`calibratedPrompt`) e a regra curta (`calibratedRuleNote`) em Português do Brasil natural, claro e objetivo (mantendo a ideia original do jogador).',
    '2. Preserve TODOS os exemplos válidos do jogador (corrigindo grafia/acentuação em pt-BR e separando variantes em `aliases`), descartando apenas itens factualmente incorretos ou fora da regra.',
    '3. Expanda a lista para entre 24 e 38 respostas 100% factualmente verificadas no contexto brasileiro (sem inventar nada e sem duplicatas).',
    '4. Distribua as respostas nas 6 faixas exatas de raridade da Voltinha Brasil:',
    '   - 10 km (Bem-te-vi): 4 a 6 respostas muito óbvias (primeiras que vêm à cabeça de qualquer brasileiro).',
    '   - 25 km (Capivara): 5 a 7 respostas populares e bem conhecidas.',
    '   - 40 km (Tucano-toco): 5 a 8 respostas conhecidas mas menos imediatas.',
    '   - 55 km (Tamanduá-bandeira): 5 a 7 respostas pouco comuns de bom repertório.',
    '   - 75 km (Arara-azul): 4 a 7 respostas raras de especialista.',
    '   - 100 km (Onça-pintada): EXATAMENTE 2 respostas lendárias ("menos de 1 em 200 brasileiros lembraria em 30 segundos"). NUNCA coloque mais de 2 respostas de 100 km.',
    '5. Em `name`, use APENAS o nome canônico limpo em pt-BR — SEM prefixos como "Comuns:", "Raras:", números, bullets, ponto final ou variantes entre parênteses. Coloque apelidos, siglas, nomes populares e grafias alternativas reais em `aliases`.',
    '6. Responda APENAS com JSON válido no formato exato:',
    '{"calibratedPrompt": string, "calibratedRuleNote": string, "answers": [{"name": string, "km": 10|25|40|55|75|100, "aliases": string[]}]}',
  ].join('\n');

  const userPrompt = [
    `Categoria: ${cleanCategory}`,
    `Pergunta sugerida: ${cleanPrompt}`,
    cleanRuleNote ? `Regra sugerida: ${cleanRuleNote}` : 'Regra sugerida: (nenhuma informada — crie uma regra curta e objetiva em pt-BR)',
    cleanExamples ? `Exemplos do jogador:\n${cleanExamples}` : 'Exemplos do jogador: (nenhum informado)',
  ].join('\n');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18000);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 3200,
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
    });

    if (!res.ok) {
      const errTxt = await res.text().catch(() => '');
      console.warn(`[aiJudge/calibrate] Vertex HTTP ${res.status}: ${errTxt.slice(0, 180)}`);
      return fallback(`Vertex AI retornou HTTP ${res.status}; exemplos do jogador foram limpos localmente.`);
    }

    const data = await res.json();
    const rawJson = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(rawJson);

    const sanitized = sanitizeCalibratedAnswers(parsed?.answers || [], 2);
    if (sanitized.length < 5) {
      console.warn(`[aiJudge/calibrate] Too few sanitized answers (${sanitized.length}), falling back.`);
      return fallback('A IA retornou poucas respostas válidas; exemplos do jogador foram limpos localmente.');
    }

    const calibratedPrompt = String(parsed?.calibratedPrompt || cleanPrompt).trim().slice(0, 200) || cleanPrompt;
    const calibratedRuleNote = String(parsed?.calibratedRuleNote ?? cleanRuleNote).trim().slice(0, 220);

    return {
      calibratedPrompt,
      calibratedRuleNote,
      answers: sanitized,
      usedAi: true,
      warning: '',
    };
  } catch (err) {
    const msg = err?.name === 'AbortError' ? 'tempo limite (18s) excedido' : err?.message || 'erro desconhecido';
    console.warn('[aiJudge/calibrate] error:', msg);
    return fallback(`Calibração IA falhou (${msg}); exemplos do jogador foram limpos localmente.`);
  } finally {
    clearTimeout(timer);
  }
}


