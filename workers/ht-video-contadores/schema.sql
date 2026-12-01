-- Ejecutar UNA sola vez en la consola de Cloudflare D1.
-- Únicamente sumas globales. No se guardan IP, cookies ni identificadores.
CREATE TABLE IF NOT EXISTS ht_video_reproducciones (
  video_id TEXT PRIMARY KEY NOT NULL,
  visualizaciones INTEGER NOT NULL DEFAULT 0 CHECK (visualizaciones >= 0)
);
