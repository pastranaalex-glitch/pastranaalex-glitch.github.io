/* Contador agregado de visualizaciones. Cloudflare Worker + D1.
   No almacena IP, cookies, user-agent, identificadores ni datos personales. */
const SITE = 'https://pastranaalex-glitch.github.io';
const IDS = [
  'paraiso-salud-juventud-paz',
  'promesas-biblicas',
  'jesus-nacio-25-diciembre',
  'el-sonido-que-falta',
  'cuando-el-mar-responde'
];
const ALLOWED = new Set(IDS);

function headers() {
  return {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': SITE,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
    'Referrer-Policy': 'no-referrer'
  };
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {status, headers: headers()});
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/videos') return json({ok:false, error:'Ruta no encontrada'},404);
    if (request.method === 'OPTIONS') {
      if (request.headers.get('Origin') !== SITE) return json({ok:false, error:'Origen no permitido'},403);
      return new Response(null, {status:204, headers: headers()});
    }
    if (request.method !== 'GET' && request.method !== 'POST')
      return json({ok:false, error:'Método no admitido'},405);
    if (!env.VIDEO_DB || typeof env.VIDEO_DB.prepare !== 'function')
      return json({ok:false, error:'Base de datos no configurada'},503);

    try {
      if (request.method === 'GET') {
        const result = await env.VIDEO_DB.prepare(
          'SELECT video_id, visualizaciones FROM ht_video_reproducciones'
        ).all();
        const visualizaciones = Object.fromEntries(IDS.map(id => [id, 0]));
        for (const row of result.results || []) {
          if (ALLOWED.has(row.video_id) && Number.isSafeInteger(row.visualizaciones) && row.visualizaciones >= 0)
            visualizaciones[row.video_id] = row.visualizaciones;
        }
        return json({ok:true, visualizaciones});
      }

      // Solo aceptamos reproducciones iniciadas desde nuestra web, no eventos arbitrarios.
      // El origen HTTP no es una protección criptográfica contra scripts maliciosos.
      if (request.headers.get('Origin') !== SITE)
        return json({ok:false, error:'Origen no permitido'},403);
      if (!String(request.headers.get('Content-Type') || '').toLowerCase().startsWith('application/json'))
        return json({ok:false, error:'Formato no admitido'},415);
      const contentLength = Number(request.headers.get('Content-Length') || 0);
      if (!Number.isFinite(contentLength) || contentLength > 256)
        return json({ok:false, error:'Petición demasiado grande'},413);
      const payload = await request.text();
      if (payload.length > 256) return json({ok:false, error:'Petición demasiado grande'},413);
      let body;
      try {body=JSON.parse(payload);} catch {return json({ok:false, error:'JSON inválido'},400);}
      if (!body || body.event !== 'view' || !ALLOWED.has(body.video))
        return json({ok:false, error:'Vídeo o evento no permitido'},400);

      await env.VIDEO_DB.prepare(
        'INSERT INTO ht_video_reproducciones (video_id, visualizaciones) VALUES (?, 1) ' +
        'ON CONFLICT(video_id) DO UPDATE SET visualizaciones = visualizaciones + 1'
      ).bind(body.video).run();
      const row = await env.VIDEO_DB.prepare(
        'SELECT visualizaciones FROM ht_video_reproducciones WHERE video_id = ?'
      ).bind(body.video).first();
      if (!row || !Number.isSafeInteger(row.visualizaciones))
        return json({ok:false, error:'No se pudo verificar el registro'},500);
      return json({ok:true, video:body.video, visualizaciones:row.visualizaciones});
    } catch (error) {
      // No devolver detalles internos ni guardar cuerpos de solicitudes.
      return json({ok:false, error:'Estadísticas temporalmente no disponibles'},503);
    }
  }
};
