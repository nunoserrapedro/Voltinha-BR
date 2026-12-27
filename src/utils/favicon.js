// Browser theme-color synced with Voltinha Brasil Claro / Noite no Rio (Tropical Teal V + Ipê Gold dot favicon)

const THEME_COLORS = {
  board: '#FFFBF4',
  dark: '#0E1A1F',
};

export function updateFaviconForTheme(theme = 'board') {
  if (typeof document === 'undefined') return;
  const key = theme === 'dark' ? 'dark' : 'board';

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', THEME_COLORS[key]);
  }
}

