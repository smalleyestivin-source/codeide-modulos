/*
 * CodeIDE Plugin Core v0.1.0 — el cerebro del instalador nuevo (sin interfaz, sin red: funciona igual en la página y en Node)
 * ---------------------------------------------------------------------------
 * Arregla lo que hacía el instalador viejo (CodeIDE.html: downloadVsixCode / installExternalExtension / cxAnalyze):
 *   1. Lee el package.json y usa el `main` / `browser` de verdad (antes: 4 rutas fijas o «el primer .js del ZIP»).
 *   2. Guarda TODO el paquete, no un solo archivo.
 *   3. Dice la verdad sobre la compatibilidad ANTES de instalar: funciona / parcial / no, con el motivo (antes: «✅ puede correr»).
 *   4. Un tema NUNCA se aplica solo al instalar: devuelve el plan «guardar, no aplicar».
 *   5. Suaviza las superficies grandes de un tema (barras, paneles) con un control de intensidad; el acento queda vivo.
 *
 * Entrada: `files` = { 'ruta/dentro/del/paquete': Uint8Array } con la raíz ya quitada (lo que devuelve CodeIDEWebHost.readPackage).
 * Datos de compatibilidad: `facts` (CodeIDEEngineFacts, generado por build-facts.js desde el motor real).
 */
(function (root) {
  'use strict';
  const VERSION = '0.1.0';
  const dec = (b) => new TextDecoder().decode(b);
  const posix = {
    dirname: (p) => { const i = p.lastIndexOf('/'); return i < 0 ? '' : p.slice(0, i); },
    join: (...a) => { const out = []; for (const part of a.join('/').split('/')) { if (!part || part === '.') continue; if (part === '..') { out.pop(); continue; } out.push(part); } return out.join('/'); },
  };
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  // ── lectura tolerante de JSON (los temas y snippets de VS Code traen comentarios y comas finales) ──
  function parseLoose(text) {
    text = String(text).replace(/^\uFEFF/, '');
    try { return JSON.parse(text); } catch (_) {}
    let out = '', i = 0, str = false;
    while (i < text.length) { // quita comentarios sin tocar el texto dentro de comillas
      const c = text[i], n = text[i + 1];
      if (str) { out += c; if (c === '\\') { out += n || ''; i += 2; continue; } if (c === '"') str = false; i++; continue; }
      if (c === '"') { str = true; out += c; i++; continue; }
      if (c === '/' && n === '/') { while (i < text.length && text[i] !== '\n') i++; continue; }
      if (c === '/' && n === '*') { i += 2; while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) i++; i += 2; continue; }
      out += c; i++;
    }
    try { return JSON.parse(out.replace(/,(\s*[}\]])/g, '$1')); } catch (_) { return null; }
  }
  const readJson = (files, p) => { const f = files[p]; return f ? parseLoose(dec(f)) : null; };

  // ── 1. entradas: usa el package.json, no adivines ──
  function resolveFile(files, p) {
    if (typeof p !== 'string' || !p) return null; const b = posix.join(p);
    for (const c of [b, b + '.js', b + '.cjs', b + '.mjs', b + '/index.js', b + '/index.cjs']) if (has(files, c)) return c;
    return null;
  }
  function pickEntries(manifest, files) {
    const e = { main: { declared: manifest.main || null, path: null }, browser: { declared: typeof manifest.browser === 'string' ? manifest.browser : null, path: null } };
    if (e.main.declared) e.main.path = resolveFile(files, e.main.declared);
    if (e.browser.declared) e.browser.path = resolveFile(files, e.browser.declared);
    return e;
  }

  // ── 2. datos: temas y snippets se TRADUCEN (no ejecutan código) ──
  function makeT(files, manifest) {
    const nls = readJson(files, 'package.nls.json') || {};
    return (s) => { s = String(s == null ? '' : s); const m = /^%(.+)%$/.exec(s); if (!m) return s; const v = nls[m[1]]; return v && typeof v === 'object' ? String(v.message || m[1]) : String(v || m[1]); };
  }
  function readData(files, manifest) {
    const c = manifest.contributes || {}, T = makeT(files, manifest), out = { themes: [], snippets: [], languages: [], commands: [], keybindings: [] };
    for (const a of (c.themes || []).slice(0, 12)) { const d = a && a.path && readJson(files, posix.join(a.path)); if (d) out.themes.push({ label: T(a.label || a.id || 'Tema'), uiTheme: a.uiTheme || (d.type === 'light' ? 'vs' : 'vs-dark'), colors: d.colors || {}, tokens: d.tokenColors || [] }); }
    for (const s of (c.snippets || []).slice(0, 20)) {
      const d = s && s.path && readJson(files, posix.join(s.path)); if (!d) continue;
      for (const k of Object.keys(d).slice(0, 200)) { const v = d[k] || {}, p = Array.isArray(v.prefix) ? v.prefix[0] : v.prefix; if (p) out.snippets.push({ lang: s.language, name: k, trigger: p, body: Array.isArray(v.body) ? v.body.join('\n') : String(v.body || '') }); }
    }
    out.languages = (c.languages || []).map((l) => ({ id: l.id, extensions: l.extensions || [] }));
    out.commands = (c.commands || []).slice(0, 100).map((x) => ({ id: x.command, title: (x.category ? T(x.category) + ': ' : '') + T(x.title) }));
    out.keybindings = (c.keybindings || []).slice(0, 100).map((x) => ({ id: x.command, key: x.key || '', when: x.when || '' }));
    return out;
  }

  // ── 3. compatibilidad: qué usa el código y qué ofrece el motor ──
  const NAMESPACES = ['window', 'workspace', 'languages', 'commands', 'env', 'extensions', 'tasks', 'debug', 'scm', 'authentication', 'notebooks', 'chat', 'lm', 'comments', 'tests', 'ports', 'l10n'];
  const KNOWN_CLASSES = ['CodeLens', 'CodeAction', 'CodeActionKind', 'DocumentLink', 'Hover', 'SignatureHelp', 'TreeItem', 'RelativePattern', 'ShellExecution', 'ProcessExecution', 'Task', 'DebugAdapterExecutable', 'DebugAdapterServer', 'NotebookCellData', 'NotebookData', 'SemanticTokensBuilder', 'SemanticTokensLegend', 'CallHierarchyItem', 'TypeHierarchyItem', 'InlayHint', 'InlineCompletionItem', 'ColorInformation', 'ColorPresentation', 'FoldingRange', 'SelectionRange', 'DocumentSymbol', 'SymbolInformation', 'FileSystemError', 'TabInputText', 'EvaluatableExpression', 'InlineValueText', 'LinkedEditingRanges', 'DataTransferItem', 'DataTransfer', 'TestMessage', 'TestTag', 'TestRunRequest', 'DocumentHighlight', 'SourceBreakpoint', 'FunctionBreakpoint', 'TerminalProfile', 'LanguageModelTextPart', 'LanguageModelToolResult'];
  const HARD = ['child_process', 'net', 'worker_threads', 'vm', 'tls', 'dgram'];
  const OPTIONAL_NATIVE = ['fsevents', 'bufferutil', 'utf-8-validate', 'cpu-features', 'canvas'];
  const VALID_PKG = /^(@[a-z0-9~][\w.~-]*\/)?[a-z0-9~][\w.~-]*(\/[\w.@~/-]*)?$/i;
  const SPEC_RE = /\brequire\(\s*["'`]([^"'`\n]{1,120})["'`]\s*\)|(?:^|[;}\n])\s*import\s+(?:[\w$*{}\s,]+?\s+from\s*)?["']([^"'\n]{1,120})["']|\bimport\(\s*["']([^"'\n]{1,120})["']\s*\)/gm;
  const pkgBase = (s) => (s.startsWith('@') ? s.split('/').slice(0, 2).join('/') : s.split('/')[0]);
  const JS_NOISE = new Set(['length', 'push', 'pop', 'shift', 'unshift', 'sort', 'some', 'every', 'filter', 'map', 'forEach', 'reduce', 'find', 'findIndex', 'indexOf', 'includes', 'join', 'slice', 'splice', 'concat', 'keys', 'values', 'entries', 'call', 'apply', 'bind', 'toString', 'hasOwnProperty', 'then', 'catch', 'ts', 'js', 'json', 'tsx', 'jsx', 'mjs', 'cjs', 'md', 'css', 'html', 'compile', 'path', 'name']);
  const looksEnv = (m) => /^[A-Z0-9_]+$/.test(m) || /^(windir|ProgramFiles|APPDATA|LOCALAPPDATA|USERPROFILE|HOME|PATH|TMPDIR)/i.test(m);

  function closure(files, start) {
    const seen = new Set(), q = [start];
    while (q.length) {
      const f = q.pop(); if (!f || seen.has(f) || !/\.(c|m)?js$/i.test(f) || !files[f] || files[f].length > 12 * 1024 * 1024) continue; seen.add(f);
      const dir = posix.dirname(f); const text = dec(files[f]);
      for (const r of text.matchAll(SPEC_RE)) {
        const spec = (r[1] || r[2] || r[3]).replace(/^node:/, '');
        if (spec[0] === '.') q.push(resolveFile(files, posix.join(dir, spec)));
        else if (VALID_PKG.test(spec)) { const b = pkgBase(spec); let d = dir; for (;;) { const pj = posix.join(d, 'node_modules', b, 'package.json'); if (files[pj]) { const m = parseLoose(dec(files[pj])) || {}; q.push(resolveFile(files, posix.join(posix.dirname(pj), m.main || 'index.js'))); break; } if (!d) break; d = posix.dirname(d); } }
      }
    }
    return [...seen];
  }
  function scanCode(files, entryPath, facts) {
    const names = closure(files, entryPath), used = { mods: {}, api: {}, classes: new Set(), external: new Set() };
    const hasPkg = (n) => Object.keys(files).some((f) => f.includes('node_modules/' + n + '/'));
    for (const name of names) {
      const text = dec(files[name]);
      for (const r of text.matchAll(SPEC_RE)) {
        const spec = (r[1] || r[2] || r[3]).replace(/^node:/, ''); if (spec[0] === '.' || spec[0] === '/' || spec === 'vscode' || !VALID_PKG.test(spec)) continue;
        const b = pkgBase(spec), st = facts.modules[spec] || facts.modules[b];
        if (st) used.mods[spec] = st; else if (!hasPkg(b) && !OPTIONAL_NATIVE.includes(b)) used.external.add(b);
      }
      for (const r of text.matchAll(/\b([A-Za-z_$][\w$]*)\.(window|workspace|languages|commands|env|extensions|tasks|debug|scm|authentication|notebooks|chat|lm|comments|tests|ports|l10n)\.([A-Za-z_$][\w$]*)/g)) {
        if (r[1] === 'process' || r[1] === 'meta' || (r[2] === 'env' && looksEnv(r[3])) || JS_NOISE.has(r[3])) continue; used.api[r[2] + '.' + r[3]] = true;
      }
      const bound = new Set(); for (const r of text.matchAll(/(?:const|let|var)\s*\{([^}]*)\}\s*=\s*require\(\s*["']vscode["']\s*\)|import\s*\{([^}]*)\}\s*from\s*["']vscode["']/g)) for (const n of (r[1] || r[2]).split(',')) bound.add(n.split(':').pop().split(' as ').pop().trim());
      for (const ns of NAMESPACES) if (bound.has(ns)) for (const r of text.matchAll(new RegExp('(?<![\\w$.])' + ns + '\\.([A-Za-z_$][\\w$]*)', 'g'))) { if (!(ns === 'env' && looksEnv(r[1])) && !JS_NOISE.has(r[1])) used.api[ns + '.' + r[1]] = true; }
      for (const c of KNOWN_CLASSES) if (new RegExp('\\b(?:new\\s+)?[A-Za-z_$][\\w$]*\\.' + c + '\\b|[^\\w$.]new\\s+' + c + '\\b').test(text)) used.classes.add(c);
    }
    const realNs = new Set(Object.keys(used.api).filter((k) => { const [ns, m] = k.split('.'); return facts.ns[ns] && has(facts.ns[ns], m); }).map((k) => k.split('.')[0]));
    const missing = [], host = []; let own = 0;
    for (const k of Object.keys(used.api)) { const [ns, m] = k.split('.'), f = facts.ns[ns]; if (!f || !has(f, m)) { if (realNs.has(ns)) missing.push(k); } else if (f[m] === 'host') host.push(k); else own++; }
    const top = new Set(facts.top), missingClasses = [...used.classes].filter((c) => !top.has(c));
    const blocked = Object.entries(used.mods).filter(([, v]) => v !== 'ok').map(([k]) => k);
    return { files: names.length, missing, missingClasses, blocked, external: [...used.external], hostApi: host, ownApi: own, apiUsed: Object.keys(used.api).length };
  }
  function judge(scan) {
    const cap = (v, m) => Math.min(v, m), reasons = [];
    const hard = scan.blocked.filter((b) => HARD.includes(b));
    let score = 100 - cap(8 * scan.blocked.length, 50) - cap(10 * scan.external.length, 30) - cap(2 * scan.missing.length, 30) - cap(4 * scan.missingClasses.length, 20) - cap(scan.hostApi.length, 10);
    score = Math.max(0, Math.min(100, score));
    if (hard.length) reasons.push(`Necesita lanzar procesos o abrir conexiones (${hard.join(', ')}): solo corre en un servidor, no en este dispositivo.`);
    const soft = scan.blocked.filter((b) => !HARD.includes(b)); if (soft.length) reasons.push(`Usa módulos de Node que el motor no ofrece todavía: ${soft.join(', ')}.`);
    if (scan.external.length) reasons.push(`Le faltan dependencias dentro del paquete: ${scan.external.join(', ')}.`);
    if (scan.missing.length) reasons.push(`Usa ${scan.missing.length} funciones de VS Code que aún no están (probable): ${scan.missing.slice(0, 8).join(', ')}${scan.missing.length > 8 ? '…' : ''}.`);
    if (scan.missingClasses.length) reasons.push(`Usa clases de VS Code que aún no están: ${scan.missingClasses.join(', ')}.`);
    const verdict = hard.length ? 'no' : score >= 85 ? 'funciona' : score >= 55 ? 'parcial' : 'no';
    return { verdict, score, reasons };
  }

  // ── 4. el análisis completo y el plan de instalación ──
  function analyzePackage(files, facts) {
    const manifest = readJson(files, 'package.json'); if (!manifest) throw Object.assign(new Error('El paquete no trae un package.json válido'), { code: 'INVALID_MANIFEST' });
    const T = makeT(files, manifest), entries = pickEntries(manifest, files), data = readData(files, manifest);
    const hasCode = !!(entries.main.declared || entries.browser.declared), hasData = !!(data.themes.length || data.snippets.length);
    const kind = !hasCode ? 'datos' : hasData ? 'mixto' : entries.browser.declared ? 'web' : 'node';
    const out = { core: VERSION, id: `${manifest.publisher}.${manifest.name}`, name: T(manifest.displayName) || manifest.name, version: manifest.version, description: T(manifest.description), kind, entries, data, engines: manifest.engines || {}, files: Object.keys(files).length };
    out.data.summary = { themes: data.themes.length, snippets: data.snippets.length, languages: data.languages.length, commands: data.commands.length };
    if (!hasCode) {
      out.code = null; out.compat = data.themes.length || data.snippets.length ? { verdict: 'funciona', score: 100, reasons: [] } : { verdict: 'parcial', score: 60, reasons: ['Solo aporta lenguajes o iconos: el editor aún no los usa.'] };
    } else {
      const cands = [];
      for (const k of ['browser', 'main']) {
        const e = entries[k]; if (!e.declared) continue;
        if (!e.path) { cands.push({ kind: k, path: null, verdict: 'no', score: 0, reasons: [`El paquete declara «${e.declared}» pero ese archivo no está.`] }); continue; }
        cands.push({ kind: k, path: e.path, ...judge(scanCode(files, e.path, facts)) });
      }
      const rank = { funciona: 2, parcial: 1, no: 0 };
      cands.sort((a, b) => rank[b.verdict] - rank[a.verdict] || b.score - a.score || (a.kind === 'browser' ? -1 : 1));
      out.code = { chosen: cands[0], alternatives: cands.slice(1) };
      out.compat = { verdict: cands[0].verdict, score: cands[0].score, reasons: cands[0].reasons };
    }
    out.plan = installPlan(out);
    return out;
  }
  function installPlan(a) {
    const p = { guardarPaquete: a.kind !== 'datos', importarSnippets: a.data.snippets.length > 0, temas: a.data.themes.map((t) => t.label), aplicarTemaAlInstalar: false, activarAlInstalar: false, avisos: [] };
    if (a.data.themes.length) p.avisos.push(a.data.themes.length === 1 ? 'Tema guardado. Elige «Aplicar» cuando quieras; no se aplica solo.' : `${a.data.themes.length} temas guardados. Elige uno y pulsa «Aplicar».`);
    if (a.code) {
      const c = a.code.chosen;
      if (c.verdict === 'funciona') p.avisos.push(`El código funciona en este dispositivo (entrada ${c.kind}).`);
      else if (c.verdict === 'parcial') p.avisos.push('El código puede funcionar a medias. ' + c.reasons.join(' '));
      else p.avisos.push('El código no puede ejecutarse aquí. ' + c.reasons.join(' '));
      p.dondeCorre = c.verdict === 'no' ? (c.reasons.some((r) => /servidor/.test(r)) ? 'servidor' : 'ninguno') : 'dispositivo';
    } else p.dondeCorre = 'no-aplica';
    return p;
  }

  // ── 5. temas: suavizar superficies grandes ──
  const rgb = (h) => { const m = /^#?([0-9a-f]{6})/i.exec(h || ''); return m ? [0, 2, 4].map((i) => parseInt(m[1].substr(i, 2), 16)) : null; };
  const hex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const sat = (c) => { const mx = Math.max(...c) / 255, mn = Math.min(...c) / 255, l = (mx + mn) / 2, d = mx - mn; return d ? (l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn)) : 0; };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const SURFACES = ['--bg2', '--bg3', '--bg4'];
  /** intensity 0..1: 0 = interfaz base (--bg1), 1 = el tema ya suavizado. El acento (--acc) y los colores de código no se tocan. */
  function tameTheme(vars, opts) {
    const intensity = opts && typeof opts.intensity === 'number' ? Math.max(0, Math.min(1, opts.intensity)) : 0.7; const out = Object.assign({}, vars);
    const base = rgb(out['--bg1']) || rgb(out['--bg0']); if (!base) return out; const dark = lum(base) < 0.2;
    for (const k of SURFACES) {
      let c = rgb(out[k]); if (!c) continue;
      const g = (Math.max(...c) + Math.min(...c)) / 2; const kf = Math.min(1, 0.4 / Math.max(0.01, sat(c)));
      c = c.map((v) => g + (v - g) * kf);                                   // menos saturación
      if (dark) for (let i = 0; i < 30 && lum(c) > 0.1; i++) c = mix(c, [10, 12, 20], 0.12); // y en tema oscuro, nunca más claro que una superficie oscura
      out[k] = hex(mix(base, c, intensity));
    }
    return out;
  }
  const api = { VERSION, analyzePackage, installPlan, pickEntries, resolveFile, readData, scanCode, judge, tameTheme, parseLoose, _internals: { sat, lum, rgb, hex } };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CodeIDEPluginCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this);
