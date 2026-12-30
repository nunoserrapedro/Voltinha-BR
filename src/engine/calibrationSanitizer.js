/**
 * Pure Option-A answer sanitizer and non-AI fallback parser for community suggestions.
 * Browser-safe (zero Node-only dependencies) so both server-side Vertex AI calibration
 * and client-side JourneyScheduler import use identical sanitization rules.
 */

import { normalizePt } from './matcher.js';

export const VALID_KM_TIERS = [10, 25, 40, 55, 75, 100];
const VALID_KM_SET = new Set(VALID_KM_TIERS);

const LEADING_BULLET_OR_NUMBER_RE =
  /^(?:[-–—•*·‣▪►]+|\(?\d{1,3}\)?[.)\-:]|\b[a-zA-Z]\))\s*/;

const SECTION_PREFIX_RE =
  /^(?:(?:respostas?\s+)?(?:muito\s+)?(?:comuns?|populares?|f[aá]ceis?|f[aá]cil|b[aá]sic[oa]s?|m[eé]di[oa]s?|intermedi[aá]ri[oa]s?|conhecid[oa]s?|curios[oa]s?|dif[ií]ceis?|dif[ií]cil|pouco\s+comuns?|especia(?:l|is)|rar[ií]ssim[oa]s?|rar[oa]s?|lend[aá]ri[oa]s?|on[cç]as?(?:[\s-]+pintadas?)?|linces?|exemplos?|respostas?|sugest[oõ]es?|obs(?:erva[cç][aã]o)?))\s*[:\-–—]\s*/i;

const STANDALONE_SECTION_HEADER_RE =
  /^(?:(?:respostas?\s+)?(?:muito\s+)?(?:comuns?|populares?|f[aá]ceis?|f[aá]cil|b[aá]sic[oa]s?|m[eé]di[oa]s?|intermedi[aá]ri[oa]s?|conhecid[oa]s?|curios[oa]s?|dif[ií]ceis?|dif[ií]cil|pouco\s+comuns?|especia(?:l|is)|rar[ií]ssim[oa]s?|rar[oa]s?|lend[aá]ri[oa]s?|on[cç]as?(?:[\s-]+pintadas?)?|linces?|exemplos?|respostas?|sugest[oõ]es?))\s*[:\-–—]?\s*$/i;

const PAREN_ALIAS_PREFIX_RE =
  /^(?:ou|tamb[eé]m(?:\s+chamado(?:a)?(?:\s+de)?)?|tamb[eé]m\s+conhecido(?:a)?\s+(?:como|por)|aka|vulgo|apelido|sigla|ex\.?:?|isto\s+[eé]|ou\s+seja)\s+/i;

function stripLeadingNoise(raw) {
  let s = String(raw || '').trim();
  let prev = '';
  while (s && s !== prev) {
    prev = s;
    s = s.replace(LEADING_BULLET_OR_NUMBER_RE, '').trim();
    s = s.replace(SECTION_PREFIX_RE, '').trim();
  }
  return s;
}

function stripTrailingAndQuotes(raw) {
  let s = String(raw || '').trim();
  // Strip wrapping quotes if balanced
  if (
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'")) ||
    (s.startsWith('«') && s.endsWith('»')) ||
    (s.startsWith('“') && s.endsWith('”'))
  ) {
    s = s.slice(1, -1).trim();
  }
  // Strip trailing periods, semicolons, commas, colons
  s = s.replace(/[.;,:]+$/g, '').trim();
  return s;
}

function extractParentheticalVariants(rawText) {
  const extractedAliases = [];
  const baseText = String(rawText || '').replace(/\(([^()]+)\)/g, (_full, inner) => {
    const cleanedInner = String(inner || '').trim();
    if (!cleanedInner) return ' ';
    // Split parenthetical content by common separators: " ou ", "/", ",", ";"
    const parts = cleanedInner
      .split(/\s*[,;/]\s*|\s+\bou\b\s+/i)
      .map((part) => {
        let p = String(part || '').trim();
        p = p.replace(PAREN_ALIAS_PREFIX_RE, '').trim();
        p = stripTrailingAndQuotes(p);
        return p;
      })
      .filter((p) => p.length >= 2 && p.length <= 80);

    for (const p of parts) {
      extractedAliases.push(p);
    }
    return ' ';
  });

  const cleanBase = stripTrailingAndQuotes(baseText.replace(/\s+/g, ' ').trim());
  if (!cleanBase && extractedAliases.length > 0) {
    const [first, ...rest] = extractedAliases;
    return { name: first, aliases: rest };
  }
  return { name: cleanBase, aliases: extractedAliases };
}

function cleanSingleAlias(raw) {
  let s = stripLeadingNoise(raw);
  s = s.replace(PAREN_ALIAS_PREFIX_RE, '').trim();
  s = stripTrailingAndQuotes(s);
  s = s.replace(/\s+/g, ' ').trim();
  if (s.length < 2 || s.length > 80) return '';
  if (STANDALONE_SECTION_HEADER_RE.test(s)) return '';
  return s;
}

/**
 * Option-A Answer Sanitizer:
 * - Strips section prefixes ("Comuns:", "Médias:", "Raras:", bullets, numbering) and trailing periods.
 * - Extracts parenthetical variants like "SIS (ou SIS Sachs)" into canonical `name` + `aliases`.
 * - Deduplicates by normalized name (merging aliases).
 * - Validates km tiers (10, 25, 40, 55, 75, 100), sorts ascending by km.
 * - Enforces strictly at most `maxRare` (default 2) seeded 100 km answers (demoting extras to 75 km).
 */
export function sanitizeCalibratedAnswers(rawAnswers, maxRare = 2) {
  if (!Array.isArray(rawAnswers)) return [];

  const byNorm = new Map();
  const orderedKeys = [];

  for (const entry of rawAnswers) {
    const rawName = typeof entry === 'string' ? entry : entry?.name;
    const rawKm = typeof entry === 'string' ? 40 : entry?.km;
    const rawAliases = typeof entry === 'string' ? [] : entry?.aliases;

    if (!rawName || typeof rawName !== 'string') continue;

    const stripped = stripLeadingNoise(rawName);
    if (!stripped || STANDALONE_SECTION_HEADER_RE.test(stripped)) continue;

    const { name: extractedName, aliases: parenAliases } = extractParentheticalVariants(stripped);
    const name = stripTrailingAndQuotes(extractedName.replace(/\s+/g, ' ').trim()).slice(0, 120);
    if (!name || name.length < 2 || STANDALONE_SECTION_HEADER_RE.test(name)) continue;

    const normName = normalizePt(name);
    if (!normName) continue;

    const numericKm = Number(rawKm);
    const km = VALID_KM_SET.has(numericKm) ? numericKm : 40;

    const aliasInputs = [
      ...(Array.isArray(rawAliases)
        ? rawAliases
        : typeof rawAliases === 'string'
          ? rawAliases.split(/[,;/]+/)
          : []),
      ...parenAliases,
    ];

    const cleanedAliases = [];
    const aliasNorms = new Set([normName]);
    for (const al of aliasInputs) {
      const cleaned = cleanSingleAlias(al);
      if (!cleaned) continue;
      const nAl = normalizePt(cleaned);
      if (!nAl || aliasNorms.has(nAl)) continue;
      aliasNorms.add(nAl);
      cleanedAliases.push(cleaned);
    }

    if (byNorm.has(normName)) {
      const existing = byNorm.get(normName);
      // Keep the more conservative (lower) rarity km when duplicates collide
      existing.km = Math.min(existing.km, km);
      const existingNorms = new Set([
        normName,
        ...existing.aliases.map((a) => normalizePt(a)).filter(Boolean),
      ]);
      for (const al of cleanedAliases) {
        const nAl = normalizePt(al);
        if (nAl && !existingNorms.has(nAl)) {
          existingNorms.add(nAl);
          existing.aliases.push(al);
        }
      }
    } else {
      const record = { name, km, aliases: cleanedAliases };
      byNorm.set(normName, record);
      orderedKeys.push(normName);
    }
  }

  const list = orderedKeys.map((k) => byNorm.get(k));

  // Sort ascending by km first so demotion preserves the deepest rare cuts at the end
  list.sort((a, b) => a.km - b.km);

  // Enforce strictly at most maxRare seeded 100 km answers; demote extras to 75 km
  const rareCap = Math.max(0, Number.isFinite(Number(maxRare)) ? Math.floor(Number(maxRare)) : 2);
  const rareIndices = [];
  list.forEach((item, idx) => {
    if (item.km === 100) rareIndices.push(idx);
  });
  if (rareIndices.length > rareCap) {
    const demoteCount = rareIndices.length - rareCap;
    for (let i = 0; i < demoteCount; i++) {
      list[rareIndices[i]].km = 75;
    }
    list.sort((a, b) => a.km - b.km);
  }

  return list;
}

function detectTierFromHeader(text) {
  const n = normalizePt(text);
  if (!n) return null;
  if (/^(?:respostas\s+)?(?:rarissim|onca|lince|lendari|100\s*km)/.test(n)) return 100;
  if (/^(?:respostas\s+)?rar[oa]s?/.test(n)) return 100;
  if (/^(?:respostas\s+)?(?:dificeis|dificil|pouco\s+comun|especia)/.test(n)) return 55;
  if (/^(?:respostas\s+)?(?:medi|intermediari|conhecid|curios)/.test(n)) return 40;
  if (/^(?:respostas\s+)?(?:muito\s+)?(?:comu|popular|faceis|facil|basic)/.test(n)) return 10;
  return null;
}

/**
 * Splits a string on `,` or `;` while ignoring separators inside parentheses `(...)`.
 */
function splitRespectingParens(text) {
  const out = [];
  let buf = '';
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '(') {
      depth++;
      buf += ch;
    } else if (ch === ')') {
      depth = Math.max(0, depth - 1);
      buf += ch;
    } else if ((ch === ',' || ch === ';') && depth === 0) {
      const piece = buf.trim();
      if (piece) out.push(piece);
      buf = '';
    } else {
      buf += ch;
    }
  }
  const tail = buf.trim();
  if (tail) out.push(tail);
  return out;
}

/**
 * Clean non-AI fallback parser for player-submitted `exampleAnswers`.
 * Respects section headers ("Comuns:", "Médias:", "Difíceis:", "Raras:", "Raríssimas:"),
 * extracts parenthetical aliases, and passes everything through `sanitizeCalibratedAnswers`.
 */
export function parseExampleAnswersFallback(exampleAnswers) {
  const raw = String(exampleAnswers || '').trim();
  if (!raw) return [];

  // Normalize inline semicolon-separated section headers onto separate lines
  const normalizedLines = raw
    .replace(/;\s*(?=(?:muito\s+)?(?:comuns?|populares?|m[eé]di[oa]s?|dif[ií]ceis?|rar[ií]ssim[oa]s?|rar[oa]s?)\s*:)/gi, '\n')
    .split(/\r?\n/);

  let activeTierKm = null;
  let sawAnySectionHeader = false;
  const parsedItems = [];

  for (const rawLine of normalizedLines) {
    let line = String(rawLine || '').trim();
    if (!line) continue;

    // Strip leading bullets/numbering to inspect potential section prefix
    line = line.replace(LEADING_BULLET_OR_NUMBER_RE, '').trim();
    if (!line) continue;

    // Check if the line starts with a section label like "Comuns: A, B" or standalone "Raras:"
    const headerMatch = line.match(SECTION_PREFIX_RE);
    if (headerMatch) {
      const detected = detectTierFromHeader(headerMatch[0]);
      if (detected !== null) {
        activeTierKm = detected;
        sawAnySectionHeader = true;
      }
      line = line.slice(headerMatch[0].length).trim();
      if (!line) continue;
    } else if (STANDALONE_SECTION_HEADER_RE.test(line)) {
      const detected = detectTierFromHeader(line);
      if (detected !== null) {
        activeTierKm = detected;
        sawAnySectionHeader = true;
      }
      continue;
    }

    const parts = splitRespectingParens(line);
    for (const part of parts) {
      // Handle explicit pipe format if curator/player pasted "Name | km | alias1, alias2"
      if (part.includes('|')) {
        const pipeParts = part.split('|').map((p) => p.trim());
        const pName = pipeParts[0];
        const pKm = Number(pipeParts[1]);
        const pAliases = pipeParts[2]
          ? pipeParts[2].split(',').map((a) => a.trim()).filter(Boolean)
          : [];
        if (pName) {
          parsedItems.push({
            name: pName,
            km: VALID_KM_SET.has(pKm) ? pKm : activeTierKm,
            aliases: pAliases,
          });
        }
        continue;
      }

      // Check inline section prefix inside a comma/semicolon-separated chunk
      const inlineHeader = part.match(SECTION_PREFIX_RE);
      let chunk = part;
      if (inlineHeader) {
        const detected = detectTierFromHeader(inlineHeader[0]);
        if (detected !== null) {
          activeTierKm = detected;
          sawAnySectionHeader = true;
        }
        chunk = part.slice(inlineHeader[0].length).trim();
      }
      if (!chunk || STANDALONE_SECTION_HEADER_RE.test(chunk)) continue;

      parsedItems.push({
        name: chunk,
        km: activeTierKm,
        aliases: [],
      });
    }
  }

  // Assign smooth progressive tiers for unlabeled items
  const unlabeled = parsedItems.filter((item) => item.km === null);
  const totalUnlabeled = unlabeled.length;
  unlabeled.forEach((item, idx) => {
    if (sawAnySectionHeader) {
      item.km = 40;
    } else if (totalUnlabeled <= VALID_KM_TIERS.length) {
      item.km = VALID_KM_TIERS[Math.min(VALID_KM_TIERS.length - 1, idx)];
    } else {
      const bucket = Math.min(
        VALID_KM_TIERS.length - 1,
        Math.floor((idx * VALID_KM_TIERS.length) / totalUnlabeled)
      );
      item.km = VALID_KM_TIERS[bucket];
    }
  });

  return sanitizeCalibratedAnswers(parsedItems, 2);
}
