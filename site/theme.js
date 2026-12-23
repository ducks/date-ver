// Add the same home link to immutable revision pages.
const heading = document.querySelector('header h1');
if (!heading.querySelector('a')) {
  const home = document.createElement('a');
  home.href = '/';
  home.textContent = heading.textContent;
  heading.replaceChildren(home);
}

const themeToggle = document.getElementById('themeToggle');
const html = document.documentElement;
try {
  const saved = localStorage.getItem('theme');
  if (saved) html.dataset.theme = saved;
} catch { /* Storage may be disabled. */ }

themeToggle.addEventListener('click', () => {
  const system = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const current = html.dataset.theme || system;
  html.dataset.theme = current === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem('theme', html.dataset.theme);
  } catch { /* The current page still responds. */ }
});
