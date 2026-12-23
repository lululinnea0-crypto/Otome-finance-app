/* Serevathia Finance — buzón de bienvenida. Mantiene el gancho anterior sin desbloqueos. */
(() => {
  'use strict';
  // El temporizador existente continúa con sus mensajes sorpresa normales.
  window.cdmMemories = { maybeSurprise() { return false; } };
  const $ = id => document.getElementById(id);
  const app = $('app-section'), home = $('home-view'), menu = $('main-menu');
  const letters = window.serevathiaWelcomeLetters;
  if (!app || !home || !menu || !letters || typeof showView !== 'function' || $('memories-view')) return;
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const button = (text, action, cls) => {
    const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', action); return b;
  };
  const view = el('section', 'cdm-section'); view.id = 'memories-view'; view.hidden = true; home.after(view);
  const head = el('header', 'card sv-mail-head');
  head.append(el('div', 'sv-mail-ornament', '✧ ── ✉ ── ✧'), el('h2', '', 'Correspondencia de Serevathia'), el('p', 'description', 'Un pequeño rincón para las palabras de tu compañero.'));
  const body = el('div', 'sv-mail-body'); view.append(head, body);
  const nav = button('✉ Correspondencia', () => showView('memories'), ''); nav.dataset.cdmView = 'memories';
  menu.insertBefore(nav, menu.querySelector('[data-cdm-view="settings"]') || null);
  let opened = false, owner = null, character = null;
  function clear() { opened = false; owner = null; character = null; body.replaceChildren(); }
  function draw() {
    body.replaceChildren();
    if (!currentUserId || app.hidden) return;
    if (owner !== currentUserId || character !== selectedCharacter) { opened = false; owner = currentUserId; character = selectedCharacter; }
    const entry = Object.prototype.hasOwnProperty.call(letters, character) ? letters[character] : null;
    if (!entry) { body.append(el('p', 'description', 'Elige un compañero en Configuración para leer su carta de bienvenida.')); return; }
    const cover = el('section', 'card sv-mail-cover');
    const image = el('img', 'sv-mail-portrait'); image.alt = entry.name; image.src = `images/serevathia/${entry.folder}/normal.png`; image.addEventListener('error', () => { image.hidden = true; });
    const intro = el('div', 'sv-mail-intro'); intro.append(el('small', 'description', 'Tu compañero'), el('h3', '', entry.name), el('p', 'description', 'Una carta de bienvenida gratuita, disponible cuando quieras.'));
    cover.append(image, intro); body.append(cover);
    const paper = el('article', 'sv-mail-paper'); paper.style.setProperty('--seal', entry.color);
    paper.append(el('p', 'sv-mail-eyebrow', 'CARTA DE BIENVENIDA'), el('h3', '', entry.title));
    const seal = el('div', 'sv-mail-seal', entry.seal); seal.setAttribute('aria-hidden', 'true');
    if (!opened) {
      paper.append(el('p', 'sv-mail-origin', 'Una carta de ' + entry.name), seal);
      paper.append(button('Abrir carta ♡', () => { opened = true; draw(); body.querySelector('.sv-mail-paper h3')?.focus(); }, 'sv-mail-action'));
    } else {
      const heading = paper.querySelector('h3'); heading.tabIndex = -1;
      const name = typeof companionProfileName === 'function' ? companionProfileName() : '';
      paper.append(el('p', 'sv-mail-origin', entry.origin), el('p', 'sv-mail-greeting', name ? 'Para ti, ' + name + ':' : entry.greeting + ':'), el('p', 'sv-mail-text', entry.text), el('p', 'sv-mail-signature', entry.signature + '\n' + entry.name), seal);
      paper.append(button('Cerrar carta', () => { opened = false; draw(); body.querySelector('.sv-mail-action')?.focus(); }, 'sv-mail-action'));
    }
    body.append(paper, el('p', 'description sv-mail-note', 'Las cartas de bienvenida no requieren pagos, ahorros ni registros financieros.'));
  }
  const priorView = showView;
  showView = function(v) {
    if (v !== 'memories') { view.hidden = true; clear(); return priorView(v); }
    if (!currentUserId || app.hidden) return;
    const result = priorView('home'); home.hidden = true; view.hidden = false; app.dataset.cdmView = 'memories';
    for (const b of menu.querySelectorAll('[data-cdm-view]')) { const active = b === nav; b.classList.toggle('active', active); if (active) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }
    $('nav-finance')?.classList.remove('active'); $('nav-business')?.classList.remove('active');
    draw(); return result;
  };
  const priorScreen = showScreen;
  showScreen = function(s) { const result = priorScreen(s); if (s !== 'app' || app.hidden) { view.hidden = true; clear(); } return result; };
})();
