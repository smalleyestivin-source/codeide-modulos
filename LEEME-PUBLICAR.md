# Publicar la versión v0.4.5 del motor (solo agrega una carpeta)

1. Copia la carpeta `engine/v0.4.5/` dentro de `engine/` de tu repositorio de Pages (la `v0.4.4` déjala como está; sirve de respaldo).
2. Commit y push. Espera 1 a 2 minutos.
3. Abre en el navegador `https://TU-USUARIO.github.io/TU-REPO/engine/v0.4.5/manifest.json` y comprueba que carga.
4. Pásame la dirección base (hasta `engine/v0.4.5/`).

Qué cambia respecto a v0.4.4: instalador nuevo (`codeide-plugin-core.js`), datos de compatibilidad (`codeide-engine-facts.js`) y arreglos del motor
(entrada web, `constructor`, `globalThis`). Los 4 archivos anteriores se actualizaron, por eso va en carpeta nueva (evita la caché de Pages).
