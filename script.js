(() => {
  'use strict';

  const STATUS_API = 'https://api.mcsrvstat.us/3/cubesmp.onplugged.host';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------- Top bar on scroll ---------- */
  const header = $('#site-header');
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 10);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Mobile menu ---------- */
  const burger = $('.burger');
  const nav = $('#site-nav');
  const setNav = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    nav.classList.toggle('open', open);
  };
  const closeNav = () => {
    if (nav.contains(document.activeElement)) burger.focus();
    setNav(false);
  };
  burger.addEventListener('click', () => {
    setNav(burger.getAttribute('aria-expanded') !== 'true');
  });
  $$('a', nav).forEach((a) => a.addEventListener('click', closeNav));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeNav();
  });
  document.addEventListener('click', (e) => {
    if (!nav.classList.contains('open')) return;
    if (!nav.contains(e.target) && !burger.contains(e.target)) closeNav();
  });

  /* ---------- Copy to clipboard ---------- */
  const toast = $('#toast');
  const toastText = $('#toast-text');
  let toastTimer;
  const showToast = (message) => {
    toastText.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  };

  const copyText = async (text) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (err) { /* use the fallback below */ }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch (err) {
      return false;
    }
  };

  $$('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy;
      const ok = await copyText(text);
      if (!ok) {
        showToast('Could not copy. Select the address and copy it by hand.');
        return;
      }
      const label = btn.querySelector('.copy-label');
      if (label) {
        if (!btn.dataset.originalLabel) btn.dataset.originalLabel = label.textContent;
        label.textContent = btn.dataset.copiedLabel || 'COPIED!';
      }
      btn.classList.add('copied');
      clearTimeout(btn._copyTimer);
      btn._copyTimer = setTimeout(() => {
        btn.classList.remove('copied');
        if (label) label.textContent = btn.dataset.originalLabel;
      }, 2000);
      showToast(btn.dataset.toast || ('Copied ' + text));
    });
  });

  /* ---------- Live server status ---------- */
  const statusChip = $('#status-chip');
  const statusChipText = $('#status-chip-text');
  const statStatus = $('#stat-status');
  const statPlayers = $('#stat-players');
  const statPlayersNote = $('#stat-players-note');
  const statVersion = $('#stat-version');

  const setChip = (state, text) => {
    statusChip.dataset.state = state;
    statusChipText.textContent = text;
  };
  const setStatStatus = (state, text) => {
    statStatus.className = 'stat-value' + (state ? ' ' + state : '');
    statStatus.textContent = '';
    const dot = document.createElement('i');
    dot.className = 'dot';
    dot.setAttribute('aria-hidden', 'true');
    statStatus.appendChild(dot);
    statStatus.appendChild(document.createTextNode(text));
  };

  async function loadStatus() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const res = await fetch(STATUS_API, { signal: controller.signal, headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (data && data.online) {
        const online = Number(data.players && data.players.online) || 0;
        const max = Number(data.players && data.players.max) || 0;
        setChip('online', max ? 'Online · ' + online + ' / ' + max : 'Online');
        setStatStatus('online', 'Online');
        statPlayers.textContent = max ? online + ' / ' + max : String(online);
        statPlayersNote.textContent = online === 0
          ? 'No one online yet. Be the first to join!'
          : 'playing right now';
        statVersion.textContent = typeof data.version === 'string' && data.version ? data.version : '—';
      } else {
        setChip('offline', 'Offline');
        setStatStatus('offline', 'Offline');
        statPlayers.textContent = '—';
        statPlayersNote.textContent = 'The server is not answering right now.';
        statVersion.textContent = '—';
      }
    } catch (err) {
      setChip('unknown', 'Status N/A');
      setStatStatus('unknown', 'Status N/A');
      statPlayers.textContent = '—';
      statPlayersNote.textContent = 'Could not load live data. Try the IP above.';
      statVersion.textContent = '—';
    } finally {
      clearTimeout(timer);
    }
  }
  loadStatus();
  setInterval(loadStatus, 60000);
})();
