import { SUB15_JOURNEYS } from './sub15Journeys.js';

const sub15ById = new Map(SUB15_JOURNEYS.map((j) => [j.id, j]));

function pickQ(journeyId, qIdx) {
  const q = sub15ById.get(journeyId)?.questions?.[qIdx];
  if (!q) throw new Error(`Missing Sub-15 question ${journeyId}[${qIdx}]`);
  return {
    ...q,
    answers: (q.answers || []).map((a) => ({ ...a })),
  };
}

export const SUB15_PACKS = [
  {
    id: 'pack-jovem-gaming',
    number: 951,
    date: '2026-12-25',
    dateStr: '2026-12-25',
    routeId: 'rio_santos',
    theme: 'Pack Games, YouTube & Fantasia',
    badgeLabel: '🎮 Pack Games',
    isSpecial: true,
    isSub15: true,
    isThemedPack: true,
    questions: [
      pickQ('sub15-08', 2), // Videogame famoso
      pickQ('sub15-09', 2), // Personagem de videogame
      pickQ('sub15-10', 2), // YouTuber / streamer BR
      pickQ('sub15-10', 4), // Console / tecnologia
      pickQ('sub15-08', 6), // Super-herói ou vilão
      pickQ('sub15-09', 6), // Criatura mágica ou do folclore
      pickQ('sub15-06', 5), // Filme de animação
    ],
  },
  {
    id: 'pack-jovem-futebol',
    number: 952,
    date: '2026-12-25',
    dateStr: '2026-12-25',
    routeId: 'estrada_real',
    theme: 'Pack Futebol & Esporte',
    badgeLabel: '⚽ Pack Futebol',
    isSpecial: true,
    isSub15: true,
    isThemedPack: true,
    questions: [
      pickQ('sub15-01', 0), // Jogador da Seleção BR
      pickQ('sub15-02', 0), // Clube brasileiro
      pickQ('sub15-10', 6), // Grande clube europeu/mundial
      pickQ('sub15-07', 0), // Termo/regra de futebol
      pickQ('sub15-04', 0), // Estádio no Brasil
      pickQ('sub15-05', 0), // Atleta brasileiro famoso
      pickQ('sub15-03', 0), // Esporte / modalidade
    ],
  },
  {
    id: 'pack-jovem-musica',
    number: 953,
    date: '2026-12-25',
    dateStr: '2026-12-25',
    routeId: 'litoral_nordestino',
    theme: 'Pack Música, Moda & Lifestyle',
    badgeLabel: '🎧 Pack Música & Moda',
    isSpecial: true,
    isSub15: true,
    isThemedPack: true,
    questions: [
      pickQ('sub15-08', 0), // Cantor/banda internacional
      pickQ('sub15-03', 5), // Cantor/banda brasileira
      pickQ('sub15-10', 0), // Estilo musical
      pickQ('sub15-09', 0), // Festival / evento no Brasil
      pickQ('sub15-08', 1), // Marca de tênis / calçado
      pickQ('sub15-09', 1), // Marca / loja de roupa
      pickQ('sub15-10', 1), // Peça de roupa ou acessório
    ],
  },
];
