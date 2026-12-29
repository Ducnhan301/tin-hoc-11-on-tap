(() => {
  const key = 'on-tap-11.theme';
  let dark = matchMedia('(prefers-color-scheme: dark)').matches;
  try { dark = (localStorage.getItem(key) || (dark?'dark':'light')) === 'dark'; } catch {}
  const apply = () => document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  apply();
  document.addEventListener('DOMContentLoaded', () => {
    const button = document.getElementById('theme');
    button.setAttribute('aria-pressed',dark);
    button.onclick = () => {
      dark = !dark;
      button.setAttribute('aria-pressed',dark);
      apply();
      try { localStorage.setItem(key,document.documentElement.dataset.theme); } catch {}
    };
  });
})();
