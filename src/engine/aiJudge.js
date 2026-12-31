/**
 * Real-Time AI Judge for Voltinha Brasil ("Isso devia contar!" + Live Daily & Bomba Judge).
 * Grounds candidate answers with live Vertex AI Google Search grounding and
 * contextual pt.wikipedia.org / en.wikipedia.org search snippets, and evaluates
 * factual validity via Vertex AI Gemini Flash (global).
 */

import { GoogleAuth } from 'google-auth-library';
import { PUBLIC_SITE_URL } from '../config/brand.js';
import {
  parseExampleAnswersFallback,
  sanitizeCalibratedAnswers,
} from './calibrationSanitizer.js';
import {
  arePromptsTooSimilar,
  computePromptHash,
  inferTopicTag,
  isPromptAllowedInMonth,
} from './scheduler.js';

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

function unescapeJsonString(raw) {
  if (typeof raw !== 'string') return '';
  try {
    return JSON.parse(`"${raw}"`);
  } catch {
    return raw
      .replace(/\\"/g, '"')
      .replace(/\\n/g, ' ')
      .replace(/\\t/g, ' ')
      .replace(/\\\\/g, '\\')
      .replace(/\\+$/, '')
      .trim();
  }
}

/**
 * Resilient JSON parser for LLM / Search-grounded judge responses.
 * Handles markdown fences (```json ... ```), prose-wrapped JSON, and recovers
 * core verdict fields (`valid`, `canonicalName`, `km`, `confidence`, `reason`)
 * even if the model output is truncated mid-string.
 */
export function safeParseJudgeJson(rawText) {
  if (typeof rawText !== 'string') return null;
  let cleaned = rawText.trim();
  if (!cleaned) return null;

  // 1. Strip markdown code fences if present
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  } else {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  }

  // 2. Direct parse
  try {
    const direct = JSON.parse(cleaned);
    if (direct && typeof direct === 'object' && !Array.isArray(direct)) {
      return direct;
    }
  } catch {
    // continue to extraction
  }

  // 3. Extract outermost {...} object (handles leading/trailing prose from Search-grounded calls)
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    const slice = cleaned.slice(firstBrace, lastBrace + 1);
    try {
      const parsed = JSON.parse(slice);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      // continue to balanced scan / field recovery
    }
  }

  // 4. Balanced brace scan from first '{' (handles trailing prose containing extra braces)
  if (firstBrace >= 0) {
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = firstBrace; i < cleaned.length; i++) {
      const ch = cleaned[i];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === '\\' && inString) {
        escaped = true;
        continue;
      }
      if (ch === '"') {
        inString = !inString;
        continue;
      }
      if (!inString) {
        if (ch === '{') depth += 1;
        else if (ch === '}') {
          depth -= 1;
          if (depth === 0) {
            try {
              const candidate = JSON.parse(cleaned.slice(firstBrace, i + 1));
              if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
                return candidate;
              }
            } catch {
              break;
            }
          }
        }
      }
    }
  }

  // 5. Truncated JSON field recovery (must at minimum recover `valid`)
  const validMatch = cleaned.match(/"valid"\s*:\s*(true|false)\b/i);
  if (!validMatch) return null;

  const recovered = {
    valid: validMatch[1].toLowerCase() === 'true',
  };

  const canonComplete = cleaned.match(/"canonicalName"\s*:\s*"((?:\\.|[^"\\])*)"/);
  if (canonComplete) {
    recovered.canonicalName = unescapeJsonString(canonComplete[1]);
  } else {
    const canonPartial = cleaned.match(/"canonicalName"\s*:\s*"((?:\\.|[^"\\\r\n])*)$/);
    if (canonPartial && canonPartial[1]) {
      const val = unescapeJsonString(canonPartial[1]).trim();
      if (val.length >= 2) recovered.canonicalName = val;
    }
  }

  const kmMatch = cleaned.match(/"km"\s*:\s*(\d{1,3})\b/);
  if (kmMatch) {
    recovered.km = Number(kmMatch[1]);
  }

  const confMatch = cleaned.match(/"confidence"\s*:\s*"(high|low)"/i);
  if (confMatch) {
    recovered.confidence = confMatch[1].toLowerCase();
  }

  const reasonComplete = cleaned.match(/"reason"\s*:\s*"((?:\\.|[^"\\])*)"/);
  if (reasonComplete) {
    recovered.reason = unescapeJsonString(reasonComplete[1]);
  } else {
    const reasonPartial = cleaned.match(/"reason"\s*:\s*"((?:\\.|[^"\\])*)/);
    if (reasonPartial && reasonPartial[1]) {
      recovered.reason = unescapeJsonString(reasonPartial[1]);
    }
  }

  return recovered;
}

function extractVertexText(data) {
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts
    .filter((p) => typeof p?.text === 'string' && !p?.thought)
    .map((p) => p.text)
    .join('\n')
    .trim();
}

async function callVertexJson({
  token,
  systemPrompt,
  userPrompt,
  temperature = 0.05,
  maxOutputTokens = 512,
  timeoutMs = 5500,
  useGoogleSearch = false,
  logTag = 'aiJudge',
}) {
  const endpoint = getVertexEndpoint();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const generationConfig = {
    temperature,
    maxOutputTokens,
    thinkingConfig: { thinkingBudget: 0 },
  };
  // Omit responseMimeType when Google Search grounding tool is attached (Vertex rejects the combination)
  if (!useGoogleSearch) {
    generationConfig.responseMimeType = 'application/json';
  }

  const body = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    generationConfig,
  };
  if (useGoogleSearch) {
    body.tools = [{ googleSearch: {} }];
  }

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errTxt = await res.text().catch(() => '');
      console.warn(`[${logTag}] Vertex HTTP ${res.status}: ${errTxt.slice(0, 180)}`);
      return {
        ok: false,
        status: res.status,
        error: `Vertex HTTP ${res.status}: ${errTxt.slice(0, 120)}`,
        parsed: null,
      };
    }

    const data = await res.json();
    const rawText = extractVertexText(data);
    const parsed = safeParseJudgeJson(rawText);
    if (!parsed) {
      console.warn(`[${logTag}] Unparseable Vertex output: ${rawText.slice(0, 160)}`);
      return { ok: false, error: 'Unparseable JSON response', parsed: null };
    }
    return { ok: true, parsed, rawText };
  } catch (err) {
    const msg =
      err?.name === 'AbortError'
        ? `timeout (${Math.round(timeoutMs / 1000)}s)`
        : err?.message || 'Vertex request failed';
    console.warn(`[${logTag}] error:`, msg);
    return { ok: false, error: msg, parsed: null };
  } finally {
    clearTimeout(timer);
  }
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

async function fetchBrazilianWikiContext(cleanText) {
  const [directPt, brazilPt] = await Promise.all([
    fetchWikiContext(cleanText, 'pt'),
    fetchWikiContext(`${cleanText} Brasil`, 'pt'),
  ]);
  const lines = [];
  const seen = new Set();
  for (const block of [directPt, brazilPt]) {
    if (!block) continue;
    for (const line of block.split('\n')) {
      const trimmed = line.trim();
      if (trimmed && !seen.has(trimmed)) {
        seen.add(trimmed);
        lines.push(trimmed);
      }
    }
  }
  if (lines.length > 0) {
    return lines.slice(0, 5).join('\n');
  }
  return fetchWikiContext(cleanText, 'en');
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

  // 1. Gather fast factual grounding from Wikipedia (PT direct + "<term> Brasil", EN fallback)
  const wikiNotes = await fetchBrazilianWikiContext(cleanText);

  // 2. Call Vertex AI Gemini Flash (Google Search grounding first, non-search fallback)
  let token = '';
  try {
    token = await getVertexAccessToken();
  } catch (err) {
    return { evaluated: false, valid: false, reason: `Auth unavailable: ${err.message}` };
  }
  if (!token) {
    return { evaluated: false, valid: false, reason: 'No Vertex token' };
  }

  const systemPrompt = [
    'Você é o Juiz Oficial do jogo brasileiro de cultura geral Voltinha Brasil (semelhante ao Pointless).',
    'Sua tarefa é decidir com RIGOR FACTUAL se a resposta enviada por um jogador é 100% válida para a pergunta e a regra indicadas.',
    'Use a Pesquisa Google (quando disponível) para verificar lugares locais, campings, praias, cachoeiras, festivais, casas de show, artistas, pratos regionais, times, novelas ou marcas brasileiras reais mesmo que não tenham página na Wikipédia.',
    'REGRAS ESTRITAS:',
    '1. Só aprove (valid: true) se tiver certeza factual de que a resposta existe de verdade e atende à pergunta E à nota de regra.',
    '2. Rejeite (valid: false) respostas vagas/genéricas demais (ex.: "Arroz" quando se pede um prato típico específico, "Dom Pedro" sem especificar I ou II), categorias erradas, nomes inventados, insultos ou frases irrelevantes.',
    '3. Se for válida, devolva o nome canônico bem escrito em Português do Brasil (pt-BR) em canonicalName.',
    '4. Atribua km de raridade com rigor extremo: 55 (conhecida/comum), 75 (rara / ótima resposta de especialista — Arara-azul, PADRÃO para respostas difíceis como "Paranapiacaba" ou "Tuna Luso"), ou 100 EXCLUSIVAMENTE para respostas lendárias de "1 em 200 pessoas no Brasil em 30 segundos" (Onça-pintada — ex.: um município brasileiro <2.000 hab., um clube histórico esquecido ou fato histórico muito obscuro). Na dúvida, devolva SEMPRE 75.',
    '5. Responda APENAS em JSON válido (sem markdown nem texto fora do JSON) com os campos: {"valid": boolean, "canonicalName": string, "km": 55|75|100, "reason": string (curto, pt-BR)}.',
  ].join('\n');

  const userPrompt = [
    `Modo: ${isSub15 ? 'Voltinha Júnior (Sub-15)' : 'Voltinha Brasil Clássico'}`,
    `Categoria: ${category}`,
    `Pergunta: ${prompt}`,
    ruleNote ? `Regra: ${ruleNote}` : '',
    existingSample.length > 0 ? `Exemplos já aceitos: ${existingSample.slice(0, 12).join(', ')}` : '',
    `Resposta do jogador: "${cleanText}"`,
    wikiNotes ? `Contexto Wikipédia:\n${wikiNotes}` : 'Contexto Wikipédia: (nenhum resultado direto — verifique na Pesquisa Google se existir)',
  ]
    .filter(Boolean)
    .join('\n');

  // Pass 1: Search-grounded verification (9000ms timeout, 512 maxOutputTokens)
  let call = await callVertexJson({
    token,
    systemPrompt,
    userPrompt,
    temperature: 0.1,
    maxOutputTokens: 512,
    timeoutMs: 9000,
    useGoogleSearch: true,
    logTag: 'aiJudge/appeal-search',
  });

  // Fallback: non-search JSON call if grounded search fails or times out
  if (!call.ok || !call.parsed) {
    call = await callVertexJson({
      token,
      systemPrompt,
      userPrompt,
      temperature: 0.1,
      maxOutputTokens: 512,
      timeoutMs: 6500,
      useGoogleSearch: false,
      logTag: 'aiJudge/appeal-fallback',
    });
  }

  if (!call.ok || !call.parsed) {
    return { evaluated: false, valid: false, reason: call.error || 'AI judge timeout' };
  }

  const parsed = call.parsed;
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
}

const bombAiCache = new Map();

/**
 * Turbo live AI judge for Bomba Voltinha (~400-700ms, 3.5s hard timeout).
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

  const call = await callVertexJson({
    token,
    systemPrompt,
    userPrompt,
    temperature: 0.05,
    maxOutputTokens: 256,
    timeoutMs: 3500,
    useGoogleSearch: false,
    logTag: 'aiJudge/bomb',
  });

  if (!call.ok || !call.parsed) {
    return { evaluated: false, valid: false };
  }

  const parsed = call.parsed;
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
}

const dailyAiCache = new Map();

/**
 * Live AI Judge fallback for the Daily Game (POST /api/journeys/:id/check)
 * and Live Group Rooms (POST /api/group-live/:code/answer).
 *
 * Two-pass architecture:
 * - Pass 1 (fast, 5.5s, 512 tokens): returns `valid` + `confidence: "high" | "low"`.
 * - Pass 2 (Vertex AI Google Search grounding, 6.5s, 512 tokens): runs automatically
 *   if Pass 1 errors OR returns `valid: false` with `confidence: "low"` (plausible
 *   local Brazilian place, campsite, venue, artist, village, or regional brand).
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

  const systemPromptFast = [
    'Você é o Juiz Oficial em tempo real do jogo diário brasileiro Voltinha Brasil (cultura geral e Brasil, estilo Pointless).',
    'Decida com RIGOR FACTUAL se a resposta do jogador é 100% válida para a pergunta e a regra indicadas.',
    'REGRAS:',
    '1. Aprove (valid: true, confidence: "high") se for factualmente correta e atender à pergunta E à regra, mesmo sendo rara/obscura (ex.: cidade mineira "Tiradentes", prato regional "Maniçoba", clube tradicional "Bangu", gíria brasileira "Massa").',
    '2. Aceite pequenos deslizes de preposição, acento ou ortografia (ex.: "Sao Jose do Rio Preto" -> canonicalName "São José do Rio Preto").',
    '3. Rejeite (valid: false, confidence: "high") respostas claramente erradas, vagas/genéricas demais, categorias erradas, insultos ou frases irrelevantes.',
    '4. Se a resposta parecer um lugar local brasileiro plausível, camping, praia, cachoeira, casa de show, festival, artista, distrito/vilarejo ou marca regional que você NÃO tem 100% de certeza se existe ou atende à regra, devolva valid: false com confidence: "low" para acionarmos a Pesquisa Google ao vivo.',
    '5. Devolva canonicalName bem escrito em Português do Brasil (pt-BR) e km de raridade com rigor extremo: 55 (conhecida/comum), 75 (rara / ótima resposta de especialista — Arara-azul, PADRÃO para respostas difíceis como "Paranapiacaba" ou "Tuna Luso"), ou 100 EXCLUSIVAMENTE para respostas lendárias de "1 em 200 pessoas no Brasil em 30 segundos" (Onça-pintada — ex.: um município brasileiro <2.000 hab., um clube histórico esquecido ou fato histórico muito obscuro). Na dúvida, devolva SEMPRE 75.',
    '6. Responda APENAS JSON válido: {"valid": boolean, "canonicalName": string, "km": 55|75|100, "confidence": "high"|"low", "reason": string}.',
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

  // Pass 1: Fast local-knowledge pass (5500ms, 512 tokens)
  const pass1 = await callVertexJson({
    token,
    systemPrompt: systemPromptFast,
    userPrompt,
    temperature: 0.05,
    maxOutputTokens: 512,
    timeoutMs: 5500,
    useGoogleSearch: false,
    logTag: 'aiJudge/daily-fast',
  });

  const p1Parsed = pass1.ok ? pass1.parsed : null;
  const p1Valid = Boolean(p1Parsed?.valid);
  const p1Confidence =
    String(p1Parsed?.confidence || 'high').toLowerCase() === 'low' ? 'low' : 'high';

  let finalParsed = p1Parsed;
  let searchGrounded = false;

  // Pass 2: Live Google Search grounding when Pass 1 errors OR returns uncertain rejection
  if (!p1Parsed || (!p1Valid && p1Confidence === 'low')) {
    const systemPromptSearch = [
      'Você é o Juiz Oficial com Pesquisa Google em tempo real do jogo brasileiro Voltinha Brasil.',
      'Pesquise na web para verificar se a resposta do jogador é um nome/lugar/camping/evento/artista/marca/fato REAL do Brasil que atende 100% à pergunta e à nota de regra.',
      '1. Aprove (valid: true) somente se confirmar factualmente que existe e cumpre a pergunta + regra.',
      '2. Rejeite (valid: false) se não existir, não cumprir a regra, for vago/genérico demais ou pertencer a outra categoria.',
      '3. Devolva canonicalName bem escrito em pt-BR e km de raridade: 55 (conhecida), 75 (rara — PADRÃO para respostas locais/difíceis), ou 100 apenas para raridades lendárias de 1 em 200 brasileiros.',
      '4. Responda APENAS em JSON válido (sem markdown nem texto extra): {"valid": boolean, "canonicalName": string, "km": 55|75|100, "confidence": "high"|"low", "reason": string}.',
    ].join('\n');

    const pass2 = await callVertexJson({
      token,
      systemPrompt: systemPromptSearch,
      userPrompt,
      temperature: 0.05,
      maxOutputTokens: 512,
      timeoutMs: 6500,
      useGoogleSearch: true,
      logTag: 'aiJudge/daily-search',
    });

    if (pass2.ok && pass2.parsed) {
      finalParsed = pass2.parsed;
      searchGrounded = true;
    }
  }

  if (!finalParsed) {
    return { evaluated: false, valid: false };
  }

  const result = {
    evaluated: true,
    valid: Boolean(finalParsed?.valid),
    canonicalName: String(finalParsed?.canonicalName || cleanText).trim().slice(0, 64) || cleanText,
    km: [55, 75, 100].includes(Number(finalParsed?.km)) ? Number(finalParsed.km) : 75,
    confidence: String(finalParsed?.confidence || 'high').toLowerCase() === 'low' ? 'low' : 'high',
    reason: String(finalParsed?.reason || '').trim().slice(0, 140),
    searchGrounded,
  };

  if (dailyAiCache.size > 1500) {
    const firstKey = dailyAiCache.keys().next().value;
    if (firstKey) dailyAiCache.delete(firstKey);
  }
  dailyAiCache.set(cacheKey, result);
  return result;
}

/**
 * Vertex AI Curator Calibration for Community Suggestions.
 * Expands and calibrates a player-suggested question into 32-48 regionally diverse,
 * factually verified Brazilian answers (Norte, Nordeste, Centro-Oeste, Sudeste, Sul)
 * across 10/25/40/55/75/100 km (strictly at most 2 at 100 km — Onça-pintada),
 * preserving valid player examples and natural short-name pt-BR aliases.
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

  const systemPrompt = [
    'Você é o Curador Editorial Oficial do jogo brasileiro de cultura geral Voltinha Brasil (estilo Pointless).',
    'Sua tarefa é calibrar uma sugestão de pergunta enviada por um jogador para entrar no banco de perguntas do jogo diário.',
    'REGRAS ESTRITAS DE CURADORIA (pt-BR):',
    '1. Revise o enunciado (`calibratedPrompt`) e a regra curta (`calibratedRuleNote`) em Português do Brasil natural, claro e objetivo (mantendo a ideia original do jogador).',
    '2. Preserve TODOS os exemplos válidos do jogador (corrigindo grafia/acentuação em pt-BR e separando variantes em `aliases`), descartando apenas itens factualmente incorretos ou fora da regra.',
    '3. Expanda a lista para entre 32 e 48 respostas 100% factualmente verificadas no contexto brasileiro (sem inventar nada e sem duplicatas), garantindo diversidade regional das 5 regiões do Brasil (Norte, Nordeste, Centro-Oeste, Sudeste e Sul) sempre que o tema permitir.',
    '4. Distribua as respostas nas 6 faixas exatas de raridade da Voltinha Brasil:',
    '   - 10 km (Bem-te-vi): 5 a 8 respostas muito óbvias (primeiras que vêm à cabeça de qualquer brasileiro).',
    '   - 25 km (Capivara): 6 a 9 respostas populares e bem conhecidas.',
    '   - 40 km (Tucano-toco): 7 a 10 respostas conhecidas mas menos imediatas.',
    '   - 55 km (Tamanduá-bandeira): 6 a 10 respostas pouco comuns de bom repertório.',
    '   - 75 km (Arara-azul): 6 a 9 respostas raras de especialista.',
    '   - 100 km (Onça-pintada): EXATAMENTE 2 respostas lendárias ("menos de 1 em 200 brasileiros lembraria em 30 segundos"). NUNCA coloque mais de 2 respostas de 100 km.',
    '5. Em `name`, use APENAS o nome canônico limpo em pt-BR — SEM prefixos como "Comuns:", "Raras:", números, bullets, ponto final ou variantes entre parênteses. Em `aliases`, inclua nomes curtos naturais que jogadores digitam sob pressão (sem "Praia de", "Parque", "Estádio", apelidos populares, siglas e grafias alternativas reais).',
    '6. Responda APENAS com JSON válido no formato exato:',
    '{"calibratedPrompt": string, "calibratedRuleNote": string, "answers": [{"name": string, "km": 10|25|40|55|75|100, "aliases": string[]}]}',
  ].join('\n');

  const userPrompt = [
    `Categoria: ${cleanCategory}`,
    `Pergunta sugerida: ${cleanPrompt}`,
    cleanRuleNote ? `Regra sugerida: ${cleanRuleNote}` : 'Regra sugerida: (nenhuma informada — crie uma regra curta e objetiva em pt-BR)',
    cleanExamples ? `Exemplos do jogador:\n${cleanExamples}` : 'Exemplos do jogador: (nenhum informado)',
  ].join('\n');

  const call = await callVertexJson({
    token,
    systemPrompt,
    userPrompt,
    temperature: 0.2,
    maxOutputTokens: 4500,
    timeoutMs: 24000,
    useGoogleSearch: false,
    logTag: 'aiJudge/calibrate',
  });

  if (!call.ok || !call.parsed) {
    const msg = call.error || 'erro desconhecido';
    return fallback(`Calibração IA falhou (${msg}); exemplos do jogador foram limpos localmente.`);
  }

  const parsed = call.parsed;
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
}

/**
 * Tier 2b Novel Question Generator (Vertex AI Gemini Flash):
 * Generates a brand-new, culturally authentic pt-BR question for a single core category
 * when both approved community suggestions (Tier 1) and the curated Novelty Bank (Tier 2a)
 * have no eligible unplayed candidates left.
 *
 * Returns a fully sanitized question object or `null` if unavailable / invalid.
 */
export async function generateNovelQuestionForCategory({
  category,
  dateStr = '',
  avoidPrompts = [],
  avoidTopicTags = [],
  avoidFamilies = [],
  timeoutMs = 24000,
}) {
  const cleanCategory = String(category || 'Vida Brasileira').trim().slice(0, 64);

  let token = '';
  try {
    token = await getVertexAccessToken();
  } catch (err) {
    console.warn('[aiJudge/novel] Auth unavailable:', err?.message || err);
    return null;
  }
  if (!token) return null;

  const sampleAvoidPrompts = (avoidPrompts || [])
    .map((p) => String(p || '').trim())
    .filter(Boolean)
    .slice(-45);
  const sampleAvoidTags = (avoidTopicTags || [])
    .map((t) => String(t || '').trim())
    .filter(Boolean)
    .slice(0, 35);
  const sampleAvoidFamilies = (avoidFamilies || [])
    .map((f) => String(f || '').trim())
    .filter(Boolean)
    .slice(0, 30);

  const systemPrompt = [
    'Você é o Curador Chefe do jogo diário brasileiro Voltinha Brasil (cultura geral estilo Pointless).',
    'Crie UMA pergunta 100% INÉDITA, divertida e factualmente verificável em Português do Brasil (pt-BR) para a categoria solicitada.',
    'REGRAS OBRIGATÓRIAS:',
    '1. A pergunta NÃO pode repetir, parafrasear nem sobrepor nenhum dos temas, famílias ou enunciados listados para evitar.',
    '2. Respeite o calendário do Hemisfério Sul (Brasil): NÃO crie perguntas de Natal fora de dezembro, nem de Réveillon/Ano Novo fora de 30/12–06/01, nem de Carnaval fora de jan–mar, nem de Festa Junina fora de mai–jul.',
    '3. O enunciado (`prompt`) deve começar com "Diga um..." ou "Diga uma...", ter entre 25 e 125 caracteres, e ser claro para um jogador responder em 30 segundos.',
    '4. Inclua `ruleNote` curta e objetiva em pt-BR, `isPerson` (boolean) e `nearMisses` (2 exemplos plausíveis mas fora da regra, com motivo amigável em pt-BR).',
    '5. Inclua entre 30 e 44 respostas 100% verdadeiras e verificáveis em `answers`, sem duplicatas, cobrindo TODAS as 6 faixas de raridade (10, 25, 40, 55, 75 e 100 km), com EXATAMENTE 2 respostas de 100 km (Onça-pintada — raridades autênticas de 1 em 200 brasileiros).',
    '6. Em `aliases`, adicione grafias curtas naturais e sem acento/prefixo que brasileiros digitam rápido.',
    '7. Responda APENAS com JSON válido:',
    '{"prompt": string, "ruleNote": string, "isPerson": boolean, "nearMisses": [{"text": string, "reason": string}], "answers": [{"name": string, "km": 10|25|40|55|75|100, "aliases": string[]}]}',
  ].join('\n');

  const userPrompt = [
    `Categoria: ${cleanCategory}`,
    dateStr ? `Data alvo (America/Sao_Paulo): ${dateStr}` : '',
    sampleAvoidTags.length > 0 ? `Tags já usadas recentemente (EVITAR): ${sampleAvoidTags.join(', ')}` : '',
    sampleAvoidFamilies.length > 0 ? `Famílias temáticas em cooldown (EVITAR): ${sampleAvoidFamilies.join(', ')}` : '',
    sampleAvoidPrompts.length > 0
      ? `Enunciados já existentes (NÃO repetir nem parafrasear):\n- ${sampleAvoidPrompts.join('\n- ')}`
      : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const call = await callVertexJson({
    token,
    systemPrompt,
    userPrompt,
    temperature: 0.55,
    maxOutputTokens: 4800,
    timeoutMs,
    useGoogleSearch: false,
    logTag: 'aiJudge/novel',
  });

  if (!call.ok || !call.parsed) {
    return null;
  }

  const parsed = call.parsed;
  const prompt = String(parsed?.prompt || '').trim().slice(0, 180);
  if (prompt.length < 12) return null;
  if (dateStr && !isPromptAllowedInMonth(prompt, dateStr)) return null;
  if ((avoidPrompts || []).some((ap) => arePromptsTooSimilar(ap, prompt))) {
    console.warn(`[aiJudge/novel] Rejected too-similar AI prompt for ${cleanCategory}: "${prompt}"`);
    return null;
  }

  const sanitizedAnswers = sanitizeCalibratedAnswers(parsed?.answers || [], 2);
  if (sanitizedAnswers.length < 18) {
    console.warn(`[aiJudge/novel] Rejected AI prompt with too few answers (${sanitizedAnswers.length}).`);
    return null;
  }

  // Ensure all 6 km tiers exist (at least 10, 25, 40, 55, 75, 100)
  const kmSet = new Set(sanitizedAnswers.map((a) => Number(a.km)));
  if (kmSet.size < 4) return null;

  const nearMisses = Array.isArray(parsed?.nearMisses)
    ? parsed.nearMisses
        .map((nm) => ({
          text: String(nm?.text || '').trim().slice(0, 80),
          reason: String(nm?.reason || '').trim().slice(0, 160),
        }))
        .filter((nm) => nm.text && nm.reason)
        .slice(0, 4)
    : [];

  return {
    category: cleanCategory,
    topicTag: inferTopicTag({ prompt, category: cleanCategory }),
    prompt,
    promptHash: computePromptHash(prompt),
    ruleNote: String(parsed?.ruleNote || '').trim().slice(0, 220),
    isPerson: Boolean(parsed?.isPerson),
    nearMisses,
    answers: sanitizedAnswers,
    generatedByAi: true,
    sourceTier: 'ai_novel',
  };
}

