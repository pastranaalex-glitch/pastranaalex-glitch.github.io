(() => {
  'use strict';
  const records = Array.isArray(window.CATALOGO_VIDEOS_HT) ? window.CATALOGO_VIDEOS_HT : [];
  const groups = ['biblicos', 'naturaleza'];
  const dialog = document.getElementById('video-dialog');
  const player = document.getElementById('video-player');
  const title = document.getElementById('video-dialog-title');
  const note = document.getElementById('video-dialog-note');
  const feedback = document.getElementById('video-feedback');
  let lastFocus = null;
  let current = null;
  let viewSent = false;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  function mediaUrl(value) {
    if (typeof value !== 'string' || !value || value.includes('\\')) return null;
    try {
      const url = new URL(value, document.baseURI);
      if (url.username || url.password || !/\.mp4$/i.test(url.pathname)) return null;
      if (url.origin === location.origin && ['https:', 'http:'].includes(url.protocol)) return url.href;
      if (url.protocol === 'https:' && url.hostname === 'github.com' &&
          url.pathname.startsWith('/pastranaalex-glitch/pastranaalex-glitch.github.io/releases/download/')) return url.href;
    } catch { /* Invalid catalogue URL: leave playback unavailable. */ }
    return null;
  }
  function posterUrl(value) {
    return typeof value === 'string' && /^imagenes\/[a-zA-Z0-9._-]+\.(svg|png|jpe?g|webp)$/.test(value) ? value : '';
  }
  function available(item) {
    return item.estado === 'publicado' && Boolean(mediaUrl(item.archivo));
  }
  function render() {
    groups.forEach(category => {
      const grid = document.getElementById('videos-' + category);
      if (!grid) return;
      grid.innerHTML = records.filter(item => item.categoria === category).map(item => {
        const published = available(item);
        const poster = posterUrl(item.portada);
        const download = mediaUrl(item.descarga || item.archivo);
        return `<article class="ht-video-card" id="video-${escape(item.id)}">
          ${poster ? `<img src="${escape(poster)}" alt="${escape(item.portadaAlt || '')}" width="640" height="360" loading="lazy">` : ''}
          <div class="ht-video-card-body"><span class="ht-media-badge">${published ? 'Disponible' : 'Próximamente'}</span>
          <h3>${escape(item.titulo)}</h3><p>${escape(item.descripcion)}</p>
          ${published && item.duracion ? `<span class="ht-video-meta">Duración: ${escape(item.duracion)}</span>` : ''}
          ${published ? `<div class="ht-video-counters" data-video-counters="${escape(item.id)}" aria-label="Estadísticas del vídeo"><span data-video-views="${escape(item.id)}" title="Reproducciones de al menos cinco segundos desde esta web">▶ Vistas: pendientes</span><span data-video-downloads="${escape(item.id)}" title="Solicitudes del MP4 registradas por GitHub Releases, pueden incluir reproducciones">↓ Descargas: consultando…</span></div>` : ''}
          ${item.nota ? `<p class="ht-video-note">${escape(item.nota)}</p>` : ''}
          ${published ? `<div class="ht-video-actions"><button class="btn btn-primary" type="button" data-video-play="${escape(item.id)}">Ver vídeo</button>${download ? `<a class="btn btn-secondary" href="${escape(download)}" data-video-download="${escape(item.id)}" download>Descargar MP4</a>` : ''}</div>` : ''}
          </div></article>`;
      }).join('');
    });
  }
  function setFilter(category) {
    const active = groups.includes(category) ? category : 'todos';
    document.querySelectorAll('[data-video-filter]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.videoFilter === active)));
    groups.forEach(group => { const section = document.getElementById(group); if(section) section.hidden = active !== 'todos' && active !== group; });
  }
  function metric(kind, item) {
    // Solo eventos de la página. El módulo independiente registra visualizaciones
    // cuando el backend está configurado; no almacena datos de visitantes.
    window.dispatchEvent(new CustomEvent('ht:video-' + kind, {detail: {id:item.id}}));
  }
  function openVideo(id, trigger) {
    const item = records.find(record => record.id === id);
    if (!item || !available(item)) return;
    if (!dialog || typeof dialog.showModal !== 'function') { location.href = mediaUrl(item.archivo); return; }
    lastFocus = trigger;
    current = item;
    viewSent = false;
    feedback.hidden = true;
    title.textContent = item.titulo;
    note.textContent = item.nota || '';
    player.src = mediaUrl(item.archivo);
    const poster = posterUrl(item.portada);
    if (poster) player.poster = poster;
    else player.removeAttribute('poster');
    dialog.showModal();
    player.play().catch(() => {});
    document.getElementById('video-close').focus();
  }
  render();
  setFilter(location.hash.slice(1));
  document.querySelectorAll('[data-video-filter]').forEach(button => button.addEventListener('click', () => {
    const value = button.dataset.videoFilter;
    setFilter(value);
    history.replaceState(null, '', value === 'todos' ? location.pathname : '#' + value);
  }));
  window.addEventListener('hashchange', () => setFilter(location.hash.slice(1)));
  document.addEventListener('click', event => {
    const play = event.target.closest('[data-video-play]');
    if (play) openVideo(play.dataset.videoPlay, play);
    const link = event.target.closest('[data-video-download]');
    if (link) { const item = records.find(record => record.id === link.dataset.videoDownload); if (item && available(item)) metric('download', item); }
  });
  if (dialog && player) {
    document.getElementById('video-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => {
      player.pause(); player.removeAttribute('src'); player.load(); current = null;
      if (lastFocus?.isConnected) lastFocus.focus();
    });
    player.addEventListener('timeupdate', () => {
      if (!current || viewSent || player.seeking) return;
      let watched = 0;
      for (let i = 0; i < player.played.length; i++) watched += player.played.end(i) - player.played.start(i);
      if (watched >= 5) { viewSent = true; metric('view', current); }
    });
    player.addEventListener('ended', () => { if (current) metric('complete', current); });
    player.addEventListener('error', () => { if (current) feedback.hidden = false; });
  }
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
