import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { matchAnswer } from '../src/engine/matcher.js';
import { safeParseJudgeJson } from '../src/engine/aiJudge.js';

describe('matcher.js — geographic, venue, sponsor, suffix, and compound matching', () => {
  it('strips plural and Brazilian geographic/venue prefixes', () => {
    const q = {
      answers: [
        { name: 'Ilhas Cagarras', km: 75 },
        { name: 'Arquipélago de Fernando de Noronha', km: 10 },
        { name: 'Parque de Camping da Barra', km: 75 },
        { name: 'Festival de Parintins', km: 25 },
        { name: 'Rodeio de Barretos', km: 25 },
        { name: 'Casa de Show Circo Voador', km: 55 },
        { name: 'Cachoeira da Fumaça', km: 40 },
        { name: 'Chapada Diamantina', km: 25 },
        { name: 'Gruta de Maquiné', km: 75 },
        { name: 'Represa de Furnas', km: 40 },
        { name: 'Teatro Amazonas', km: 25 },
        { name: 'Museu do Ipiranga', km: 25 },
      ],
    };

    assert.equal(matchAnswer(q, 'Cagarras').answer?.name, 'Ilhas Cagarras');
    assert.equal(matchAnswer(q, 'Fernando de Noronha').answer?.name, 'Arquipélago de Fernando de Noronha');
    assert.equal(matchAnswer(q, 'Camping da Barra').answer?.name, 'Parque de Camping da Barra');
    assert.equal(matchAnswer(q, 'Parque de Campismo da Barra').answer?.name, 'Parque de Camping da Barra');
    assert.equal(matchAnswer(q, 'Parintins').answer?.name, 'Festival de Parintins');
    assert.equal(matchAnswer(q, 'Festa de Barretos').answer?.name, 'Rodeio de Barretos');
    assert.equal(matchAnswer(q, 'Circo Voador').answer?.name, 'Casa de Show Circo Voador');
    assert.equal(matchAnswer(q, 'Fumaça').answer?.name, 'Cachoeira da Fumaça');
    assert.equal(matchAnswer(q, 'Diamantina').answer?.name, 'Chapada Diamantina');
    assert.equal(matchAnswer(q, 'Maquiné').answer?.name, 'Gruta de Maquiné');
    assert.equal(matchAnswer(q, 'Furnas').answer?.name, 'Represa de Furnas');
    assert.equal(matchAnswer(q, 'Amazonas').answer?.name, 'Teatro Amazonas');
    assert.equal(matchAnswer(q, 'Ipiranga').answer?.name, 'Museu do Ipiranga');
  });

  it('strips Brazilian naming-rights sponsors and trailing venue/event suffixes safely', () => {
    const q = {
      answers: [
        { name: 'Mercado Livre Arena Pacaembu', km: 25 },
        { name: 'TIM Music Noites Cariocas', km: 75 },
        { name: 'Vivo Open Air', km: 75 },
        { name: 'Heineken Up on the Roof', km: 75 },
        { name: 'Lollapalooza', km: 10 },
        { name: 'Planeta Atlântida', km: 40 },
        { name: 'Beto Carrero', km: 25 },
        { name: 'Fonte Nova', km: 25 },
        { name: 'Serrambi', km: 75 },
      ],
    };

    assert.equal(matchAnswer(q, 'Pacaembu').answer?.name, 'Mercado Livre Arena Pacaembu');
    assert.equal(matchAnswer(q, 'Arena Pacaembu').answer?.name, 'Mercado Livre Arena Pacaembu');
    assert.equal(matchAnswer(q, 'Noites Cariocas').answer?.name, 'TIM Music Noites Cariocas');
    assert.equal(matchAnswer(q, 'Open Air').answer?.name, 'Vivo Open Air');
    assert.equal(matchAnswer(q, 'Up on the Roof').answer?.name, 'Heineken Up on the Roof');
    assert.equal(matchAnswer(q, 'Lollapalooza Festival').answer?.name, 'Lollapalooza');
    assert.equal(matchAnswer(q, 'Planeta Atlântida Fest').answer?.name, 'Planeta Atlântida');
    assert.equal(matchAnswer(q, 'Beto Carrero Park').answer?.name, 'Beto Carrero');
    assert.equal(matchAnswer(q, 'Fonte Nova Arena').answer?.name, 'Fonte Nova');
    assert.equal(matchAnswer(q, 'Serrambi Camping').answer?.name, 'Serrambi');
  });

  it('blocks stripping when residual is a generic word or city/state name for sponsors', () => {
    const q = {
      answers: [
        { name: 'Allianz Parque', km: 25 },
        { name: 'Neo Química Arena', km: 25 },
        { name: 'Heineken Rock Festival', km: 75 },
        { name: 'Itaú Cultural', km: 40 },
        { name: 'Vibra São Paulo', km: 55 },
        { name: 'Vivo Rio', km: 55 },
        { name: 'Qualistage Rio de Janeiro', km: 75 },
        { name: 'Santander Brasil', km: 55 },
      ],
    };

    assert.equal(matchAnswer(q, 'Parque').status, 'no_match');
    assert.equal(matchAnswer(q, 'Arena').status, 'no_match');
    assert.equal(matchAnswer(q, 'Rock').status, 'no_match');
    assert.equal(matchAnswer(q, 'Festival').status, 'no_match');
    assert.equal(matchAnswer(q, 'Rock Festival').status, 'no_match');
    assert.equal(matchAnswer(q, 'Cultural').status, 'no_match');
    assert.equal(matchAnswer(q, 'São Paulo').status, 'no_match');
    assert.equal(matchAnswer(q, 'Rio').status, 'no_match');
    assert.equal(matchAnswer(q, 'Rio de Janeiro').status, 'no_match');
    assert.equal(matchAnswer(q, 'Brasil').status, 'no_match');
  });

  it('supports space-collapsed exact matching for compounds >= 6 chars', () => {
    const q = {
      answers: [
        { name: 'Cooljazz', km: 75 },
        { name: 'Lollapalooza', km: 10 },
        { name: 'Rock in Rio', km: 10 },
        { name: 'Ilhabela', km: 25 },
        { name: 'A B', km: 75 },
      ],
    };

    assert.equal(matchAnswer(q, 'Cool Jazz').answer?.name, 'Cooljazz');
    assert.equal(matchAnswer(q, 'Lolla Palooza').answer?.name, 'Lollapalooza');
    assert.equal(matchAnswer(q, 'Rockinrio').answer?.name, 'Rock in Rio');
    assert.equal(matchAnswer(q, 'Rockin Rio').answer?.name, 'Rock in Rio');
    assert.equal(matchAnswer(q, 'Ilha Bela').answer?.name, 'Ilhabela');
    // Short < 6 chars should NOT space-collapse match
    assert.equal(matchAnswer(q, 'AB').status, 'no_match');
  });
});

describe('matcher.js — Step 3.5 venue-prefix non-collision and proverbs', () => {
  it('prevents distinct places with shared generic venue/geo prefixes from colliding', () => {
    const q = {
      answers: [
        { name: 'Parque de Camping Costa Verde', km: 75 },
        { name: 'Praia de Nossa Senhora da Conceição', km: 75 },
        { name: 'Igreja de São Francisco de Assis', km: 40 },
      ],
    };

    assert.equal(matchAnswer(q, 'Parque de Camping Serra Verde').status, 'no_match');
    assert.equal(matchAnswer(q, 'Parque de Camping Y Verde').status, 'no_match');
    assert.equal(matchAnswer(q, 'Parque de Camping').status, 'no_match');
    assert.equal(matchAnswer(q, 'Praia de Nossa Senhora da Glória').status, 'no_match');
    assert.equal(matchAnswer(q, 'Igreja de São Francisco de Paula').status, 'no_match');
  });

  it('keeps proverb/ditado prefix and wording-variation matching working', () => {
    const q = {
      answers: [
        { name: 'Cão que ladra não morde', km: 10 },
        { name: 'Cavalo dado não se olha os dentes', km: 10 },
        { name: 'Casa roubada, trancas à porta', km: 40 },
        { name: 'Água mole em pedra dura tanto bate até que fura', km: 10 },
      ],
    };

    assert.equal(matchAnswer(q, 'Cão que ladra').answer?.name, 'Cão que ladra não morde');
    assert.equal(
      matchAnswer(q, 'A cavalo dado não se olha ao dente').answer?.name,
      'Cavalo dado não se olha os dentes'
    );
    assert.equal(
      matchAnswer(q, 'Depois de casa roubada trancas à porta').answer?.name,
      'Casa roubada, trancas à porta'
    );
    assert.equal(
      matchAnswer(q, 'Casa roubada').answer?.name,
      'Casa roubada, trancas à porta'
    );
    assert.equal(
      matchAnswer(q, 'Água mole em pedra dura').answer?.name,
      'Água mole em pedra dura tanto bate até que fura'
    );
  });
});

describe('matcher.js — short-word non-collision in Classic mode', () => {
  it('returns no_match instead of did_you_mean for <= 5 char words with different initial letter', () => {
    const q = {
      answers: [
        { name: 'Mina', km: 55 },
        { name: 'Lagos', km: 40 },
        { name: 'Neto', km: 55 },
        { name: 'Brasil', km: 10 },
      ],
    };

    assert.equal(matchAnswer(q, 'Dina').status, 'no_match');
    assert.equal(matchAnswer(q, 'Pagos').status, 'no_match');
    assert.equal(matchAnswer(q, 'Beto').status, 'no_match');

    // Same initial letter still offers did_you_mean for short words
    const sameInitial = matchAnswer(q, 'Mima');
    assert.equal(sameInitial.status, 'did_you_mean');
    assert.deepEqual(sameInitial.suggestions, ['Mina']);

    // >= 6 chars with same initial letter and 1-char typo still auto-accepts
    assert.equal(matchAnswer(q, 'Brasiu').status, 'matched');
    assert.equal(matchAnswer(q, 'Brasiu').answer?.name, 'Brasil');
  });
});

describe('aiJudge.js — safeParseJudgeJson recovery', () => {
  it('parses direct JSON, markdown fences, and prose-wrapped grounded responses', () => {
    const direct = safeParseJudgeJson('{"valid":true,"canonicalName":"Tiradentes","km":75,"confidence":"high","reason":"Cidade histórica de MG."}');
    assert.equal(direct.valid, true);
    assert.equal(direct.canonicalName, 'Tiradentes');
    assert.equal(direct.km, 75);

    const fenced = safeParseJudgeJson('```json\n{"valid": false, "canonicalName": "Teste", "km": 75, "confidence": "low", "reason": "Não confirmado"}\n```');
    assert.equal(fenced.valid, false);
    assert.equal(fenced.confidence, 'low');

    const prose = safeParseJudgeJson(
      'Segundo a pesquisa no Google, o local existe em Santa Catarina:\n{"valid": true, "canonicalName": "Camping da Lagoa", "km": 75, "confidence": "high", "reason": "Camping real em Florianópolis."}\nFonte: site oficial.'
    );
    assert.equal(prose.valid, true);
    assert.equal(prose.canonicalName, 'Camping da Lagoa');

    const trailingBraces = safeParseJudgeJson(
      'Resultado: {"valid": true, "canonicalName": "Paranapiacaba", "km": 75, "reason": "Vila ferroviária em SP."} {fonte: google}'
    );
    assert.equal(trailingBraces.valid, true);
    assert.equal(trailingBraces.canonicalName, 'Paranapiacaba');
  });

  it('recovers fields from truncated JSON outputs', () => {
    const truncatedMidReason =
      '{"valid": true, "canonicalName": "Praia do Espelho", "km": 75, "confidence": "high", "reason": "Praia muito famosa localizada no sul da Bah';
    const parsed1 = safeParseJudgeJson(truncatedMidReason);
    assert.equal(parsed1.valid, true);
    assert.equal(parsed1.canonicalName, 'Praia do Espelho');
    assert.equal(parsed1.km, 75);
    assert.equal(parsed1.confidence, 'high');
    assert.match(parsed1.reason, /Praia muito famosa/);

    const truncatedBeforeReason =
      '```json\n{"valid": false, "canonicalName": "Vila Nova", "km": 75, "confidence": "low"';
    const parsed2 = safeParseJudgeJson(truncatedBeforeReason);
    assert.equal(parsed2.valid, false);
    assert.equal(parsed2.canonicalName, 'Vila Nova');
    assert.equal(parsed2.confidence, 'low');

    assert.equal(safeParseJudgeJson('Resposta sem JSON nenhum'), null);
    assert.equal(safeParseJudgeJson(''), null);
  });
});
