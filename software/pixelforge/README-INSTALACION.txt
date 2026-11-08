PIXELFORGE - FOTOS, VIDEO Y COLLAGES
Versión actualizada: 30/10/2026

NUEVO MÓDULO COLLAGE
- Plantillas: cuadrícula, mosaico, destacada, filas, columnas, Polaroid y libre.
- 1 a 20 fotografías importadas en un mismo collage.
- Formatos: cuadrado 1:1, retrato 4:5, historia 9:16, horizontal 16:9 y 3:2.
- Edición individual: selección, orden, zoom, desplazamiento, giro y volteo.
- Ajustes: separación, márgenes, esquinas redondeadas, bordes, fondo y texto.
- Exportar a JPG (1080, 2048 o 3000 px), compartir/guardar en Fotos de iOS.
- Guardar y restaurar un borrador local con IndexedDB.
- Enviar el collage final al editor de PixelForge como una nueva capa.
- Archivos JPG, PNG, WebP y, donde el navegador permita decodificarlos, HEIC/HEIF.

PARA PUBLICAR GRATIS:
1. Despliega este ZIP en Netlify Drop o sube el CONTENIDO completo de la carpeta.
2. NO subas solo el archivo index.html: necesita assets/, collage/, icons/, manifest.webmanifest y sw.js.
3. Abre la URL HTTPS en Safari del iPhone.
4. Compartir > Agregar a pantalla de inicio > Abrir como app web.
5. Si ya habías publicado PixelForge, actualiza el mismo sitio y recarga Safari.
   El service worker puede necesitar otra apertura para actualizar su caché.

PRIVACIDAD Y LIMITACIONES:
Las fotos se procesan dentro del navegador: no hay servicio de carga de fotos.
El borrador local no es una copia de seguridad permanente: iOS puede eliminar datos
de almacenamiento web; exporta una copia de los collages importantes.
Este paquete contiene la versión web compilada que proporcionaste, conservada,
y el nuevo módulo con código legible en collage/collage.js y collage/collage.css.
No incluye los fuentes React originales ni herramientas de compilación.
Las opciones del editor existente se mantienen sin reescribirlas.
Probar las exportaciones en Safari/iPhone real, especialmente con archivos HEIC.


VIDEO PLUS (31/10/2026)
- En el editor de vídeo se añadió selector de transiciones entre clips: fundido a negro, fundido a blanco y oscurecimiento suave.
- Las transiciones se aplican al exportar; la vista previa del montaje todavía muestra cortes directos. No se solapan clips ni se mezclan pistas de audio.
- Extraer audio de vídeos a WAV: funciona si Safari puede decodificar el formato; máximo de 10 minutos y recomendado hasta 350 MB. La operación es local.
- Para exportar vídeo con transiciones se mantienen los requisitos de compatibilidad del motor de exportación original.
