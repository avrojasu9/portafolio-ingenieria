# Sitio web del portafolio profesional V3.4

Para una prueba local completa, ejecuta `../INICIAR_EN_WINDOWS.bat` o `python ../servidor_local.py` desde la carpeta principal.

Para publicar en GitHub Pages (después de revisar permisos), copia **el contenido de `SITIO_WEB`** a la raíz del repositorio, incluyendo `.nojekyll`, `dashboard/`, `software/` y `validadores/`. Se trata de un sitio estático. No es necesario ni posible ejecutar el backend Python del editor PDF o de las herramientas de video en GitHub Pages.

## Aplicaciones incluidas

- `dashboard/`: analítica geográfica sobre información sintética, conexión CSV / Google Sheets pública opcional.
- `validadores/`: interfaz demostrativa de potenciales soluciones.
- `software/pixelforge/`: compilación aportada por la autora, requiere HTTP/HTTPS.
- `software/pdf-ocr/` y `software/media/`: interfaces de presentación navegables; no ejecutan procesamiento de archivos.
- `descargas/`: código fuente Python depurado de archivos privados para instalación por separado.

Los datos de ejemplo son inventados. La geometría del contorno de Colombia proviene de Natural Earth (dominio público), simplificada. El dashboard utiliza un contorno local de Colombia para evitar bloqueos de teselas; los visores externos pueden utilizar servicios cartográficos sujetos a sus propios términos.

## Idiomas y movimiento

La página principal y las fichas de los diez proyectos tienen traducción ES/EN en `main-i18n.js`. El idioma se recuerda en este navegador. Las subaplicaciones (DataFlow Geo, GeoData/Lab, PixelForge y presentaciones de software) se mantienen en español en esta edición; requieren una traducción independiente.

Las animaciones están implementadas en CSS y JavaScript, sin copiar recursos de otros portafolios. Se desactivan automáticamente en sistemas que solicitan reducción de movimiento.
