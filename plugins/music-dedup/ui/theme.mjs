const colors = [
  '--smw-bg-panel', '--smw-bg-input', '--smw-bg-hover', '--smw-border',
  '--smw-border-soft', '--smw-text-body', '--smw-text-secondary', '--smw-button-primary',
  '--smw-scrollbar-thumb', '--smw-error-text',
];

export function applyTheme(theme) {
  if (!['dark', 'light', 'normal'].includes(theme?.colorScheme) || !theme.colors) return;
  const valid = name => typeof theme.colors[name] === 'string' && CSS.supports('color', theme.colors[name]);
  if (!valid('--smw-text-body') || !valid('--smw-bg-panel')) return;
  const root = document.documentElement;
  for (const name of colors) {
    if (valid(name)) root.style.setProperty(name, theme.colors[name]);
    else root.style.removeProperty(name);
  }
  root.style.colorScheme = theme.colorScheme;
  root.dataset.monoHostTheme = '';
}
