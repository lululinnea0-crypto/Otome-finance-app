/* Interfaz solamente: observa el compañero ya cargado por script.js. No toca Supabase. */
(() => {
  const app = document.getElementById('app-section');
  const name = document.getElementById('companion-name');
  const image = document.getElementById('companion-image');
  const select = document.getElementById('dash-theme');
  const keys = ['nathaniel','castiel','lysandro','kentin','armin','default'];
  const storageKey = 'cdm.visualTheme.v1';
  let preference = 'auto';
  try { const saved = localStorage.getItem(storageKey); if (keys.includes(saved) || saved === 'auto') preference = saved; } catch (_) {}
  select.value = preference;
  function activeCompanion() {
    const text = (name.textContent || '').toLowerCase();
    const src = (image.getAttribute('src') || '').toLowerCase();
    return keys.slice(0,-1).find(k => new RegExp('\\b'+k+'\\b','i').test(text)) || keys.slice(0,-1).find(k => src.includes(k)) || 'default';
  }
  function applyTheme() { app.dataset.theme = preference === 'auto' ? activeCompanion() : preference; }
  select.addEventListener('change', () => {
    preference = select.value;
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
