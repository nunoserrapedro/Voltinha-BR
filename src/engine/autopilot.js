/**
 * 3-Tier Novelty-First Autopilot Engine for Voltinha Brasil.
 *
 * Strict per-category cascade for filling daily journey slots:
 *   Tier 1:  Approved community suggestions (`status === 'approved'`, FIFO, credited)
 *   Tier 2a: Unplayed Curated Novelty Reserve Bank (`NOVELTY_BANK`, 42 Brazilian questions)
 *   Tier 2b: Vertex AI Novel Question (`generateNovelQuestionForCategory`)
 *   Tier 3:  Strictly gated non-special classic fallback (NEVER pulls `isSpecial` or `isSub15` packs)
 */

import { CATEGORIES } from '../data/categories.js';
import { SEED_JOURNEYS } from '../data/journeys.js';
import { NOVELTY_BANK } from '../data/noveltyBank.js';
import { generateNovelQuestionForCategory } from './aiJudge.js';
import {
  DEFAULT_COOLDOWN_DAYS,
  FUZZY_SIMILARITY_COOLDOWN_DAYS,
  PROMPT_REUSE_COOLDOWN_DAYS,
  SUPER_FAMILY_COOLDOWN_DAYS,
  arePromptsTooSimilar,
  computePromptHash,
  daysApartAbs,
  getSuperFamilyCooldownMap,
  getTopicCooldownMap,
  getTopicFamily,
  inferTopicTag,
  isPromptAllowedInMonth,
  matchKnownTopicTag,
} from './scheduler.js';

export const AUTOPILOT_CORE_CATEGORIES = [...CATEGORIES];

function deterministicHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function normalizeCategory(rawCat) {
  const cat = String(rawCat || '').trim();
  if (AUTOPILOT_CORE_CATEGORIES.includes(cat)) return cat;
  if (cat === 'Geografia & Território') return 'Geografia';
  if (cat === 'Gastronomia') return 'Vida Brasileira';
  return null;
}

function sanitizeAnswersList(answers, question, calibrateAnswerKm) {
  const validKms = new Set([10, 25, 40, 55, 75, 100]);
  return (Array.isArray(answers) ? answers : [])
    .map((a) => {
      const name = String(a?.name || '').trim().slice(0, 120);
      if (!name) return null;
      const aliases = Array.isArray(a?.aliases)
        ? a.aliases.map((al) => String(al || '').trim()).filter(Boolean)
        : [];
      const rawKm = calibrateAnswerKm ? calibrateAnswerKm(question, a) : Number(a?.km);
      const km = validKms.has(Number(rawKm)) ? Number(rawKm) : 40;
      return { name, aliases, km };
    })
    .filter(Boolean);
}

/**
 * Builds Autopilot slots for all unfilled core categories on `targetDate`
 * using the strict Novelty-First 3-tier cascade.
 */
export async function buildNovelAutopilotSlotsForDate({
  targetDate,
  existingJourneys = [],
  approvedSuggestions = [],
  filledSlotIndices = new Set(),
  existingPrompts = [],
  cooldownDays = DEFAULT_COOLDOWN_DAYS,
  allowAiGeneration = true,
  generateNovelQuestion = generateNovelQuestionForCategory,
  calibrateAnswerKm = null,
}) {
  const filledSet =
    filledSlotIndices instanceof Set
      ? new Set(filledSlotIndices)
      : new Set(Array.isArray(filledSlotIndices) ? filledSlotIndices : []);

  const nonSub15Journeys = (existingJourneys || []).filter(
    (j) => j && !j.isSub15 && !j.isThemedPack
  );
  const regularDailyJourneys = nonSub15Journeys
    .filter((j) => !j.isSpecial && j.dateStr)
    .sort((a, b) => (a.dateStr || '').localeCompare(b.dateStr || ''));

  const effectiveCooldown = Math.max(1, Math.min(180, Number(cooldownDays) || DEFAULT_COOLDOWN_DAYS));
  const effectiveSuperFamilyCooldown = Math.min(effectiveCooldown, SUPER_FAMILY_COOLDOWN_DAYS);
  const effectiveFuzzyCooldown = Math.max(effectiveCooldown, FUZZY_SIMILARITY_COOLDOWN_DAYS);
  const effectivePromptReuseCooldown = Math.max(effectiveCooldown, PROMPT_REUSE_COOLDOWN_DAYS);

  const cooldownMap = getTopicCooldownMap(targetDate, nonSub15Journeys, effectiveCooldown);
  const superFamilyMap = getSuperFamilyCooldownMap(
    targetDate,
    nonSub15Journeys,
    effectiveSuperFamilyCooldown
  );

  // Track historical prompt hashes, last-used dates, and closest gaps across regular daily + special history
  const playedDailyHashes = new Set();
  const lastUsedByPrompt = new Map();
  const closestGapByPrompt = new Map();
  const historicalPrompts = [];

  for (const j of nonSub15Journeys) {
    const gap = daysApartAbs(j.dateStr, targetDate);
    for (const q of j.questions || []) {
      const ph = q.promptHash || computePromptHash(q.prompt || '');
      if (!ph) continue;
      historicalPrompts.push({
        prompt: q.prompt,
        hash: ph,
        dateStr: j.dateStr,
        daysApart: gap,
        isSpecial: Boolean(j.isSpecial),
      });
      if (!j.isSpecial) {
        playedDailyHashes.add(ph);
        const prevDate = lastUsedByPrompt.get(ph);
        if (!prevDate || (j.dateStr && j.dateStr > prevDate)) {
          lastUsedByPrompt.set(ph, j.dateStr);
        }
      }
      const prevGap = closestGapByPrompt.get(ph);
      if (prevGap === undefined || gap < prevGap) {
        closestGapByPrompt.set(ph, gap);
      }
    }
  }

  const usedPromptHashes = new Set();
  const usedPrompts = [];
  const usedTopicTags = new Set();
  const usedFamilies = new Set();

  for (const p of Array.isArray(existingPrompts) ? existingPrompts : []) {
    const cleanP = String(p || '').trim();
    const h = computePromptHash(cleanP);
    if (h) {
      usedPromptHashes.add(h);
      usedPrompts.push(cleanP);
    }
  }

  const hasRecentFuzzyCollision = (candidatePrompt, maxGap = effectiveFuzzyCooldown) => {
    if (usedPrompts.some((up) => arePromptsTooSimilar(up, candidatePrompt))) {
      return true;
    }
    return historicalPrompts.some(
      (hp) => hp.daysApart < maxGap && arePromptsTooSimilar(hp.prompt, candidatePrompt)
    );
  };

  // Pre-group Tier 1 approved community suggestions (FIFO by approvedAt / createdAt)
  const suggestionsByCat = new Map(AUTOPILOT_CORE_CATEGORIES.map((c) => [c, []]));
  const eligibleSuggestions = [...(approvedSuggestions || [])]
    .filter((sg) => sg && sg.status === 'approved')
    .sort((a, b) =>
      String(a.approvedAt || a.createdAt || '').localeCompare(
        String(b.approvedAt || b.createdAt || '')
      )
    );
  for (const sg of eligibleSuggestions) {
    const cat = normalizeCategory(sg.category);
    if (!cat) continue;
    const prompt = String(sg.calibratedPrompt || sg.prompt || '').trim();
    const ans = Array.isArray(sg.calibratedAnswers) ? sg.calibratedAnswers : [];
    if (prompt.length < 8 || ans.length < 5) continue;
    suggestionsByCat.get(cat).push(sg);
  }

  // Pre-group Tier 2a Curated Novelty Reserve Bank
  const noveltyByCat = new Map(AUTOPILOT_CORE_CATEGORIES.map((c) => [c, []]));
  for (const nq of NOVELTY_BANK) {
    const cat = normalizeCategory(nq.category);
    if (!cat) continue;
    const ph = computePromptHash(nq.prompt || '');
    if (!ph) continue;
    noveltyByCat.get(cat).push({
      ...nq,
      category: cat,
      topicTag: inferTopicTag({ ...nq, category: cat }),
      _promptHash: ph,
    });
  }

  // Pre-group Tier 3 strictly non-special, non-Sub15 classic SEED_JOURNEYS fallback pool
  const fallbackByCat = new Map(AUTOPILOT_CORE_CATEGORIES.map((c) => [c, []]));
  const seenFallbackHashes = new Set();
  for (const sj of SEED_JOURNEYS) {
    // STRICT RULE: NEVER pull special or sub15 packs into regular daily fallback
    if (sj.isSpecial || sj.isSub15 || sj.isThemedPack) continue;
    for (const q of sj.questions || []) {
      const cat = normalizeCategory(q.category);
      if (!cat) continue;
      const ph = computePromptHash(q.prompt || '');
      if (!ph || seenFallbackHashes.has(ph)) continue;
      seenFallbackHashes.add(ph);
      fallbackByCat.get(cat).push({
        ...q,
        category: cat,
        topicTag: inferTopicTag({ ...q, category: cat }),
        _promptHash: ph,
        _lastUsed: lastUsedByPrompt.get(ph) || '0000-00-00',
        _closestGap: closestGapByPrompt.has(ph) ? closestGapByPrompt.get(ph) : 9999,
      });
    }
  }

  const slots = [];
  const consumedSuggestionIds = [];

  for (let ci = 0; ci < AUTOPILOT_CORE_CATEGORIES.length; ci++) {
    if (filledSet.has(ci)) continue;
    const cat = AUTOPILOT_CORE_CATEGORIES[ci];

    let chosenSlot = null;

    // -----------------------------------------------------------------------
    // TIER 1: Approved Community Suggestions (FIFO, credited)
    // -----------------------------------------------------------------------
    const catSuggestions = suggestionsByCat.get(cat) || [];
    for (const sg of catSuggestions) {
      if (consumedSuggestionIds.includes(sg.id)) continue;
      const prompt = String(sg.calibratedPrompt || sg.prompt || '').trim();
      const ph = computePromptHash(prompt);
      if (!ph || usedPromptHashes.has(ph) || playedDailyHashes.has(ph)) continue;
      if (!isPromptAllowedInMonth(prompt, targetDate)) continue;
      if (hasRecentFuzzyCollision(prompt)) continue;

      const tag =
        sg.topicTag ||
        matchKnownTopicTag(prompt) ||
        `community:${sg.id || ph.slice(0, 20)}`;
      const family = getTopicFamily(tag);
      if (cooldownMap[tag] || superFamilyMap[family] || usedTopicTags.has(tag) || usedFamilies.has(family)) {
        continue;
      }

      const creditParts = [sg.authorName, sg.district]
        .map((v) => String(v || '').trim())
        .filter(Boolean);
      const answers = sanitizeAnswersList(sg.calibratedAnswers, sg, calibrateAnswerKm);
      if (answers.length < 5) continue;

      chosenSlot = {
        slotIndex: ci,
        category: cat,
        topicTag: tag,
        prompt,
        promptHash: ph,
        ruleNote: String(sg.calibratedRuleNote ?? sg.ruleNote ?? '').trim(),
        isPerson: Boolean(sg.isPerson),
        suggestedBy: creditParts.join(' · '),
        sourceSuggestionId: sg.id || '',
        fromCuratedBank: false,
        sourceTier: 'community_suggestion',
        nearMisses: Array.isArray(sg.nearMisses) ? sg.nearMisses : [],
        answers,
      };
      if (sg.id) consumedSuggestionIds.push(sg.id);
      break;
    }

    // -----------------------------------------------------------------------
    // TIER 2a: Unplayed Curated Novelty Reserve Bank (42 questions)
    // -----------------------------------------------------------------------
    if (!chosenSlot) {
      const unplayedNovel = (noveltyByCat.get(cat) || []).filter(
        (nq) =>
          !playedDailyHashes.has(nq._promptHash) &&
          !usedPromptHashes.has(nq._promptHash) &&
          isPromptAllowedInMonth(nq.prompt, targetDate) &&
          !hasRecentFuzzyCollision(nq.prompt)
      );

      if (unplayedNovel.length > 0) {
        const cleanNovel = unplayedNovel.filter((nq) => {
          const fam = getTopicFamily(nq.topicTag);
          return (
            !cooldownMap[nq.topicTag] &&
            !superFamilyMap[fam] &&
            !usedTopicTags.has(nq.topicTag) &&
            !usedFamilies.has(fam)
          );
        });
        const tagOkNovel = unplayedNovel.filter(
          (nq) => !cooldownMap[nq.topicTag] && !usedTopicTags.has(nq.topicTag)
        );
        const pickPool =
          cleanNovel.length > 0
            ? cleanNovel
            : tagOkNovel.length > 0
              ? tagOkNovel
              : unplayedNovel;

        pickPool.sort((a, b) => {
          const ha = deterministicHash(`${targetDate}:novel:${cat}:${a._promptHash}`);
          const hb = deterministicHash(`${targetDate}:novel:${cat}:${b._promptHash}`);
          return ha - hb;
        });

        const picked = pickPool[0];
        chosenSlot = {
          slotIndex: ci,
          category: cat,
          topicTag: picked.topicTag,
          prompt: picked.prompt,
          promptHash: picked._promptHash,
          ruleNote: String(picked.ruleNote || '').trim(),
          isPerson: Boolean(picked.isPerson),
          suggestedBy: String(picked.suggestedBy || '').trim(),
          sourceSuggestionId: '',
          fromCuratedBank: true,
          fromNoveltyBank: true,
          sourceTier: 'novelty_bank',
          lastUsedDateStr: null,
          nearMisses: Array.isArray(picked.nearMisses) ? picked.nearMisses : [],
          answers: sanitizeAnswersList(picked.answers, picked, calibrateAnswerKm),
        };
      }
    }

    // -----------------------------------------------------------------------
    // TIER 2b: Vertex AI Novel Question Generator
    // -----------------------------------------------------------------------
    if (!chosenSlot && allowAiGeneration && typeof generateNovelQuestion === 'function') {
      try {
        const avoidPrompts = [
          ...usedPrompts,
          ...historicalPrompts.map((hp) => hp.prompt),
          ...(noveltyByCat.get(cat) || []).map((nq) => nq.prompt),
        ];
        const avoidTopicTags = Array.from(new Set([...Object.keys(cooldownMap), ...usedTopicTags]));
        const avoidFamilies = Array.from(new Set([...Object.keys(superFamilyMap), ...usedFamilies]));

        const aiQ = await generateNovelQuestion({
          category: cat,
          dateStr: targetDate,
          avoidPrompts,
          avoidTopicTags,
          avoidFamilies,
        });

        if (aiQ && aiQ.prompt && Array.isArray(aiQ.answers) && aiQ.answers.length >= 10) {
          const ph = aiQ.promptHash || computePromptHash(aiQ.prompt);
          if (
            ph &&
            !playedDailyHashes.has(ph) &&
            !usedPromptHashes.has(ph) &&
            isPromptAllowedInMonth(aiQ.prompt, targetDate) &&
            !hasRecentFuzzyCollision(aiQ.prompt)
          ) {
            const tag = inferTopicTag({ ...aiQ, category: cat });
            chosenSlot = {
              slotIndex: ci,
              category: cat,
              topicTag: tag,
              prompt: aiQ.prompt,
              promptHash: ph,
              ruleNote: String(aiQ.ruleNote || '').trim(),
              isPerson: Boolean(aiQ.isPerson),
              suggestedBy: '',
              sourceSuggestionId: '',
              fromCuratedBank: false,
              generatedByAi: true,
              sourceTier: 'ai_novel',
              lastUsedDateStr: null,
              nearMisses: Array.isArray(aiQ.nearMisses) ? aiQ.nearMisses : [],
              answers: sanitizeAnswersList(aiQ.answers, aiQ, calibrateAnswerKm),
            };
          }
        }
      } catch (err) {
        console.warn(`[autopilot] Tier 2b AI novel generation failed for ${cat}:`, err?.message || err);
      }
    }

    // -----------------------------------------------------------------------
    // TIER 3: Strictly Gated Non-Special Classic Fallback
    // -----------------------------------------------------------------------
    if (!chosenSlot) {
      const available = (fallbackByCat.get(cat) || []).filter(
        (c) =>
          !usedPromptHashes.has(c._promptHash) &&
          isPromptAllowedInMonth(c.prompt, targetDate) &&
          !usedPrompts.some((up) => arePromptsTooSimilar(up, c.prompt))
      );

      if (available.length > 0) {
        const tierStrict = available.filter((c) => {
          const fam = getTopicFamily(c.topicTag);
          return (
            c._closestGap >= effectivePromptReuseCooldown &&
            !hasRecentFuzzyCollision(c.prompt) &&
            !cooldownMap[c.topicTag] &&
            !superFamilyMap[fam] &&
            !usedTopicTags.has(c.topicTag) &&
            !usedFamilies.has(fam)
          );
        });
        const tierPromptAndTag = available.filter(
          (c) =>
            c._closestGap >= effectivePromptReuseCooldown &&
            !cooldownMap[c.topicTag] &&
            !usedTopicTags.has(c.topicTag)
        );
        const tierCooldownOk = available.filter(
          (c) => c._closestGap >= effectiveCooldown && !usedTopicTags.has(c.topicTag)
        );
        const pickPool =
          tierStrict.length > 0
            ? tierStrict
            : tierPromptAndTag.length > 0
              ? tierPromptAndTag
              : tierCooldownOk.length > 0
                ? tierCooldownOk
                : available;

        pickPool.sort((a, b) => {
          const lruCmp = a._lastUsed.localeCompare(b._lastUsed);
          if (lruCmp !== 0) return lruCmp;
          const gapCmp = b._closestGap - a._closestGap;
          if (gapCmp !== 0) return gapCmp;
          const ha = deterministicHash(`${targetDate}:fallback:${cat}:${a._promptHash}`);
          const hb = deterministicHash(`${targetDate}:fallback:${cat}:${b._promptHash}`);
          return ha - hb;
        });

        const picked = pickPool[0];
        chosenSlot = {
          slotIndex: ci,
          category: cat,
          topicTag: picked.topicTag,
          prompt: picked.prompt,
          promptHash: picked._promptHash,
          ruleNote: String(picked.ruleNote || '').trim(),
          isPerson: Boolean(picked.isPerson),
          suggestedBy: String(picked.suggestedBy || '').trim(),
          sourceSuggestionId: '',
          fromCuratedBank: true,
          sourceTier: 'curated_fallback',
          lastUsedDateStr: picked._lastUsed === '0000-00-00' ? null : picked._lastUsed,
          nearMisses: Array.isArray(picked.nearMisses) ? picked.nearMisses : [],
          answers: sanitizeAnswersList(picked.answers, picked, calibrateAnswerKm),
        };
      }
    }

    if (chosenSlot) {
      usedPromptHashes.add(chosenSlot.promptHash);
      usedPrompts.push(chosenSlot.prompt);
      usedTopicTags.add(chosenSlot.topicTag);
      usedFamilies.add(getTopicFamily(chosenSlot.topicTag));
      slots.push(chosenSlot);
    }
  }

  return {
    dateStr: targetDate,
    cooldownDays: effectiveCooldown,
    slots,
    consumedSuggestionIds,
    dailyHistoryCount: regularDailyJourneys.length,
  };
}
