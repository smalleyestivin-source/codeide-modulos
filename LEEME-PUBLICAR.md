# Cómo publicar el motor en GitHub Pages

1. Copia la carpeta `engine/` completa a la raíz del repositorio que sirve tu GitHub Pages (queda `engine/v0.4.4/...`).
2. Haz commit y push. Espera a que Pages termine de desplegar (suele tardar 1 a 2 minutos).
3. Comprueba abriendo en el navegador:  `https://TU-USUARIO.github.io/TU-REPO/engine/v0.4.4/manifest.json`
4. Pásame esa dirección base (hasta `engine/v0.4.4/`).

Notas
- La versión va en la carpeta (`v0.4.4`) a propósito: GitHub Pages guarda en caché unos minutos y así una versión nueva nunca se mezcla con la vieja.
- `manifest.json` trae el SHA-256 de cada archivo; el cargador de la app lo comprobará antes de ejecutar nada.
- Estos 4 archivos son solo los que necesita el navegador. El host Linux (`codeide-linux-host.js`) y las pruebas no van aquí.
