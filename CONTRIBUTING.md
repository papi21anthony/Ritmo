# Contribuir

1. Haz un fork y crea una rama (`git checkout -b mejora/lo-que-cambias`).
2. No hay dependencias: `npm start` levanta el servidor y `npm test` corre las pruebas.
3. Cualquier cambio en lógica (`js/utils.js`, `js/store.js`, `js/insights.js`) debe incluir pruebas en `test/`.
4. Antes de abrir el pull request ejecuta `npm run check && npm test`.
5. Todo texto que viene del usuario se escapa con `esc()`; no uses `innerHTML` con datos sin escapar.
6. Si cambias archivos que se cachean, sube la versión de `CACHE` en `sw.js`.
