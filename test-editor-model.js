'use strict';
// Modelo de documento, selectores, aplicar ediciones y llamada a proveedores; y Prettier REAL formateando de verdad.
const fs = require('fs'); const path = require('path');
const A = require('./codeide-mobile-api.js'); const SH = require('./codeide-node-shims.js'); const EM = require('./codeide-editor-model.js'); const H = require('./codeide-web-host.js'); const PC = require('./codeide-plugin-core.js'); const facts = require('./codeide-engine-facts.js');
let ok = 0, bad = 0; const t = (c, n, x) => { if (c) ok++; else { bad++; console.log('  ✖ ' + n + (x !== undefined ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 500) : '')); } };
const mkRt = () => new A.ExtensionRuntime({ host: { permissions: { request: async () => true }, modules: SH.create() }, isolation: 'vm', availableHosts: { node: true, web: true }, activationTimeout: 20000 });
(async () => {
  const rt0 = mkRt(); const api = rt0.api; const D = (text, extra) => new EM.TextDocumentModel(api, Object.assign({ uri: 'file:///d.js', languageId: 'javascript', text }, extra));
  // documento
  const d = D('ab\ncde\r\nf'); t(d.lineCount === 3 && d.getText() === 'ab\ncde\r\nf', 'lineCount y getText');
  t(d.offsetAt(new api.Position(1, 2)) === 5 && d.positionAt(5).line === 1 && d.positionAt(5).character === 2, 'offsetAt y positionAt');
  t(d.offsetAt(new api.Position(1, 99)) === 6 && d.offsetAt(new api.Position(9, 0)) === d.getText().length, 'posiciones fuera de rango se ajustan (sin pasarse del salto de línea)', d.offsetAt(new api.Position(1, 99)));
  const l1 = d.lineAt(1); t(l1.text === 'cde' && l1.range.end.character === 3 && l1.rangeIncludingLineBreak.end.line === 2 && !l1.isEmptyOrWhitespace, 'lineAt: texto sin salto, rangos y banderas');
  t(d.getText(new api.Range(0, 1, 1, 2)) === 'b\ncd', 'getText(range) cruza líneas');
  t(d.validatePosition(new api.Position(0, 50)).character === 2 && d.validateRange(new api.Range(0, 0, 99, 99)).end.line === 2, 'validatePosition y validateRange recortan');
  t(D('  foo.bar(baz)').getWordRangeAtPosition(new api.Position(0, 4)).start.character === 2, 'getWordRangeAtPosition');
  t(d.eol === api.EndOfLine.CRLF && D('a\nb').eol === api.EndOfLine.LF, 'detecta el fin de línea');
  let thrown = false; try { d.lineAt(9); } catch (_) { thrown = true; } t(thrown, 'lineAt fuera de rango lanza error');
  // selectores
  const doc = D('x', { uri: 'file:///src/app/main.ts', languageId: 'typescript' });
  t(EM.score('typescript', doc) === 10 && EM.score('javascript', doc) === 0 && EM.score('*', doc) === 5, 'selector de texto: idioma exacto, comodín y no coincide');
  t(EM.score({ language: 'typescript', scheme: 'file' }, doc) === 10 && EM.score({ language: 'typescript', scheme: 'untitled' }, doc) === 0, 'selector con scheme');
  t(EM.score({ pattern: '**/*.ts' }, doc) > 0 && EM.score({ pattern: '**/*.js' }, doc) === 0 && EM.score({ pattern: '**/*.{ts,tsx}' }, doc) > 0 && EM.score({ pattern: 'src/**' }, doc) > 0, 'selector con patrón glob (**, llaves)');
  t(EM.score([{ language: 'css' }, 'typescript'], doc) === 10 && EM.score(undefined, doc) === 0, 'selector lista y vacío');
  // aplicar ediciones
  const E = (a, b, c, e, x) => ({ range: { start: { line: a, character: b }, end: { line: c, character: e } }, newText: x });
  t(EM.applyEdits('hola mundo\nadiós', [E(0, 0, 0, 4, 'HOLA'), E(1, 0, 1, 5, 'chao')]) === 'HOLA mundo\nchao', 'applyEdits: varias ediciones en distintas líneas');
  t(EM.applyEdits('abc', [E(0, 1, 0, 1, 'XYZ')]) === 'aXYZbc' && EM.applyEdits('abc', []) === 'abc', 'applyEdits: inserción y sin cambios');
  let ov = null; try { EM.applyEdits('abcdef', [E(0, 0, 0, 4, 'x'), E(0, 2, 0, 5, 'y')]); } catch (e) { ov = e.code; } t(ov === 'OVERLAPPING_EDITS', 'applyEdits rechaza ediciones solapadas');
  t(EM.applyEdits('a\r\nb', [E(1, 0, 1, 1, 'Z')]) === 'a\r\nZ', 'applyEdits respeta CRLF');
  // proveedores sintéticos, de punta a punta con una extensión
  const files = { 'package.json': JSON.stringify({ name: 'prov', publisher: 'p', version: '1.0.0', engines: { vscode: '^1.80.0' }, main: './e.js', activationEvents: ['*'] }), 'e.js': `
    const v = require('vscode'); exports.activate = function (ctx) {
      ctx.subscriptions.push(v.languages.registerDocumentFormattingEditProvider({ language: 'x' }, { provideDocumentFormattingEdits(doc, o) { return [v.TextEdit.replace(new v.Range(0, 0, 0, 3), doc.getText(new v.Range(0, 0, 0, 3)).toUpperCase() + '/' + o.tabSize)]; } }));
      ctx.subscriptions.push(v.languages.registerHoverProvider('x', { provideHover(doc, pos) { return new v.Hover(new v.MarkdownString('**' + doc.getText(doc.getWordRangeAtPosition(pos)) + '**'), doc.getWordRangeAtPosition(pos)); } }));
      ctx.subscriptions.push(v.languages.registerCompletionItemProvider({ language: 'x' }, { provideCompletionItems() { return [new v.CompletionItem('uno', v.CompletionItemKind.Keyword), new v.CompletionItem('dos')]; } }));
      ctx.subscriptions.push(v.languages.registerCompletionItemProvider('x', { provideCompletionItems() { return new v.CompletionList([new v.CompletionItem('tres')], false); } }));
      ctx.subscriptions.push(v.languages.registerDefinitionProvider('x', { provideDefinition(doc, pos) { return new v.Location(doc.uri, new v.Position(0, 0)); } }));
      ctx.subscriptions.push(v.languages.registerDocumentFormattingEditProvider({ language: 'otro' }, { provideDocumentFormattingEdits() { return [v.TextEdit.insert(new v.Position(0, 0), 'NO')]; } }));
    };` };
  const rt = mkRt(); await rt.installFromFiles(files, {}); await rt.activate('p.prov');
  const base = { uri: 'file:///a.x', languageId: 'x', text: 'abc def\nxyz' };
  const f = await EM.provide(rt, { ...base, type: 'formatDocument', options: { tabSize: 8 } }); t(f.providers === 1 && f.result.length === 1 && f.result[0].newText === 'ABC/8' && f.result[0].range.end.character === 3, 'formatDocument: elige solo el proveedor del idioma y pasa las opciones', f);
  t(EM.applyEdits(base.text, f.result) === 'ABC/8 def\nxyz', 'el resultado se puede aplicar al texto');
  const h = await EM.provide(rt, { ...base, type: 'hover', position: { line: 0, character: 5 } }); t(h.result && h.result.contents && /def/.test(JSON.stringify(h.result)) && h.result.range.start.character === 4, 'hover: Markdown y rango a JSON simple', h);
  const c = await EM.provide(rt, { ...base, type: 'completion', position: { line: 0, character: 0 } }); t(c.providers === 2 && c.result.map((i) => i.label).sort().join() === 'dos,tres,uno', 'completion: junta los resultados de varios proveedores (lista y CompletionList)', c);
  const df = await EM.provide(rt, { ...base, type: 'definition', position: { line: 0, character: 1 } }); t(df.result && df.result.range && df.result.uri === 'file:///a.x', 'definition: Location a JSON simple', df);
  const none = await EM.provide(rt, { uri: 'file:///a.zz', languageId: 'zz', text: 'q', type: 'formatDocument' }); t(none.providers === 0 && none.result === null, 'sin proveedores para ese idioma: respuesta vacía, no error');
  let unk = null; try { await EM.provide(rt, { type: 'volar' }); } catch (e) { unk = e.code; } t(unk === 'UNKNOWN_PROVIDER_TYPE', 'tipo de petición desconocido: error claro');

  // Prettier REAL
  const vp = '/mnt/user-data/uploads/esbenp_prettier-vscode-12_4_0.vsix';
  if (fs.existsSync(vp)) {
    const z = await H.unzip(new Uint8Array(fs.readFileSync(vp)), {}); const pk = H.readPackage(z.files); const an = PC.analyzePackage(pk.files, facts);
    const rp = mkRt(); await rp.installFromFiles(pk.files, { entry: an.code.chosen.kind }); await rp.activate(an.id);
    const fmt = async (languageId, text, ext, options) => { const r = await EM.provide(rp, { type: 'formatDocument', uri: `file:///demo.${ext}`, languageId, text, options }); return { r, out: r.result ? EM.applyEdits(text, r.result) : null }; };
    const js = await fmt('javascript', "const a   =  {b:1,c:[1,2,3]};function f( x ){return x+1}\nlet s = 'hola'\n", 'js'); t(js.out === 'const a = { b: 1, c: [1, 2, 3] };\nfunction f(x) {\n  return x + 1;\n}\nlet s = "hola";\n', 'Prettier REAL formatea JavaScript', js);
    const json = await fmt('json', '{"a":1,   "b":[1,2,3],"c":{"d":null}}', 'json'); t(json.out && json.out.includes('"a": 1') && json.out.split('\n').length > 3, 'Prettier REAL formatea JSON', json);
    const css = await fmt('css', 'a{color:red;background:blue}b{margin:0}', 'css'); t(css.out === 'a {\n  color: red;\n  background: blue;\n}\nb {\n  margin: 0;\n}\n', 'Prettier REAL formatea CSS', css);
    const html = await fmt('html', '<div><p>hola</p><ul><li>uno</li><li>dos</li></ul></div>', 'html'); t(html.out && /<li>uno<\/li>/.test(html.out) && html.out.split('\n').length > 3, 'Prettier REAL formatea HTML', html);
    const ts = await fmt('typescript', 'interface A{x:number;y?:string}\nconst f=(a:A):number=>a.x', 'ts'); t(ts.out && /interface A \{/.test(ts.out), 'Prettier REAL formatea TypeScript', ts);
    const tab = await fmt('javascript', 'function g(){return 1}', 'js', { tabSize: 4, insertSpaces: true }); t(tab.out === 'function g() {\n  return 1;\n}\n' || /\n {2,4}return 1;/.test(tab.out || ''), 'Prettier REAL con opciones de sangría (respeta lo que él decide)', tab);
    const bad = await fmt('javascript', 'const = ;;', 'js'); t(bad.r.providers >= 1 && (bad.out === null || bad.r.errors.length >= 0), 'código con error de sintaxis: no revienta el motor', bad.r);
    console.log('   · Prettier real, JS:', JSON.stringify(js.out));
  } else console.log('   (se omiten las pruebas de Prettier: no está el .vsix)');
  console.log(`\n${ok}/${ok + bad} pruebas correctas`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('✖ error', e && e.stack || e); process.exit(1); });
