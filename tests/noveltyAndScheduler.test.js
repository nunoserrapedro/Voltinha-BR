import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { CATEGORIES } from '../src/data/categories.js';
import { SEED_JOURNEYS } from '../src/data/journeys.js';
import { NEW_YEAR_2027_JOURNEY } from '../src/data/newYear2027Journey.js';
import { NOVELTY_BANK } from '../src/data/noveltyBank.js';
import { normalizePt } from '../src/engine/matcher.js';
import {
  DEFAULT_COOLDOWN_DAYS,
  FUZZY_SIMILARITY_COOLDOWN_DAYS,
  PROMPT_REUSE_COOLDOWN_DAYS,
  SUPER_FAMILY_COOLDOWN_DAYS,
  TOPIC_TAGS,
  addDaysToDateStr,
  arePromptsTooSimilar,
  computePromptHash,
  computePromptSimilarity,
  extractPromptKeywords,
  getDailyJourneyNumberForDate,
  getSuggestedRouteForDate,
  getTopicFamily,
  isPromptAllowedInMonth,
  validateCandidateJourney,
} from '../src/engine/scheduler.js';
import { buildNovelAutopilotSlotsForDate } from '../src/engine/autopilot.js';

describe('New Year 2027 Edition (#016 — 2027-01-01)', () => {
  it('is included in SEED_JOURNEYS with exact chronological number and valid Brazilian answers', () => {
    const seeded = SEED_JOURNEYS.find((j) => j.id === '016');
    assert.ok(seeded, 'SEED_JOURNEYS must include id 016');
    assert.equal(seeded.number, 16);
    assert.equal(seeded.dateStr, '2027-01-01');
    assert.equal(seeded.routeId, getSuggestedRouteForDate('2027-01-01'));
    assert.equal(seeded.questions.length, 7);

    const expectedCats = [...CATEGORIES];
    const actualCats = seeded.questions.map((q) => q.category);
    assert.deepEqual(actualCats, expectedCats);

    for (const q of seeded.questions) {
      assert.ok(q.answers.length >= 25, `NY2027 "${q.prompt}" must have >= 25 answers`);
      const kms = new Set(q.answers.map((a) => a.km));
      for (const tier of [10, 25, 40, 55, 75, 100]) {
        assert.ok(kms.has(tier), `NY2027 "${q.prompt}" missing km tier ${tier}`);
      }
      const lynxCount = q.answers.filter((a) => a.km === 100).length;
      assert.ok(lynxCount <= 2, `NY2027 "${q.prompt}" has ${lynxCount} 100km answers (> 2)`);

      const seenNames = new Set();
      for (const a of q.answers) {
        const norm = normalizePt(a.name);
        assert.ok(!seenNames.has(norm), `Duplicate answer "${a.name}" in NY2027 "${q.prompt}"`);
        seenNames.add(norm);
      }
    }

    const existingBefore2027 = SEED_JOURNEYS.filter((j) => j.id !== '016');
    const validation = validateCandidateJourney(
      { dateStr: NEW_YEAR_2027_JOURNEY.dateStr, questions: NEW_YEAR_2027_JOURNEY.questions },
      existingBefore2027
    );
    assert.equal(validation.valid, true, `Validation errors: ${validation.errors.join('; ')}`);
    assert.equal(validation.errors.length, 0);
  });
});

describe('42-Question Curated Novelty Reserve Bank', () => {
  it('contains 42 questions (6 per core category) with >=25 answers, all 6 km tiers, 0 duplicates, and 0 fuzzy collisions', () => {
    assert.equal(NOVELTY_BANK.length, 42);

    const byCat = Object.fromEntries(CATEGORIES.map((c) => [c, 0]));
    const allSeedPrompts = [];
    for (const j of SEED_JOURNEYS) {
      for (const q of j.questions || []) {
        allSeedPrompts.push({ id: j.id, prompt: q.prompt });
      }
    }

    const bankHashes = new Set();
    const bankPrompts = [];

    for (const q of NOVELTY_BANK) {
      assert.ok(CATEGORIES.includes(q.category), `Unknown category ${q.category}`);
      byCat[q.category] += 1;
      assert.ok(q.topicTag, `Missing topicTag on "${q.prompt}"`);
      assert.ok(q.answers.length >= 25, `"${q.prompt}" has only ${q.answers.length} answers`);

      const kms = new Set(q.answers.map((a) => a.km));
      for (const tier of [10, 25, 40, 55, 75, 100]) {
        assert.ok(kms.has(tier), `"${q.prompt}" missing km tier ${tier}`);
      }
      const c100 = q.answers.filter((a) => a.km === 100).length;
      assert.ok(c100 <= 2, `"${q.prompt}" has ${c100} answers at 100 km (> 2)`);

      const seenAns = new Set();
      for (const a of q.answers) {
        const norm = normalizePt(a.name);
        assert.ok(!seenAns.has(norm), `Duplicate answer "${a.name}" in "${q.prompt}"`);
        seenAns.add(norm);
      }

      const h = computePromptHash(q.prompt);
      assert.ok(!bankHashes.has(h), `Duplicate prompt hash in NOVELTY_BANK: "${q.prompt}"`);
      bankHashes.add(h);

      for (const sp of allSeedPrompts) {
        assert.equal(
          arePromptsTooSimilar(sp.prompt, q.prompt),
          false,
          `NOVELTY_BANK "${q.prompt}" collided with SEED ${sp.id} "${sp.prompt}"`
        );
      }
      for (const bp of bankPrompts) {
        assert.equal(
          arePromptsTooSimilar(bp, q.prompt),
          false,
          `NOVELTY_BANK "${q.prompt}" collided with "${bp}"`
        );
      }
      bankPrompts.push(q.prompt);

      // Must be evergreen across Southern Hemisphere seasons
      assert.equal(isPromptAllowedInMonth(q.prompt, '2027-01-15'), true);
      assert.equal(isPromptAllowedInMonth(q.prompt, '2027-04-15'), true);
      assert.equal(isPromptAllowedInMonth(q.prompt, '2027-07-15'), true);
      assert.equal(isPromptAllowedInMonth(q.prompt, '2027-10-15'), true);
    }

    for (const c of CATEGORIES) {
      assert.equal(byCat[c], 6, `Category "${c}" expected 6 novelty questions, got ${byCat[c]}`);
    }
  });
});

describe('Scheduler — deterministic numbering, cooldowns, super-families, fuzzy similarity & BR seasonality', () => {
  it('enforces raised Novelty-First cooldown constants', () => {
    assert.equal(DEFAULT_COOLDOWN_DAYS, 60);
    assert.equal(PROMPT_REUSE_COOLDOWN_DAYS, 180);
    assert.equal(SUPER_FAMILY_COOLDOWN_DAYS, 30);
    assert.equal(FUZZY_SIMILARITY_COOLDOWN_DAYS, 120);
  });

  it('assigns deterministic chronological edition numbers even when future dates are scheduled out of order', () => {
    const base = SEED_JOURNEYS.filter((j) => j.id !== '016');
    assert.equal(getDailyJourneyNumberForDate('2026-12-31', base), 15);
    assert.equal(getDailyJourneyNumberForDate('2027-01-01', base), 16);
    assert.equal(getDailyJourneyNumberForDate('2027-01-10', base), 25);

    // Schedule 2027-01-10 first as #025, then schedule earlier date 2027-01-05 -> MUST be #020 (NOT #026!)
    const withJan10 = [
      ...base,
      { id: '025', number: 25, dateStr: '2027-01-10', isSpecial: false, isSub15: false },
    ];
    assert.equal(getDailyJourneyNumberForDate('2027-01-05', withJan10), 20);

    // Collision-safe fallback if #020 is already occupied by a legacy misaligned journey
    const withCollision = [
      ...withJan10,
      { id: '020', number: 20, dateStr: '2027-01-04', isSpecial: false, isSub15: false },
    ];
    assert.equal(getDailyJourneyNumberForDate('2027-01-05', withCollision), 26);
  });

  it('maps overlapping Classic & Special tags into canonical super-families', () => {
    assert.equal(getTopicFamily('geografia:praias-br'), getTopicFamily('praias:rio'));
    assert.equal(getTopicFamily('praias:rio'), getTopicFamily('praias:nordeste'));
    assert.equal(getTopicFamily('vida:boteco-petiscos'), getTopicFamily('sabores:boteco'));
    assert.equal(getTopicFamily('vida:doces'), getTopicFamily('natal:doces'));
    assert.equal(getTopicFamily('vida:doces'), getTopicFamily('sabores:doces-fazenda'));
    assert.equal(getTopicFamily('geral:queijos-laticinios'), getTopicFamily('sabores:queijos'));
    assert.equal(getTopicFamily('vida:natal-br'), getTopicFamily('natal:ceia'));

    for (const tag of TOPIC_TAGS) {
      assert.ok(getTopicFamily(tag.id).startsWith('family:'), `Missing family for ${tag.id}`);
    }
  });

  it('detects reworded and parenthetical duplicate prompts via fuzzy similarity', () => {
    const kw = extractPromptKeywords('Diga uma praia famosa do Brasil (com ou sem quiosque)');
    assert.deepEqual(kw, ['praia']);

    assert.equal(
      arePromptsTooSimilar(
        'Diga um doce ou sobremesa típica brasileira',
        'Cite uma sobremesa ou doce clássico do Brasil (de padaria ou festa)'
      ),
      true
    );
    const sim = computePromptSimilarity(
      'Diga um petisco ou porção clássica de boteco no Brasil',
      'Diga um petisco clássico de boteco brasileiro'
    );
    assert.ok(sim.sharedCount >= 2 && (sim.jaccard >= 0.45 || sim.overlap >= 0.65));
    assert.equal(
      arePromptsTooSimilar(
        'Diga um petisco ou porção clássica de boteco no Brasil',
        'Diga um petisco clássico de boteco brasileiro'
      ),
      true
    );
    assert.equal(
      arePromptsTooSimilar(
        'Diga uma capital europeia famosa',
        'Diga um feriado nacional ou data cívica histórica do Brasil'
      ),
      false
    );
  });

  it('enforces Brazilian Southern Hemisphere seasonality rules', () => {
    // Natal -> Dec only
    assert.equal(isPromptAllowedInMonth('Diga um prato da Ceia de Natal no Brasil', '2027-12-15'), true);
    assert.equal(isPromptAllowedInMonth('Diga um prato da Ceia de Natal no Brasil', '2027-07-15'), false);
    assert.equal(isPromptAllowedInMonth('Diga um prato da Ceia de Natal no Brasil', '2027-01-02'), false);

    // Ano Novo / Réveillon -> Dec 30 to Jan 6
    assert.equal(isPromptAllowedInMonth('Diga uma promessa clássica de Ano Novo', '2026-12-31'), true);
    assert.equal(isPromptAllowedInMonth('Diga uma promessa clássica de Ano Novo', '2027-01-01'), true);
    assert.equal(isPromptAllowedInMonth('Diga uma promessa clássica de Ano Novo', '2027-01-06'), true);
    assert.equal(isPromptAllowedInMonth('Diga uma promessa clássica de Ano Novo', '2027-01-15'), false);
    assert.equal(isPromptAllowedInMonth('Diga uma superstição do Réveillon brasileiro', '2027-05-10'), false);

    // Carnaval -> Jan–Mar
    assert.equal(isPromptAllowedInMonth('Diga um bloco de Carnaval famoso do Brasil', '2027-02-14'), true);
    assert.equal(isPromptAllowedInMonth('Diga um bloco de Carnaval famoso do Brasil', '2027-08-14'), false);

    // Festas Juninas / São João -> May–Jul
    assert.equal(isPromptAllowedInMonth('Diga uma comida de Festa Junina no Brasil', '2027-06-24'), true);
    assert.equal(isPromptAllowedInMonth('Diga uma comida de Festa Junina no Brasil', '2027-11-24'), false);

    // Southern Hemisphere Winter -> May–Sep; Peak Summer -> Nov–Mar
    assert.equal(isPromptAllowedInMonth('Diga um prato de fondue para o frio da serra', '2027-07-10'), true);
    assert.equal(isPromptAllowedInMonth('Diga um prato de fondue para o frio da serra', '2027-01-10'), false);
    assert.equal(isPromptAllowedInMonth('Diga um destino de verão do litoral brasileiro', '2027-01-01'), true);
    assert.equal(isPromptAllowedInMonth('Diga um destino de verão do litoral brasileiro', '2027-07-10'), false);
  });
});

describe('3-Tier Novelty-First Autopilot — 30-day consecutive simulation & Special-Pack isolation', () => {
  it('runs 30 consecutive days with 0 repeated prompts, 0 special-pack leaks, Tier 1->2a->2b cascade, and exact numbering', async () => {
    const simulatedJourneys = [...SEED_JOURNEYS];
    const specialPromptHashes = new Set();
    for (const j of SEED_JOURNEYS) {
      if (j.isSpecial || j.isSub15 || j.isThemedPack) {
        for (const q of j.questions || []) {
          specialPromptHashes.add(computePromptHash(q.prompt));
        }
      }
    }

    const approvedSuggestions = [
      {
        id: 'sg-1',
        status: 'approved',
        category: 'Vida Brasileira',
        authorName: 'Marina',
        district: 'Curitiba · PR',
        calibratedPrompt: 'Diga um brinquedo nostálgico que fez sucesso nos anos 80 e 90 no Brasil',
        calibratedRuleNote: 'Brinquedos clássicos vendidos no Brasil nas décadas de 1980 e 1990.',
        calibratedAnswers: [
          { name: 'Pogobol', km: 10 },
          { name: 'Autorama', km: 25 },
          { name: 'Genius', km: 40 },
          { name: 'Ferrorama', km: 55 },
          { name: 'Aquaplay', km: 75 },
          { name: 'Pega-Varetas Estrela', km: 100 },
        ],
        approvedAt: '2026-12-30T10:00:00Z',
      },
      {
        id: 'sg-2',
        status: 'approved',
        category: 'Esporte',
        authorName: 'Lucas',
        district: 'Belo Horizonte · MG',
        calibratedPrompt: 'Diga um autódromo ou circuito famoso do automobilismo brasileiro',
        calibratedRuleNote: 'Autódromos ativos ou históricos do Brasil.',
        calibratedAnswers: [
          { name: 'Interlagos', km: 10 },
          { name: 'Jacarepaguá', km: 25 },
          { name: 'Velocitta', km: 40 },
          { name: 'Autódromo de Goiânia', km: 55 },
          { name: 'Tarumã', km: 75 },
          { name: 'Guaporé', km: 100 },
        ],
        approvedAt: '2026-12-30T11:00:00Z',
      },
    ];

    let aiCounter = 0;
    const mockGenerateNovelQuestion = async ({ category }) => {
      aiCounter += 1;
      const idx = aiCounter;
      return {
        category,
        topicTag: `ai:custom-${idx}`,
        prompt: `Diga um destaque exclusivo de tema${idx} em acervo${idx} da cultura${idx}`,
        ruleNote: 'Pergunta inédita gerada pelo Tier 2b.',
        isPerson: false,
        nearMisses: [],
        answers: Array.from({ length: 12 }, (_, k) => ({
          name: `Resposta ${idx}-${k + 1}`,
          aliases: [],
          km: [10, 10, 25, 25, 40, 40, 55, 55, 75, 75, 100, 100][k],
        })),
        generatedByAi: true,
        sourceTier: 'ai_novel',
      };
    };

    const usedAcross30Days = new Set();
    const initialDailyHashes = new Set();
    for (const j of SEED_JOURNEYS) {
      if (!j.isSpecial && !j.isSub15) {
        for (const q of j.questions || []) {
          initialDailyHashes.add(computePromptHash(q.prompt));
        }
      }
    }

    const tierCounts = { community_suggestion: 0, novelty_bank: 0, ai_novel: 0, curated_fallback: 0 };
    let cursorDate = '2027-01-02';

    for (let day = 0; day < 30; day++) {
      const activeSuggestions = approvedSuggestions.filter((s) => s.status === 'approved');
      const built = await buildNovelAutopilotSlotsForDate({
        targetDate: cursorDate,
        existingJourneys: simulatedJourneys,
        approvedSuggestions: activeSuggestions,
        allowAiGeneration: true,
        generateNovelQuestion: mockGenerateNovelQuestion,
      });

      assert.equal(built.slots.length, 7, `Day ${cursorDate} must produce 7 slots`);

      const nextNum = getDailyJourneyNumberForDate(cursorDate, simulatedJourneys);
      assert.equal(nextNum, 17 + day, `Expected edition #${17 + day} for ${cursorDate}, got #${nextNum}`);

      for (const slot of built.slots) {
        const ph = computePromptHash(slot.prompt);
        assert.ok(!usedAcross30Days.has(ph), `Repeated prompt within 30-day simulation: "${slot.prompt}"`);
        assert.ok(!initialDailyHashes.has(ph), `Recycled already-played prompt during novelty run: "${slot.prompt}"`);
        assert.ok(!specialPromptHashes.has(ph), `Special/Sub15 pack leaked into daily Autopilot: "${slot.prompt}"`);
        assert.equal(isPromptAllowedInMonth(slot.prompt, cursorDate), true, `Seasonal violation on ${cursorDate}: "${slot.prompt}"`);
        usedAcross30Days.add(ph);
        tierCounts[slot.sourceTier] = (tierCounts[slot.sourceTier] || 0) + 1;
      }

      // Mark consumed Tier 1 community suggestions as scheduled
      for (const sgId of built.consumedSuggestionIds) {
        const target = approvedSuggestions.find((s) => s.id === sgId);
        if (target) target.status = 'scheduled';
      }

      simulatedJourneys.push({
        id: String(nextNum).padStart(3, '0'),
        number: nextNum,
        dateStr: cursorDate,
        routeId: getSuggestedRouteForDate(cursorDate),
        isSpecial: false,
        isSub15: false,
        questions: built.slots,
      });

      cursorDate = addDaysToDateStr(cursorDate, 1);
    }

    assert.equal(usedAcross30Days.size, 210, 'All 210 questions across 30 days must be distinct');
    assert.equal(tierCounts.community_suggestion, 2, 'Both approved community suggestions must be consumed first');
    assert.equal(tierCounts.novelty_bank, 42, 'All 42 Novelty Bank questions must be consumed before Tier 2b');
    assert.equal(tierCounts.ai_novel, 210 - 2 - 42, 'Remaining slots must be served by Tier 2b AI novel');
    assert.equal(tierCounts.curated_fallback, 0, 'Tier 3 fallback must not fire while Tier 2b succeeds');
  });

  it('Tier 3 offline fallback NEVER pulls special or Sub-15 packs and respects Southern Hemisphere seasonality', async () => {
    // Pretend all 42 Novelty Bank questions were already played in Feb 2027
    const exhaustedHistory = [
      ...SEED_JOURNEYS,
      {
        id: '050',
        number: 50,
        dateStr: '2027-02-01',
        isSpecial: false,
        isSub15: false,
        questions: NOVELTY_BANK,
      },
    ];

    const specialOnlyHashes = new Set();
    for (const j of SEED_JOURNEYS) {
      if (j.isSpecial || j.isSub15 || j.isThemedPack) {
        for (const q of j.questions || []) {
          specialOnlyHashes.add(computePromptHash(q.prompt));
        }
      }
    }

    // Target a winter date in Brazil (July 15, 2027) with AI disabled -> forces Tier 3 fallback
    const built = await buildNovelAutopilotSlotsForDate({
      targetDate: '2027-07-15',
      existingJourneys: exhaustedHistory,
      approvedSuggestions: [],
      allowAiGeneration: false,
    });

    assert.equal(built.slots.length, 7);
    for (const slot of built.slots) {
      assert.equal(slot.sourceTier, 'curated_fallback');
      assert.ok(
        !specialOnlyHashes.has(computePromptHash(slot.prompt)),
        `Tier 3 leaked special/Sub15 prompt: "${slot.prompt}"`
      );
      assert.equal(
        isPromptAllowedInMonth(slot.prompt, '2027-07-15'),
        true,
        `Tier 3 picked out-of-season prompt in July: "${slot.prompt}"`
      );
    }
  });
});
