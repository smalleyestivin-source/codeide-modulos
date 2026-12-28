# CodeIDE v0.4.4-dev — compatibilidad (cambios sobre v0.4.3-dev)

## Archivo nuevo: `codeide-node-shims.js`
Módulos de Node en JavaScript puro, sin red, disco ni procesos: `crypto` (md5, sha1, sha256, sha384, sha512, HMAC, aleatorios), `constants` (valores de Linux x64),
`stream` (+ `stream/promises`), `zlib` (asíncrono), `readline`, `querystring`, `string_decoder`, `timers` (+ `/promises`),
`util/types`, `perf_hooks`, `console`, `path/posix`, `assert/strict`, `sys`.

Cómo se conecta: `host.modules = CodeIDENodeShims.create()` (el runtime ya leía `host.modules`).
En el Worker: cargar en este orden `codeide-mobile-api.js` → `codeide-node-shims.js` → `codeide-web-worker.js`
(el pegamento del Worker ya lo pasa solo; `build-demo.js` ya concatena los dos primeros).

NO incluye (siguen bloqueados): child_process, net, http, https, worker_threads, vm, tls, async_hooks, zlib síncrono, brotli,
cifrado simétrico/asimétrico.

## Cambios en `codeide-mobile-api.js`
- Los módulos del anfitrión reciben `builtin(nombre)` para apoyarse en `events`, `buffer`, `util`, etc. del propio runtime.
- API nueva (medida con Python y Java): eventos `workspace.onWill{Create,Delete,Rename}Files`, `workspace.on*NotebookDocument`,
  `window.onDidChange{TextEditorOptions,TextEditorViewColumn,TerminalState,TerminalShellIntegration}`,
  `window.on{Start,End}TerminalShellExecution`, `debug.onDidReceiveDebugSessionCustomEvent`, `workspace.workspaceFile`,
  `workspace.openNotebookDocument` (vía anfitrión), `languages.register{InlineValues,LinkedEditingRange,DocumentPasteEdit}Provider`,
  clases `TabInput*`, `TestRunProfileKind`, `TestMessage`, `LanguageModelTextPart`, `LanguageModelToolResult`.

## Pruebas nuevas
`test-node-shims.js` (69, comparan con los módulos reales de Node), `test-api-gaps.js` (40), `test-hash-fallback.js`, `test-compat-scan.js`.

## Escáner: `node codeide-compat-scan.js paquete.vsix [--perfil=jaula|servidor|completo]`
Medición con extensiones reales (jaula): Python web 63→85, Prettier web 97, One Dark Pro 96, Python Node 0→20, Java 2→26.

## Host Linux (`codeide-linux-host.js`) — modo completo para extensiones de confianza
Ejecuta la extensión con Node REAL (require, child_process, fs, net…) en un proceso aparte. Habla el mismo protocolo que el Worker
(`call/res/hostcall/hostreply/log/ready`; métodos install, activate, deactivate, command, webviewEvent, fire, authChanged, list, ping, shutdown),
por IPC (fork) o por líneas JSON en stdin/stdout.

    const LH = require('./codeide-linux-host.js');
    const spec = LH.spawnSpec({ storage, extDir, roots: [carpetaDeProyectos], trust: ['ms-python.python=<sha256 del .vsix>'], memMB: 256 });
    const child = require('child_process').spawn(spec.command, spec.args, spec.options);   // un proceso por extensión

Seguridad: NO es una jaula. Rechaza instalar cualquier extensión que no esté en `--trust`; con `id=sha256` solo acepta ese .vsix exacto.
`workspace.fs` solo toca las carpetas permitidas (el `require('fs')` real de la extensión no está limitado: el aislamiento lo da quien lanza
el proceso, con entorno mínimo y límite de memoria). `permissions.request` se pregunta a la aplicación; sin respuesta se deniega.
Las extensiones ESM (Prettier) funcionan con Node 22.12 o superior; el host les deja un paquete `vscode` en su carpeta.

Corre `node test-linux-host.js` (32 pruebas; usa los .vsix de /mnt/user-data/uploads si existen).

## Más arreglos del runtime (descubiertos al ejecutar extensiones reales)
- La comprobación del archivo de entrada exigía la ruta exacta: fallaba con `main` sin `.js` (Python y muchas más). Corregido.
- `tests.createTestController` y `comments.createCommentController` devolvían una promesa; VS Code los define síncronos y las
  extensiones se caían al activar. Ahora hay TestController/TestItem/TestRun/perfiles y CommentController locales que avisan al anfitrión
  (`host.tests.event`, `host.comments.event`, o `rpc 'tests.event'`).
- `createOutputChannel(nombre, { log: true })` devuelve un canal con trace/debug/info/warn/error, logLevel y onDidChangeLogLevel.
- Módulo `constants` (Linux x64) y `global` propio y seguro para cada extensión en la jaula.

## Resultado de activar de verdad las extensiones reales en el host Linux (Node 22, mi entorno)
- One Dark Pro: activa (8 comandos).  Prettier: activa (1 comando; es ESM).  Python: activa (12 comandos).
- ACTIVAR no es lo mismo que FUNCIONAR: no se probó formatear con Prettier ni usar Python (intérprete, servidor de lenguaje, pruebas).
- Python registró "Invalid URI: default" al activar (pendiente de revisar).

## Hallazgos anteriores en la jaula (sin Node real)
- Prettier (main): el bundle es ESM y el cargador de la jaula solo entiende CommonJS → necesita el host Linux o soporte ESM en la jaula.
- Python (main): falta `fs.realpath(.native)` en la emulación de fs de la jaula y además pide child_process/net → host Linux.

## Instalador nuevo (`codeide-plugin-core.js`) y arreglos del motor — segunda tanda
Arregla lo que hacía el instalador viejo de CodeIDE.html (downloadVsixCode / installExternalExtension / cxAnalyze):
- Lee el `main` y el `browser` del package.json (el viejo probaba 4 rutas fijas o tomaba «el primer .js del ZIP», muchas veces un archivo equivocado).
- Guarda el paquete completo, y dice la verdad ANTES de instalar: `funciona` / `parcial` / `no`, con el motivo y dónde corre (dispositivo / servidor).
- Un tema nunca se aplica solo al instalar (`plan.aplicarTemaAlInstalar === false`), y `tameTheme(vars, {intensity})` suaviza las superficies grandes.
- `codeide-engine-facts.js` se genera con `node build-facts.js` desde el motor real (qué módulos de Node y qué API ofrece).

Cambios en `codeide-mobile-api.js` (descubiertos al ejecutar de verdad Prettier, One Dark Pro y Python):
- `installFromFiles(files, { entry: 'browser' | 'main' })` respeta la entrada que decide el instalador; una entrada `browser` con archivos en memoria se ejecuta en la jaula.
- `constructor` se puede asignar en una función (lo hacen librerías empaquetadas) sin dejar de bloquear la fabricación de código al leerlo.
- `globalThis`, `self` y `global` son el objeto propio y seguro de cada extensión; `importScripts` existe pero NO carga nada; así webpack calcula su publicPath.

Resultado de activar de verdad (jaula, con el instalador eligiendo la entrada): Prettier, One Dark Pro y Python ACTIVAN. Java: «no» en el dispositivo (necesita servidor).
Activar no es lo mismo que funcionar: falta conectar el motor con el editor (formatear, diagnósticos…).

## Tercera tanda — Prettier REAL formatea (`codeide-editor-model.js`)
- `codeide-editor-model.js`: construye un TextDocument completo (getText, positionAt, lineAt…) desde {uri, languageId, text}, busca los proveedores
  registrados que encajan (selectores con idioma, scheme y glob), los llama y devuelve JSON simple. Tipos: formatDocument, formatRange, hover,
  completion, definition, documentSymbols. `applyEdits(texto, ediciones)` aplica el resultado. El Worker y el host Linux tienen el método `provide`.
- Cargar en la jaula en este orden: codeide-mobile-api.js → codeide-node-shims.js → codeide-editor-model.js → codeide-web-worker.js
  (`build-demo.js` ya lo hace). Desde la página: `host.call('provide', { type:'formatDocument', uri, languageId, text, options })`.
- Probado con Prettier 12.4.0 real (entrada web): formatea JavaScript, TypeScript, JSON, CSS y HTML.

Arreglos del motor descubiertos en el camino (todos con prueba):
- `workspace.getConfiguration`: ahora usa los valores por defecto de `contributes.configuration` (y de tipo si no hay `default`), los ajustes base de VS Code
  y `configurationDefaults`; los ajustes también son PROPIEDADES del objeto (`const { enable } = getConfiguration('prettier')`), con anidados, has/inspect/update.
  Antes Prettier se apagaba solo («Extension is disabled»).
- `workspace.createFileSystemWatcher` es SÍNCRONO (antes devolvía una promesa y la extensión se caía). El anfitrión avisa con `runtime.deliverFileEvent(kind, uri)`.
- Métodos que en VS Code son `void` (StatusBarItem.show/hide/dispose, QuickInput.show/hide, WebviewPanel.reveal/dispose) ya no devuelven promesas que, al rechazarse,
  tumbaban el proceso; `setStatusBarMessage` devuelve un Disposable.

Pendiente: conectar `provide` con el editor real (textarea) y los botones del IDE; no se probó en tablet ni en Alpine/PRoot.
