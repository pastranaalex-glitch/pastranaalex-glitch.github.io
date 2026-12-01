/* Contadores públicos de la colección. Solo estadísticas agregadas, sin cookies. */
(() => {
  'use strict';
  const records = Array.isArray(window.CATALOGO_VIDEOS_HT) ? window.CATALOGO_VIDEOS_HT : [];
  const allowed = new Set(records.filter(item => item.estado === 'publicado').map(item => item.id));
  const formatted = value => new Intl.NumberFormat('es-ES').format(value);
  const views = new Map();
  const downloads = new Map();

  function endpoint() {
    const raw = window.HT_CONFIG?.videoStatsEndpoint;
    if (typeof raw !== 'string' || !raw.startsWith('https://')) return '';
    try {
      const url = new URL(raw);
      return url.protocol === 'https:' && url.pathname === '/api/videos' && !url.search && !url.hash ? url.href : '';
    } catch { return ''; }
  }

  function show() {
    document.querySelectorAll('[data-video-downloads]').forEach(el => {
      const id = el.dataset.videoDownloads;
      if (!allowed.has(id)) return;
      const n = downloads.get(id);
      el.textContent = Number.isSafeInteger(n) && n >= 0
        ? '↓ Descargas: ' + formatted(n) : '↓ Descargas: sin datos';
    });
    document.querySelectorAll('[data-video-views]').forEach(el => {
      const id = el.dataset.videoViews;
      if (!allowed.has(id)) return;
      const n = views.get(id);
      el.textContent = Number.isSafeInteger(n) && n >= 0
        ? '▶ Vistas: ' + formatted(n) : '▶ Vistas: pendientes';
    });
  }

  async function loadDownloads() {
    try {
      const response = await fetch('videos-estadisticas.json', {cache:'no-store', credentials:'omit'});
      if (!response.ok) throw Error('Sin estadísticas de descargas');
      const data = await response.json();
      if (data.version !== 1 || typeof data.videos !== 'object' || !data.videos) throw Error('Formato inválido');
      allowed.forEach(id => {
        const d = data.videos[id];
        if (d?.disponible === true && Number.isSafeInteger(d.descargas) && d.descargas >= 0)
          downloads.set(id, d.descargas);
      });
    } catch { /* No presentar cantidades inventadas. */ }
    show();
  }

  async function loadViews() {
    const url = endpoint();
    if (!url) { show(); return; }
    try {
      const response = await fetch(url, {cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer'});
      if (!response.ok) throw Error('No disponible');
      const data = await response.json();
      if (data.ok !== true || !data.visualizaciones || typeof data.visualizaciones !== 'object') throw Error('Formato incorrecto');
      allowed.forEach(id => {
        const n = data.visualizaciones[id];
        if (Number.isSafeInteger(n) && n >= 0) views.set(id,n);
      });
    } catch { /* Si el backend falla, el contador permanece pendiente. */ }
    show();
  }

  window.addEventListener('ht:video-view', async event => {
    const id = event.detail?.id;
    const url = endpoint();
    if (!allowed.has(id) || !url) return;
    try {
      const response = await fetch(url, {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({video:id, event:'view'}),
        credentials:'omit', referrerPolicy:'no-referrer', keepalive:true
      });
      if (!response.ok) throw Error('No registrado');
      const data = await response.json();
      if (data.ok === true && Number.isSafeInteger(data.visualizaciones) && data.visualizaciones >= 0)
        views.set(id, data.visualizaciones);
    } catch { /* No mostrar un registro que no se ha confirmado. */ }
    show();
  });

  show();
  loadDownloads();
  loadViews();
})();
