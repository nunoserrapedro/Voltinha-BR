/**
 * Garagem da Voltinha Brasil — Unlockable Road Avatars & Collectible Trophy Badges
 * Shared between server.js (authoritative unlock/award logic) and frontend UI.
 * Internal slot IDs are preserved for sprite & unlock compatibility.
 */

export const GARAGE_AVATARS = [
  {
    id: 'classic',
    emoji: '',
    name: 'Fusca',
    rarity: 'Padrão',
    unlockHint: 'Disponível para todos os viajantes',
    tier: 0,
  },
  {
    id: 'tram28',
    emoji: '',
    name: 'Caloi 10',
    rarity: 'Edição Limitada',
    unlockHint: 'Pioneiro BR (jogou na semana de lançamento)',
    tier: 1,
  },
  {
    id: 'vespa',
    emoji: '',
    name: 'Honda CG 125',
    rarity: 'Viajante',
    unlockHint: 'Jogue 3 dias ou faça 150+ km em uma partida do Partiu',
    tier: 1,
  },
  {
    id: '2cv',
    emoji: '',
    name: 'Kombi',
    rarity: 'Clássico',
    unlockHint: 'Jogue 5 dias ou faça 300+ km em uma partida do Partiu',
    tier: 1,
  },
  {
    id: 'casal_boss',
    emoji: '',
    name: 'Brasília',
    rarity: 'Clássico',
    unlockHint: 'Chegue a 1.000 km acumulados ou faça 400+ km em uma partida do Partiu',
    tier: 2,
  },
  {
    id: 'cestos',
    emoji: '',
    name: 'Fiat Uno com Escada',
    rarity: 'Raro',
    unlockHint: 'Acerte uma Onça-pintada (100 km), gabarite 7/7 ou jogue 7 dias',
    tier: 2,
  },
  {
    id: 'umm',
    emoji: '',
    name: 'Chevette',
    rarity: 'Raro',
    unlockHint: 'Entre no Top 5 do Dia no Ranking Geral',
    tier: 2,
  },
  {
    id: 'f1',
    emoji: '',
    name: 'Opala',
    rarity: 'Épico',
    unlockHint: 'Alcance o #1 do Dia no Ranking Geral',
    tier: 3,
  },
  {
    id: 'caravela',
    emoji: '',
    name: 'Gurgel',
    rarity: 'Épico',
    unlockHint: 'Entre no Top 5 da Semana no Ranking Geral',
    tier: 3,
  },
  {
    id: 'rocket',
    emoji: '',
    name: '14-Bis',
    rarity: 'Lendário',
    unlockHint: 'Alcance o #1 da Semana no Ranking Geral',
    tier: 4,
  },
];

export const GARAGE_AVATAR_MAP = Object.fromEntries(
  GARAGE_AVATARS.map((a) => [a.id, a])
);

export const TROPHY_BADGES = [
  {
    id: 'week_champ',
    emoji: '',
    label: 'Camisa 10 da Semana',
    criterion: '#1 da Semana no Ranking Geral',
    desc: '#1 da Semana no Ranking Geral',
  },
  {
    id: 'day_winner',
    emoji: '',
    label: 'Rei da Estrada',
    criterion: '#1 do Dia no Ranking Geral',
    desc: '#1 do Dia no Ranking Geral',
  },
  {
    id: 'top5_week',
    emoji: '',
    label: 'Top 5 Semana',
    desc: 'Ficou no Top 5 da semana',
  },
  {
    id: 'top5_day',
    emoji: '',
    label: 'Top 5 Dia',
    desc: 'Ficou no Top 5 do dia',
  },
  {
    id: 'lynx_hunter',
    emoji: '',
    label: 'Onça 100 km',
    desc: 'Acertou uma resposta raríssima de 100 km',
  },
  {
    id: 'perfect_7',
    emoji: '',
    label: 'Gabaritou 7/7',
    desc: 'Acertou todas as 7 perguntas em uma partida do Partiu',
  },
  {
    id: 'streak_7',
    emoji: '',
    label: 'Sequência 7d',
    desc: 'Chegou a 7 dias seguidos jogando',
  },
  {
    id: 'xmas_pioneer',
    emoji: '',
    label: 'Pioneiro BR',
    desc: 'Jogou na semana de lançamento do Partiu',
  },
];

export const TROPHY_BADGE_MAP = Object.fromEntries(
  TROPHY_BADGES.map((t) => [t.id, t])
);

export function getAvatarById(id) {
  return GARAGE_AVATAR_MAP[id] || GARAGE_AVATARS[0];
}

/**
 * Given a player's trophy counts and lifetime stats, returns the ordered array
 * of unlocked avatar IDs.
 */
export function computeUnlockedAvatars(trophies = {}, stats = {}) {
  const unlocked = new Set(['classic']);
  const t = trophies || {};
  const daysPlayed = Number(stats.daysPlayed || 0);
  const bestSingleKm = Number(stats.bestSingleKm || 0);
  const allTimeKm = Number(stats.allTimeKm || 0);
  const todayKm = Number(stats.todayKm || 0);

  if ((t.xmas_pioneer || 0) > 0) unlocked.add('tram28');
  if (daysPlayed >= 3 || bestSingleKm >= 150 || todayKm >= 150 || allTimeKm >= 250) {
    unlocked.add('vespa');
  }
  if (daysPlayed >= 5 || bestSingleKm >= 300 || todayKm >= 300 || allTimeKm >= 600) {
    unlocked.add('2cv');
  }
  if (allTimeKm >= 1000 || bestSingleKm >= 400 || todayKm >= 400) {
    unlocked.add('casal_boss');
  }
  if ((t.lynx_hunter || 0) > 0 || (t.perfect_7 || 0) > 0 || (t.streak_7 || 0) > 0 || daysPlayed >= 7) {
    unlocked.add('cestos');
  }
  if ((t.top5_day || 0) > 0 || (t.day_winner || 0) > 0 || (t.top5_week || 0) > 0 || (t.week_champ || 0) > 0) {
    unlocked.add('umm');
  }
  if ((t.day_winner || 0) > 0 || (t.week_champ || 0) > 0) {
    unlocked.add('f1');
  }
  if ((t.top5_week || 0) > 0 || (t.week_champ || 0) > 0) {
    unlocked.add('caravela');
  }
  if ((t.week_champ || 0) > 0) {
    unlocked.add('rocket');
  }

  return GARAGE_AVATARS.map((a) => a.id).filter((id) => unlocked.has(id));
}
