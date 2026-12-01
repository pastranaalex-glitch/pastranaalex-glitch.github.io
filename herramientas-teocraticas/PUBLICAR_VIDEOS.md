# Publicar vídeos en Herramientas Teocráticas

La colección está en `videos.html`, con una noticia y el aviso «Próximamente»
en `index.html`. El catálogo público se edita en `videos-catalogo.js`.
No se ha publicado ningún MP4 con esta actualización.

## Añadir o activar un vídeo

1. Preparar la versión final revisada del MP4 y una portada propia.
2. Alojar el MP4 en una ruta del sitio o en un GitHub Release de este repositorio.
   Los enlaces privados de ChatGPT/Library no sirven como alojamiento público.
3. En el registro del catálogo, establecer `archivo` y `descarga` con la URL
   del MP4, `duracion` y `fecha` reales, y cambiar `estado` a `publicado`.
4. Mantener `categoria` como `biblicos` o `naturaleza`. Usar un `id` único.
5. Revisar la reproducción, la descarga y la presentación en móvil.

Mientras el estado sea `proximamente` o falte un archivo válido, la ficha no
ofrece botones de reproducción o descarga. El reproductor se detiene al cerrar
la ventana. Los visitantes no necesitan cuenta.

## Noticias y uso de los vídeos

La noticia permanece visible hasta que el propietario la actualice. No tiene
caducidad automática. El texto explica el uso personal y la posibilidad de
compartir los vídeos para beneficiar a otras personas. El proyecto es
independiente y no oficial.

## Estadísticas

`videos.js` distingue los eventos `view`, `complete` y `download`. Una vista
del reproductor se registra una sola vez por apertura después de cinco segundos;
pausar y continuar no genera otra. `download` es una solicitud de descarga,
no una garantía de que se haya guardado el archivo ni una persona única.

No hay un contador global de vídeos activo en esta publicación. No se muestran
cifras ficticias. Para activar la recogida agregada, primero hay que preparar y
verificar un servicio HTTPS y configurar `HT_CONFIG.videoStatsEndpoint`.
Hasta entonces no se envían esos eventos fuera de la página. Los contadores
existentes de descargas de aplicaciones no se modifican.

Un MP4 abierto después en otro reproductor o enviado por WhatsApp no informa
a esta web de sus reproducciones. No se deben sumar esas vistas como si se
conocieran.
