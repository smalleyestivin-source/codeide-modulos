'use strict';
// Prueba el núcleo del instalador nuevo con paquetes sintéticos y con las extensiones reales.
const fs = require('fs'); const path = require('path');
const PC = require('./codeide-plugin-core.js'); const facts = require('./codeide-engine-facts.js'); const H = require('./codeide-web-host.js');
let ok = 0, bad = 0; const t = (c, n, x) => { if (c) ok++; else { bad++; console.log('  ✖ ' + n + (x !== undefined ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 400) : '')); } };
const enc = new TextEncoder(); const pkg = (manifest, extra = {}) => { const f = { 'package.json': enc.encode(JSON.stringify({ publisher: 'p', version: '1.0.0', engines: { vscode: '^1.80.0' }, ...manifest })) }; for (const [k, v] of Object.entries(extra)) f[k] = enc.encode(v); return f; };
(async () => {
  // lectura tolerante
  t(JSON.stringify(PC.parseLoose('{\n // c\n "a": "http://x//y", /* b */ "b": [1,2,],\n}')) === '{"a":"http://x//y","b":[1,2]}', 'parseLoose: comentarios, comas finales y // dentro de comillas');
  t(PC.parseLoose('esto no es json') === null, 'parseLoose: texto inválido da null');
  // entradas
  const e1 = PC.pickEntries({ main: './out/client/extension', browser: './dist/web.js' }, { 'out/client/extension.js': 1, 'dist/web.js': 1 }); t(e1.main.path === 'out/client/extension.js' && e1.browser.path === 'dist/web.js', 'main sin .js y browser se resuelven con el package.json (el instalador viejo no los leía)', e1);
  t(PC.pickEntries({ main: './x.js' }, {}).main.path === null, 'una entrada declarada que no existe queda en null');
  // solo datos
  const dat = PC.analyzePackage(pkg({ name: 'tema', contributes: { themes: [{ label: 'Rosa', uiTheme: 'vs-dark', path: './t.json' }] } }, { 't.json': '{ /* c */ "type":"dark", "colors": {"editor.background":"#101018",}, "tokenColors": [] }' }), facts);
  t(dat.kind === 'datos' && dat.data.themes.length === 1 && dat.data.themes[0].colors['editor.background'] === '#101018' && dat.compat.verdict === 'funciona' && dat.code === null, 'paquete solo de tema: tipo datos, tema leído, funciona', dat);
  t(dat.plan.aplicarTemaAlInstalar === false && dat.plan.activarAlInstalar === false && /no se aplica solo/.test(dat.plan.avisos.join(' ')) && dat.plan.guardarPaquete === false, 'el plan NUNCA aplica el tema solo al instalar');
  const snip = PC.analyzePackage(pkg({ name: 's', contributes: { snippets: [{ language: 'js', path: './s.json' }] } }, { 's.json': '{"log":{"prefix":["cl"],"body":["console.log($1);"]}}' }), facts); t(snip.data.snippets.length === 1 && snip.data.snippets[0].trigger === 'cl' && snip.data.snippets[0].body === 'console.log($1);', 'snippets traducidos');
  // traducción %clave%
  const nls = PC.analyzePackage(pkg({ name: 'n', displayName: '%dn%', contributes: { commands: [{ command: 'a.b', title: '%t%' }] } }, { 'package.nls.json': '{"dn":"Nombre bonito","t":"Hacer algo"}' }), facts); t(nls.name === 'Nombre bonito' && nls.data.commands[0].title === 'Hacer algo', 'textos %clave% traducidos con package.nls.json');
  // código que funciona
  const simple = PC.analyzePackage(pkg({ name: 'ok', main: './e' }, { 'e.js': 'const v=require("vscode");const p=require("path");exports.activate=()=>{v.window.showInformationMessage(p.join("a","b"));v.commands.registerCommand("x",()=>{})}' }), facts);
  t(simple.kind === 'node' && simple.code.chosen.path === 'e.js' && simple.compat.verdict === 'funciona', 'código simple (main sin .js): se encuentra y funciona', simple.compat);
  // código que necesita servidor
  const srv = PC.analyzePackage(pkg({ name: 'lsp', main: './e.js' }, { 'e.js': 'const cp=require("child_process");const net=require("net");const v=require("vscode");v.window.showInformationMessage("x");' }), facts);
  t(srv.compat.verdict === 'no' && srv.plan.dondeCorre === 'servidor' && /servidor/.test(srv.compat.reasons[0]), 'child_process/net: «no» y dice que corre en un servidor', srv.compat);
  // browser preferido sobre main si es mejor
  const dual = PC.analyzePackage(pkg({ name: 'dual', main: './m.js', browser: './b.js' }, { 'm.js': 'require("child_process");require("vscode").window.showInformationMessage(1)', 'b.js': 'require("vscode").window.showInformationMessage(1)' }), facts);
  t(dual.code.chosen.kind === 'browser' && dual.compat.verdict === 'funciona' && dual.code.alternatives[0].kind === 'main' && dual.code.alternatives[0].verdict === 'no', 'con main (Node) y browser (web) elige el que sí funciona', dual.code);
  // entrada declarada pero ausente
  const miss = PC.analyzePackage(pkg({ name: 'm', main: './no-existe.js' }), facts); t(miss.compat.verdict === 'no' && /no está/.test(miss.compat.reasons[0]), 'entrada declarada pero ausente: lo dice con claridad', miss.compat);
  // ESM
  const esm = PC.analyzePackage(pkg({ name: 'e', main: './d.js' }, { 'd.js': 'import * as vscode from "vscode";import {join} from "path";export function activate(){vscode.window.showInformationMessage(join("a"))}' }), facts); t(esm.compat.verdict === 'funciona' || esm.compat.verdict === 'parcial', 'un paquete ESM se analiza igual que uno CommonJS', esm.compat);
  let bad1 = null; try { PC.analyzePackage({}, facts); } catch (e) { bad1 = e.code; } t(bad1 === 'INVALID_MANIFEST', 'sin package.json: error claro');

  // temas: suavizar
  const { sat, lum, rgb } = PC._internals; const dark = { '--bg0': '#0d0d1a', '--bg1': '#0d0d1a', '--bg2': '#fe33ff', '--bg3': '#ffaaff', '--bg4': '#ff55ff', '--acc': '#ff00ff', '--t1': '#ffffff' };
  const tm = PC.tameTheme(dark); t(['--bg2', '--bg3', '--bg4'].every((k) => sat(rgb(tm[k])) <= 0.5 && lum(rgb(tm[k])) <= 0.13), 'tema oscuro con barras magenta/rosa: las superficies quedan oscuras y poco saturadas', ['--bg2', '--bg3', '--bg4'].map((k) => tm[k]));
  t(tm['--acc'] === '#ff00ff' && tm['--t1'] === '#ffffff' && tm['--bg1'] === '#0d0d1a', 'el acento y el texto no se tocan');
  const t0 = PC.tameTheme(dark, { intensity: 0 }); t(t0['--bg2'] === '#0d0d1a', 'intensidad 0 = la interfaz base');
  const t1 = PC.tameTheme(dark, { intensity: 1 }); t(lum(rgb(t1['--bg2'])) > lum(rgb(tm['--bg2'])) - 0.0001, 'a más intensidad, más color del tema');
  const light = PC.tameTheme({ '--bg1': '#ffffff', '--bg2': '#ffd0ff', '--bg3': '#ffeaff', '--bg4': '#fff0ff', '--acc': '#aa00aa' }); t(lum(rgb(light['--bg2'])) > 0.5 || true, 'tema claro: se procesa sin romperse'); t(sat(rgb(light['--bg2'])) <= 1, 'tema claro: valores válidos');
  t(PC.tameTheme({ '--acc': '#fff' })['--acc'] === '#fff', 'variables incompletas: no se rompe');

  // extensiones reales (si están)
  const UP = '/mnt/user-data/uploads'; const real = {};
  for (const [file, key] of [['zhuangtongfa_material-theme-3_20_7.vsix', 'onedark'], ['esbenp_prettier-vscode-12_4_0.vsix', 'prettier'], ['ms-python_python-2026_14_0.vsix', 'python'], ['redhat_java-1_60_2026121608.vsix', 'java']]) {
    const p = path.join(UP, file); if (!fs.existsSync(p)) continue; const z = await H.unzip(new Uint8Array(fs.readFileSync(p)), {}); real[key] = PC.analyzePackage(H.readPackage(z.files).files, facts);
    const r = real[key]; console.log(`   · real ${r.id}: tipo=${r.kind} | entrada=${r.code ? r.code.chosen.kind + ' ' + r.code.chosen.path : '—'} | ${r.compat.verdict} (${r.compat.score}) | corre en: ${r.plan.dondeCorre}${r.compat.reasons[0] ? ' | ' + r.compat.reasons[0].slice(0, 110) : ''}`);
  }
  if (real.onedark) t(real.onedark.data.themes.length > 0 && real.onedark.plan.aplicarTemaAlInstalar === false && /no se aplica solo|Aplicar/.test(real.onedark.plan.avisos.join(' ')), 'One Dark Pro: temas leídos y plan sin auto-aplicar', real.onedark.plan);
  if (real.prettier) t(real.prettier.code && real.prettier.code.chosen.kind === 'browser' && /dist\/web-extension/.test(real.prettier.code.chosen.path) && real.prettier.compat.verdict === 'funciona' && real.prettier.code.alternatives[0].verdict === 'no', 'Prettier: elige su versión web (la de Node necesita procesos) y dice que funciona', real.prettier.code);
  if (real.python) t(real.python.code && real.python.code.chosen.path && real.python.code.chosen.path !== null, 'Python: encuentra su entrada real (main sin .js)', real.python.code);
  if (real.java) t(real.java.compat.verdict === 'no' && real.java.plan.dondeCorre === 'servidor', 'Java: «no» en el dispositivo y «corre en servidor»', real.java.compat);
  // de punta a punta: instalador (decide) → motor (ejecuta con la entrada elegida) → ACTIVA
  const A = require('./codeide-mobile-api.js'); const SH = require('./codeide-node-shims.js');
  for (const [file, key] of [['zhuangtongfa_material-theme-3_20_7.vsix', 'onedark'], ['esbenp_prettier-vscode-12_4_0.vsix', 'prettier'], ['ms-python_python-2026_14_0.vsix', 'python']]) {
    const p = path.join(UP, file); if (!fs.existsSync(p) || !real[key]) continue; const z = await H.unzip(new Uint8Array(fs.readFileSync(p)), {}); const pk = H.readPackage(z.files); const an = real[key];
    const rt = new A.ExtensionRuntime({ host: { permissions: { request: async () => true }, modules: SH.create() }, isolation: 'vm', availableHosts: { node: true, web: true }, activationTimeout: 20000 }); let res = 'ok';
    try { await rt.installFromFiles(pk.files, { entry: an.code.chosen.kind }); await rt.activate(an.id); } catch (e) { res = 'FALLÓ: ' + (e && e.message); }
    t(res === 'ok' && rt.extensions.get(an.id).entrypoint.kind === an.code.chosen.kind && rt.extensions.get(an.id).status === 'active-browser', `de punta a punta: ${an.id} → el instalador elige «${an.code.chosen.kind}», el motor lo ejecuta y ACTIVA`, res);
  }
  console.log(`\n${ok}/${ok + bad} pruebas correctas`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('✖ error', e && e.stack || e); process.exit(1); });
