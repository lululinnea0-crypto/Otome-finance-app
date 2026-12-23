/* Serevathia Finance: temas visuales. No modifica Supabase ni datos financieros. */
(() => {
  const app = document.getElementById('app-section');
  const name = document.getElementById('companion-name');
  const image = document.getElementById('companion-image');
  const select = document.getElementById('dash-theme');
  if (!app || !name || !image || !select) return;
  // Claves anteriores conservadas para perfil, CSS y preferencias guardadas.
  const keys = ['nathaniel','castiel','lysandro','kentin','armin','default'];
  const originalNames = {nathaniel:'aelric',castiel:'darian',lysandro:'eryndel',kentin:'renard',armin:'vael'};
  const labels = {
    "default": "Fantasía romántica",
    "nathaniel": "Aelric · Corona del Sol",
    "castiel": "Darian · Juramento nocturno",
    "lysandro": "Eryndel · Luz de luna",
    "kentin": "Renard · Bosque del crepúsculo",
    "armin": "Vael · Eternidad velada"
  };
  for (const option of select.options) {
    if (Object.prototype.hasOwnProperty.call(labels, option.value)) option.textContent = labels[option.value];
  }
  const storageKey = 'cdm.visualTheme.v1';
  let preference = 'auto';
  const validPreference = value => value === 'auto' || keys.includes(value);
  try { const saved = localStorage.getItem(storageKey); if (validPreference(saved)) preference = saved; } catch (_) {}
  select.value = preference;
  function activeCompanion() {
    const text = (name.textContent || '').trim().toLowerCase();
    const src = (image.getAttribute('src') || '').toLowerCase();
    for (const [key, firstName] of Object.entries(originalNames)) {
      if (text === firstName || text.startsWith(firstName + ' ') || text === key || text.startsWith(key + ' ')) return key;
    }
    for (const [key, firstName] of Object.entries(originalNames)) {
      if (src.includes('/serevathia/' + firstName + '/') || new RegExp('(?:^|/)' + key + '(?:feliz|enojado)?[.]png(?:[?#].*)?$').test(src)) return key;
    }
    return 'default';
  }
  function applyTheme() { app.dataset.theme = preference === 'auto' ? activeCompanion() : preference; }
  select.addEventListener('change', () => {
    preference = validPreference(select.value) ? select.value : 'auto';
    select.value = preference;
    try { localStorage.setItem(storageKey, preference); } catch (_) {}
    applyTheme();
  });
  const observer = new MutationObserver(applyTheme);
  observer.observe(name, {childList:true,characterData:true,subtree:true});
  observer.observe(image, {attributes:true,attributeFilter:['src']});
  applyTheme();
  // Reutiliza la navegación existente. Los accesos solo desplazan la vista financiera.
  app.addEventListener('click', event => {
    const button = event.target.closest('[data-dash-jump]');
    if (!button) return;
    const financeButton = app.querySelector('#main-menu button[onclick="showView(\'finance\')"]');
    if (financeButton) financeButton.click();
    requestAnimationFrame(() => {
      const target = document.getElementById(button.dataset.dashJump);
      if (target) target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
    });
  });
  const eye = document.getElementById('dash-eye');
  const balance = app.querySelector('.dash-balance');
  eye.addEventListener('click', () => {
    const hidden = balance.dataset.private !== 'true';
    balance.dataset.private = String(hidden);
    eye.setAttribute('aria-pressed', String(hidden));
    eye.setAttribute('aria-label', hidden ? 'Mostrar balance' : 'Ocultar balance');
  });
})();
