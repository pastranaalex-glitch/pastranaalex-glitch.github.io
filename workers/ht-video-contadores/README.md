# Contador de reproducciones de vídeos — Herramientas Teocráticas

**Estado:** código preparado; **no desplegado automáticamente**. El sitio muestra las descargas agregadas de GitHub, pero las visualizaciones permanecen «pendientes» hasta conectar este Worker.

## Publicación única en Cloudflare

1. En Cloudflare, entra en **Workers & Pages → D1** y crea una base de datos llamada `ht-videos`.
2. Abre esa base, entra en **Console**, pega el contenido de `schema.sql` y ejecútalo.
3. En **Workers & Pages**, crea un Worker independiente, por ejemplo `herramientas-teocraticas-videos`. En **Edit code**, sustituye su contenido por `worker.js` y despliega.
4. En **Settings → Bindings**, añade una vinculación **D1 Database** de nombre de variable **`VIDEO_DB`**, seleccionando la base de datos creada. Despliega los cambios del Worker.
5. Comprueba que `https://<tu-worker>.workers.dev/api/videos` responde con `{"ok":true,"visualizaciones":{...}}`.
6. En GitHub, abre `herramientas-teocraticas/config.js` y configura `videoStatsEndpoint` con esa URL **HTTPS real terminada en `/api/videos`**. No escribas la URL si el Worker no existe aún.

No es necesario crear usuarios, contraseñas ni tokens públicos para los espectadores. **No sustituir ni modificar** los Workers existentes de sugerencias o estadísticas.

## Comportamiento

- La web registra una visualización **después de cinco segundos de reproducción real**, una sola vez por cada apertura del reproductor. No suma simplemente abrir una ficha.
- Solo persiste en D1 `video_id` y `visualizaciones` (contador acumulado).
- No se almacenan IP, nombres, cookies, user-agents ni identificadores personales en esta base.
- La comprobación de `Origin` reduce envíos ajenos desde navegadores, pero no evita que un actor automatizado falsee contadores. Las cifras son orientativas, no usuarios únicos.
- La web muestra el resultado del servidor únicamente tras una confirmación. Si el Worker no está configurado o falla, muestra «Vistas: pendientes» en lugar de un cero inventado.
- Las descargas de MP4 se actualizan por GitHub Actions cada 6 horas. Las cifras de GitHub pueden incluir reproducciones en línea.
- La reproducción fuera de la web, incluidos vídeos compartidos o descargados, no envía eventos a este Worker.

Documentación: https://developers.cloudflare.com/d1/get-started/
