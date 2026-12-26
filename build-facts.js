#!/usr/bin/env node
'use strict';
// Genera codeide-engine-facts.js: qué módulos de Node y qué API de VS Code ofrece el motor REAL (se sondea, no se escribe a mano).
const fs = require('fs'); const S = require('./codeide-compat-scan.js'); const SH = require('./codeide-node-shims.js'); const A = require('./codeide-mobile-api.js');
(async () => {
  const modules = await S.probeNodeModules(); const f = S.apiFacts();
  const facts = { engine: '0.4.4-dev', generado: new Date().toISOString().slice(0, 10), modules, ns: f.ns, top: [...f.top].sort() };
  const body = '/* Generado por build-facts.js desde el motor real. No editar a mano. */\n(function (root) {\n  var facts = ' + JSON.stringify(facts) + ';\n  if (typeof module === \'object\' && module.exports) module.exports = facts;\n  root.CodeIDEEngineFacts = facts;\n})(typeof globalThis !== \'undefined\' ? globalThis : typeof self !== \'undefined\' ? self : this);\n';
  fs.writeFileSync('codeide-engine-facts.js', body);
  const nOk = Object.values(modules).filter((v) => v === 'ok').length; console.log(`facts: ${nOk} módulos de Node disponibles, ${Object.values(f.ns).reduce((a, o) => a + Object.keys(o).length, 0)} miembros de API en ${Object.keys(f.ns).length} espacios, ${facts.top.length} nombres de nivel superior (${(body.length / 1024).toFixed(1)} KB)`);
})();
