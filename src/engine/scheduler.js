import { normalizePt } from './matcher.js';

export const DEFAULT_COOLDOWN_DAYS = 14;

export const TOPIC_TAGS = [
  // Vida Brasileira
  { id: 'vida:doces', category: 'Vida Brasileira', label: 'Doces & Sobremesas BR' },
  { id: 'vida:salgados', category: 'Vida Brasileira', label: 'Salgados de Padaria & Festa' },
  { id: 'vida:marcas-br', category: 'Vida Brasileira', label: 'Marcas Brasileiras' },
  { id: 'vida:bebidas-br', category: 'Vida Brasileira', label: 'Bebidas, Cervejas & Refrigerantes' },
  { id: 'vida:tv-programas', category: 'Vida Brasileira', label: 'Programas de TV BR' },
  { id: 'vida:supermercados-lojas', category: 'Vida Brasileira', label: 'Supermercados & Lojas' },
  { id: 'vida:churrasco', category: 'Vida Brasileira', label: 'Churrasco Brasileiro' },
  { id: 'vida:padaria-cafe', category: 'Vida Brasileira', label: 'Café da Manhã & Padaria' },
  { id: 'vida:natal-br', category: 'Vida Brasileira', label: 'Natal no Brasil' },
  { id: 'vida:biscoitos-chocolates', category: 'Vida Brasileira', label: 'Chocolates & Biscoitos' },
  { id: 'vida:feira-pastel', category: 'Vida Brasileira', label: 'Feira Livre & Comida de Rua' },
  { id: 'vida:infancia-brincadeiras', category: 'Vida Brasileira', label: 'Brincadeiras de Infância' },
  { id: 'vida:boteco-petiscos', category: 'Vida Brasileira', label: 'Petiscos de Boteco' },
  { id: 'vida:transporte-bancos-apps', category: 'Vida Brasileira', label: 'Bancos & Apps no Brasil' },
  { id: 'vida:reveillon-br', category: 'Vida Brasileira', label: 'Tradições de Réveillon' },
  // Geografia
  { id: 'geografia:capitais', category: 'Geografia', label: 'Capitais do Brasil' },
  { id: 'geografia:estados-nordeste', category: 'Geografia', label: 'Estados do Nordeste' },
  { id: 'geografia:rios-br', category: 'Geografia', label: 'Rios do Brasil' },
  { id: 'geografia:cidades-nao-capitais', category: 'Geografia', label: 'Cidades (Não Capitais)' },
  { id: 'geografia:praias-br', category: 'Geografia', label: 'Praias do Brasil' },
  { id: 'geografia:bairros-rio-sp', category: 'Geografia', label: 'Bairros do Rio & SP' },
  { id: 'geografia:ilhas-br', category: 'Geografia', label: 'Ilhas Brasileiras' },
  { id: 'geografia:estados-sul-sudeste', category: 'Geografia', label: 'Estados Sul/Sudeste/Centro-Oeste' },
  { id: 'geografia:serras-picos', category: 'Geografia', label: 'Serras & Picos do Brasil' },
  { id: 'geografia:estados-norte', category: 'Geografia', label: 'Estados & Capitais do Norte' },
  { id: 'geografia:cidades-turisticas', category: 'Geografia', label: 'Destinos Turísticos BR' },
  { id: 'geografia:cidades-sp', category: 'Geografia', label: 'Cidades de São Paulo' },
  { id: 'geografia:cidades-mg', category: 'Geografia', label: 'Cidades de Minas Gerais' },
  { id: 'geografia:cachoeiras-lagoas', category: 'Geografia', label: 'Cachoeiras, Lagoas & Cânions' },
  { id: 'geografia:cidades-rj-ba', category: 'Geografia', label: 'Cidades do RJ & Bahia' },
  // Música & Entretenimento
  { id: 'musica:novelas', category: 'Música & Entretenimento', label: 'Novelas Brasileiras' },
  { id: 'musica:sertanejo', category: 'Música & Entretenimento', label: 'Sertanejo' },
  { id: 'musica:mpb', category: 'Música & Entretenimento', label: 'MPB & Bossa Nova' },
  { id: 'musica:rock-br', category: 'Música & Entretenimento', label: 'Rock Brasileiro' },
  { id: 'musica:pagode-samba', category: 'Música & Entretenimento', label: 'Samba & Pagode' },
  { id: 'musica:cinema-br', category: 'Música & Entretenimento', label: 'Cinema Brasileiro' },
  { id: 'musica:axe-forro', category: 'Música & Entretenimento', label: 'Axé, Forró & Piseiro' },
  { id: 'musica:atores-br', category: 'Música & Entretenimento', label: 'Atores & Atrizes BR' },
  { id: 'musica:humoristas-br', category: 'Música & Entretenimento', label: 'Humoristas Brasileiros' },
  { id: 'musica:funk-rap-trap', category: 'Música & Entretenimento', label: 'Funk, Rap & Trap BR' },
  { id: 'musica:hinos-br', category: 'Música & Entretenimento', label: 'Clássicos de Karaokê BR' },
  { id: 'musica:apresentadores-tv', category: 'Música & Entretenimento', label: 'Apresentadores de TV' },
  { id: 'musica:festivais-br', category: 'Música & Entretenimento', label: 'Festivais no Brasil' },
  { id: 'musica:desenhos-infantis-br', category: 'Música & Entretenimento', label: 'Desenhos & TV Infantil' },
  { id: 'musica:cantoras-pop-br', category: 'Música & Entretenimento', label: 'Cantoras Brasileiras' },
  // História
  { id: 'historia:presidentes', category: 'História', label: 'Presidentes do Brasil' },
  { id: 'historia:marcos-historicos', category: 'História', label: 'Marcos Históricos BR' },
  { id: 'historia:cidades-historicas', category: 'História', label: 'Cidades Históricas BR' },
  { id: 'historia:monumentos-unesco', category: 'História', label: 'Monumentos & UNESCO' },
  { id: 'historia:imperio', category: 'História', label: 'Brasil Colônia & Império' },
  { id: 'historia:moedas-economia', category: 'História', label: 'Moedas & Notas do Real' },
  { id: 'historia:batalhas-revoltas', category: 'História', label: 'Revoltas & Guerras BR' },
  { id: 'historia:bairros-praca-centro', category: 'História', label: 'Praças & Avenidas Icônicas' },
  { id: 'historia:inventores-cientistas', category: 'História', label: 'Cientistas & Arquitetos BR' },
  { id: 'historia:artes-modernismo', category: 'História', label: 'Artes Plásticas & Quadrinhos' },
  { id: 'historia:herois-lideres', category: 'História', label: 'Personalidades Históricas' },
  { id: 'historia:palacios-museus', category: 'História', label: 'Museus, Teatros & Palácios' },
  { id: 'historia:povos-indigenas', category: 'História', label: 'Povos Indígenas do Brasil' },
  { id: 'historia:jornais-emissoras', category: 'História', label: 'Emissoras, Jornais & Revistas' },
  { id: 'historia:brasilia-arquitetura', category: 'História', label: 'Brasília & Niemeyer' },
  // Esporte
  { id: 'esporte:clubes-serie-a', category: 'Esporte', label: 'Campeões Brasileiros' },
  { id: 'esporte:selecao-penta', category: 'Esporte', label: 'Campeões Mundiais (Penta)' },
  { id: 'esporte:estadios-br', category: 'Esporte', label: 'Estádios do Brasil' },
  { id: 'esporte:olimpicos-br', category: 'Esporte', label: 'Medalhistas Olímpicos BR' },
  { id: 'esporte:futebol-tecnicos', category: 'Esporte', label: 'Técnicos de Futebol' },
  { id: 'esporte:esportes-fora-futebol', category: 'Esporte', label: 'Ídolos Fora do Futebol' },
  { id: 'esporte:selecao-atual', category: 'Esporte', label: 'Seleção Brasileira (2010–2026)' },
  { id: 'esporte:classicos-estaduais', category: 'Esporte', label: 'Clubes Fora do Eixo Rio–SP' },
  { id: 'esporte:volei-br', category: 'Esporte', label: 'Vôlei Brasileiro' },
  { id: 'esporte:f1-automobilismo', category: 'Esporte', label: 'Fórmula 1 & Automobilismo' },
  { id: 'esporte:selecao-feminina', category: 'Esporte', label: 'Esporte Feminino BR' },
  { id: 'esporte:futebol-mundial-br', category: 'Esporte', label: 'Clubes Mundiais c/ Brasileiros' },
  { id: 'esporte:surf-skate-mma', category: 'Esporte', label: 'Surf, Skate & MMA' },
  { id: 'esporte:goleiros-camisa10', category: 'Esporte', label: 'Goleiros & Camisas 10' },
  { id: 'esporte:corridas-eventos-esportivos', category: 'Esporte', label: 'Campeonatos & Corridas BR' },
  // Cultura & Língua
  { id: 'cultura:girias', category: 'Cultura & Língua', label: 'Gírias Brasileiras' },
  { id: 'cultura:escritores', category: 'Cultura & Língua', label: 'Escritores & Poetas BR' },
  { id: 'cultura:festas-populares', category: 'Cultura & Língua', label: 'Festas Populares BR' },
  { id: 'cultura:ritmos-dancas', category: 'Cultura & Língua', label: 'Ritmos & Danças do Brasil' },
  { id: 'cultura:palavras-tupi', category: 'Cultura & Língua', label: 'Palavras de Origem Tupi' },
  { id: 'cultura:folclore', category: 'Cultura & Língua', label: 'Folclore Brasileiro' },
  { id: 'cultura:livros-br', category: 'Cultura & Língua', label: 'Livros Clássicos BR' },
  { id: 'cultura:instrumentos-br', category: 'Cultura & Língua', label: 'Instrumentos Brasileiros' },
  { id: 'cultura:ditados-br', category: 'Cultura & Língua', label: 'Ditados & Expressões BR' },
  { id: 'cultura:personagens-novela', category: 'Cultura & Língua', label: 'Personagens de Novela' },
  { id: 'cultura:escolas-samba', category: 'Cultura & Língua', label: 'Escolas de Samba' },
  { id: 'cultura:festas-juninas', category: 'Cultura & Língua', label: 'Tradições de Festa Junina' },
  { id: 'cultura:gastronomia-norte-sul', category: 'Cultura & Língua', label: 'Culinária Norte & Sul' },
  { id: 'cultura:artesanato-patrimonio', category: 'Cultura & Língua', label: 'Artesanato & Patrimônio BR' },
  { id: 'cultura:bebidas-regionais-sucos', category: 'Cultura & Língua', label: 'Sucos & Bebidas Regionais' },
  // Cultura Geral
  { id: 'geral:pratos-tipicos', category: 'Cultura Geral', label: 'Pratos Típicos Brasileiros' },
  { id: 'geral:fauna-br', category: 'Cultura Geral', label: 'Fauna Brasileira' },
  { id: 'geral:frutas-br', category: 'Cultura Geral', label: 'Frutas do Brasil' },
  { id: 'geral:biomas-parques', category: 'Cultura Geral', label: 'Parques Nacionais & Chapadas' },
  { id: 'geral:arvores-br', category: 'Cultura Geral', label: 'Árvores & Flora Brasileira' },
  { id: 'geral:queijos-laticinios', category: 'Cultura Geral', label: 'Queijos & Produtos Artesanais' },
  { id: 'geral:universidades-br', category: 'Cultura Geral', label: 'Universidades Brasileiras' },
  { id: 'geral:rodovias-pontes', category: 'Cultura Geral', label: 'Rodovias, Pontes & Túneis' },
  { id: 'geral:comida-nordestina', category: 'Cultura Geral', label: 'Culinária Nordestina' },
  { id: 'geral:comida-mineira', category: 'Cultura Geral', label: 'Culinária Mineira' },
  { id: 'geral:peixes-frutos-mar', category: 'Cultura Geral', label: 'Peixes & Frutos do Mar' },
  { id: 'geral:cidades-mundo-latam', category: 'Cultura Geral', label: 'Cidades da América do Sul' },
  { id: 'geral:carros-classicos-br', category: 'Cultura Geral', label: 'Carros Clássicos no Brasil' },
  { id: 'geral:paises-lingua-portuguesa', category: 'Cultura Geral', label: 'Fronteiras & Lusofonia' },
  { id: 'geral:capitais-litoraneas', category: 'Cultura Geral', label: 'Capitais Litorâneas BR' },
  // Specials
  { id: 'praias:rio', category: 'Geografia', label: 'Praias do Rio de Janeiro' },
  { id: 'praias:nordeste', category: 'Geografia', label: 'Praias do Nordeste' },
  { id: 'praias:sul-sp', category: 'Geografia', label: 'Praias de SP & Sul' },
  { id: 'praias:surf', category: 'Esporte', label: 'Picos de Surf do Brasil' },
  { id: 'praias:agua-doce', category: 'Geografia', label: 'Praias de Rio & Ilhas BR' },
  { id: 'praias:sabores', category: 'Vida Brasileira', label: 'Comidas de Praia no Brasil' },
  { id: 'praias:cultura', category: 'Vida Brasileira', label: 'Cultura Praiana Brasileira' },
  { id: 'natal:ceia', category: 'Vida Brasileira', label: 'Ceia de Natal Brasileira' },
  { id: 'natal:doces', category: 'Vida Brasileira', label: 'Sobremesas de Natal BR' },
  { id: 'natal:filmes', category: 'Música & Entretenimento', label: 'Filmes de Natal' },
  { id: 'natal:musicas', category: 'Música & Entretenimento', label: 'Músicas de Natal BR' },
  { id: 'natal:simbolos', category: 'Cultura & Língua', label: 'Enfeites & Presépio' },
  { id: 'natal:bebidas-petiscos', category: 'Vida Brasileira', label: 'Bebidas & Castanhas de Natal' },
  { id: 'natal:tradicoes', category: 'Cultura & Língua', label: 'Tradições de Natal BR' },
  { id: 'sabores:pratos-regionais', category: 'Vida Brasileira', label: 'Pratos Regionais BR' },
  { id: 'sabores:boteco', category: 'Vida Brasileira', label: 'Petiscos de Boteco' },
  { id: 'sabores:queijos', category: 'Cultura & Língua', label: 'Queijos do Brasil' },
  { id: 'sabores:bebidas-tipicas', category: 'Vida Brasileira', label: 'Cachaças, Drinks & Bebidas BR' },
  { id: 'sabores:doces-fazenda', category: 'Vida Brasileira', label: 'Doces de Fazenda BR' },
  { id: 'sabores:temperos', category: 'Cultura Geral', label: 'Temperos & Pimentas BR' },
  { id: 'sabores:padaria', category: 'Vida Brasileira', label: 'Clássicos de Padaria BR' },
];

export const TOPIC_TAG_MAP = Object.fromEntries(TOPIC_TAGS.map((t) => [t.id, t]));

export function computePromptHash(prompt) {
  return normalizePt(prompt || '').replace(/\s+/g, ' ').trim();
}

export function inferTopicTag(question) {
  if (question?.topicTag) return question.topicTag;
  const p = normalizePt(question?.prompt || '');
  const cat = question?.category || '';

  if (p.includes('doce') || p.includes('sobremesa')) return 'vida:doces';
  if (p.includes('salgado')) return 'vida:salgados';
  if (p.includes('churrasco')) return 'vida:churrasco';
  if (p.includes('padaria') || p.includes('cafe da manha')) return 'vida:padaria-cafe';
  if (p.includes('supermercado') || p.includes('farmacia')) return 'vida:supermercados-lojas';
  if (p.includes('cerveja') || p.includes('refrigerante')) return 'vida:bebidas-br';
  if (p.includes('marca')) return 'vida:marcas-br';
  if (p.includes('programa de tv')) return 'vida:tv-programas';
  if (p.includes('boteco') || p.includes('petisco')) return 'vida:boteco-petiscos';

  if (p.includes('ilha')) return 'geografia:ilhas-br';
  if (p.includes('capital')) return 'geografia:capitais';
  if (p.includes('praia')) return 'geografia:praias-br';
  if (p.includes('serra') || p.includes('pico') || p.includes('morro')) return 'geografia:serras-picos';
  if (p.includes('rio')) return 'geografia:rios-br';
  if (p.includes('bairro')) return 'geografia:bairros-rio-sp';

  if (p.includes('novela')) return 'musica:novelas';
  if (p.includes('sertanej')) return 'musica:sertanejo';
  if (p.includes('mpb') || p.includes('bossa')) return 'musica:mpb';
  if (p.includes('rock')) return 'musica:rock-br';
  if (p.includes('samba') || p.includes('pagode')) return 'musica:pagode-samba';
  if (p.includes('filme')) return 'musica:cinema-br';
  if (p.includes('ator') || p.includes('atriz')) return 'musica:atores-br';
  if (p.includes('humorista')) return 'musica:humoristas-br';
  if (p.includes('festival')) return 'musica:festivais-br';

  if (p.includes('presidente')) return 'historia:presidentes';
  if (p.includes('unesco') || p.includes('monumento')) return 'historia:monumentos-unesco';
  if (p.includes('imperio') || p.includes('colonia')) return 'historia:imperio';
  if (p.includes('museu') || p.includes('palacio')) return 'historia:palacios-museus';
  if (p.includes('indigena')) return 'historia:povos-indigenas';

  if (p.includes('estadio')) return 'esporte:estadios-br';
  if (p.includes('tecnico')) return 'esporte:futebol-tecnicos';
  if (p.includes('olimpic')) return 'esporte:olimpicos-br';
  if (p.includes('volei')) return 'esporte:volei-br';
  if (p.includes('formula 1') || p.includes('piloto')) return 'esporte:f1-automobilismo';
  if (p.includes('clube')) return 'esporte:clubes-serie-a';

  if (p.includes('escritor') || p.includes('poeta')) return 'cultura:escritores';
  if (p.includes('giria')) return 'cultura:girias';
  if (p.includes('folclore')) return 'cultura:folclore';
  if (p.includes('instrumento')) return 'cultura:instrumentos-br';
  if (p.includes('escola de samba')) return 'cultura:escolas-samba';
  if (p.includes('festa junina')) return 'cultura:festas-juninas';

  if (p.includes('prato')) return 'geral:pratos-tipicos';
  if (p.includes('animal') || p.includes('fauna')) return 'geral:fauna-br';
  if (p.includes('fruta')) return 'geral:frutas-br';
  if (p.includes('arvore') || p.includes('planta')) return 'geral:arvores-br';
  if (p.includes('queijo')) return 'geral:queijos-laticinios';
  if (p.includes('universidade')) return 'geral:universidades-br';
  if (p.includes('rodovia') || p.includes('ponte')) return 'geral:rodovias-pontes';

  if (cat === 'Vida Brasileira') return 'vida:doces';
  if (cat === 'Geografia') return 'geografia:capitais';
  if (cat === 'Música & Entretenimento') return 'musica:novelas';
  if (cat === 'História') return 'historia:marcos-historicos';
  if (cat === 'Esporte') return 'esporte:clubes-serie-a';
  if (cat === 'Cultura & Língua') return 'cultura:girias';
  return 'geral:pratos-tipicos';
}

export function daysApartAbs(dateA, dateB) {
  if (!dateA || !dateB) return 9999;
  const a = new Date(`${dateA}T00:00:00Z`);
  const b = new Date(`${dateB}T00:00:00Z`);
  return Math.abs(Math.round((b - a) / 86400000));
}

export function getSuggestedRouteForDate(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr || '')) return 'estrada_real';
  const dow = new Date(`${dateStr}T12:00:00Z`).getUTCDay();
  const map = {
    1: 'estrada_real',
    2: 'rio_santos',
    3: 'litoral_nordestino',
    4: 'serra_gaucha',
    5: 'pantanal',
    6: 'amazonia',
    0: 'chapada_diamantina',
  };
  return map[dow] || 'estrada_real';
}

export function addDaysToDateStr(dateStr, days = 1) {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Given all journeys and today's America/Sao_Paulo YYYY-MM-DD date string,
 * resolves which journey is active today, which are past archive journeys,
 * and which are future scheduled journeys (hidden from players until São Paulo midnight).
 */
export function partitionJourneysByLisbonDate(allJourneys, todayLisbonStr) {
  const sorted = [...allJourneys].sort((a, b) =>
    (a.dateStr || '').localeCompare(b.dateStr || '') || (a.number || 0) - (b.number || 0)
  );

  const liveOrPast = sorted.filter((j) => (j.dateStr || '') <= todayLisbonStr);
  const upcoming = sorted.filter((j) => (j.dateStr || '') > todayLisbonStr);

  // Exact match for todayLisbonStr among regular daily journeys wins; special & sub15 editions never hijack Today
  const dailyLiveOrPast = liveOrPast.filter((j) => !j.isSpecial && !j.isSub15);
  const exactToday = dailyLiveOrPast.find((j) => j.dateStr === todayLisbonStr);
  const todayJourney =
    exactToday ||
    dailyLiveOrPast[dailyLiveOrPast.length - 1] ||
    liveOrPast[liveOrPast.length - 1] ||
    sorted[sorted.length - 1] ||
    null;
  const pastJourneys = liveOrPast.filter((j) => todayJourney && j.id !== todayJourney.id).reverse();

  return {
    todayJourney,
    pastJourneys,
    upcomingJourneys: upcoming,
    allVisibleJourneys: todayJourney ? [todayJourney, ...pastJourneys] : [],
  };
}

/**
 * Computes which topicTags are currently on cooldown for a target dateStr.
 */
export function getTopicCooldownMap(targetDateStr, existingJourneys, cooldownDays = DEFAULT_COOLDOWN_DAYS) {
  const cooldownMap = {};
  for (const j of existingJourneys || []) {
    const gap = daysApartAbs(j.dateStr, targetDateStr);
    if (gap >= cooldownDays) continue;
    for (const q of j.questions || []) {
      const tag = inferTopicTag(q);
      if (!cooldownMap[tag] || gap < cooldownMap[tag].daysApart) {
        cooldownMap[tag] = {
          tag,
          daysApart: gap,
          journeyNumber: j.number,
          dateStr: j.dateStr,
          prompt: q.prompt,
        };
      }
    }
  }
  return cooldownMap;
}

/**
 * Validates a candidate journey before scheduling:
 * - Date format & uniqueness
 * - All 7 questions present with >= 5 answers and valid km tiers
 * - Tracks closest historical date gap per promptHash:
 *   * Hard-blocks manual duplicates across ALL history and within-cooldown repeats
 *   * Allows `fromCuratedBank: true` questions when `gap >= cooldownDays` (or `allowCooldownOverride`) with a warning
 * - Cooldown warnings/blocks on topicTags used within `cooldownDays`
 */
export function validateCandidateJourney(
  { dateStr, questions, allowCooldownOverride = false },
  existingJourneys,
  cooldownDays = DEFAULT_COOLDOWN_DAYS
) {
  const errors = [];
  const warnings = [];

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr || '')) {
    errors.push('Informe uma data válida no formato AAAA-MM-DD.');
  } else {
    const dateTaken = (existingJourneys || []).find((j) => j.dateStr === dateStr);
    if (dateTaken) {
      errors.push(`Já existe a Jornada #${String(dateTaken.number).padStart(3, '0')} agendada para ${dateStr}.`);
    }
  }

  if (!Array.isArray(questions) || questions.length !== 7) {
    errors.push('Cada jornada precisa ter exatamente 7 perguntas (uma por categoria).');
    return { valid: false, errors, warnings };
  }

  // Build historical promptHash index keeping the CLOSEST date gap to `dateStr`
  const seenPrompts = new Map();
  for (const j of existingJourneys || []) {
    const gap = daysApartAbs(j.dateStr, dateStr);
    for (const q of j.questions || []) {
      const h = q.promptHash || computePromptHash(q.prompt);
      if (!h) continue;
      const existing = seenPrompts.get(h);
      if (!existing || gap < existing.daysApart) {
        seenPrompts.set(h, {
          number: j.number,
          dateStr: j.dateStr,
          prompt: q.prompt,
          daysApart: gap,
        });
      }
    }
  }

  const cooldownMap = getTopicCooldownMap(dateStr, existingJourneys, cooldownDays);
  const localHashes = new Set();
  const localTags = new Set();
  const validKms = new Set([10, 25, 40, 55, 75, 100]);

  questions.forEach((q, idx) => {
    const num = idx + 1;
    const prompt = String(q?.prompt || '').trim();
    const hash = computePromptHash(prompt);
    const tag = inferTopicTag(q);

    if (prompt.length < 8) {
      errors.push(`Pergunta ${num}: escreva um enunciado com pelo menos 8 caracteres.`);
    } else if (localHashes.has(hash)) {
      errors.push(`Pergunta ${num} repete outra pergunta dentro desta mesma jornada.`);
    } else if (seenPrompts.has(hash)) {
      const prev = seenPrompts.get(hash);
      const fromBank = Boolean(q?.fromCuratedBank);
      if (fromBank && (prev.daysApart >= cooldownDays || allowCooldownOverride)) {
        warnings.push(
          `Pergunta ${num} (banco curado) já foi usada há ${prev.daysApart} dia(s) na Jornada #${String(prev.number).padStart(3, '0')} (${prev.dateStr}): "${prev.prompt}".`
        );
      } else if (fromBank) {
        errors.push(
          `Pergunta ${num} (banco curado) foi usada há apenas ${prev.daysApart} dia(s) na Jornada #${String(prev.number).padStart(3, '0')} (${prev.dateStr}) — cooldown mínimo: ${cooldownDays} dias.`
        );
      } else {
        errors.push(
          `Pergunta ${num} é duplicada da Jornada #${String(prev.number).padStart(3, '0')} (${prev.dateStr}): "${prev.prompt}".`
        );
      }
    }
    if (hash) localHashes.add(hash);

    if (localTags.has(tag)) {
      warnings.push(`Pergunta ${num}: tema "${TOPIC_TAG_MAP[tag]?.label || tag}" repetido na mesma jornada.`);
    }
    localTags.add(tag);

    if (cooldownMap[tag]) {
      const conflict = cooldownMap[tag];
      const msg = `Pergunta ${num} ("${TOPIC_TAG_MAP[tag]?.label || tag}") foi usada há ${conflict.daysApart} dia(s) na Jornada #${String(conflict.journeyNumber).padStart(3, '0')} (${conflict.dateStr}).`;
      if (allowCooldownOverride) {
        warnings.push(msg);
      } else {
        errors.push(`${msg} (Cooldown mínimo: ${cooldownDays} dias.)`);
      }
    }

    const ans = Array.isArray(q?.answers) ? q.answers : [];
    if (ans.length < 5) {
      errors.push(`Pergunta ${num}: adicione pelo menos 5 respostas válidas (tem ${ans.length}).`);
    } else {
      const badKm = ans.find((a) => !validKms.has(Number(a.km)));
      if (badKm) {
        errors.push(`Pergunta ${num}: distância inválida (${badKm.km} km) em "${badKm.name}". Use 10, 25, 40, 55, 75 ou 100.`);
      }
    }
  });

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
