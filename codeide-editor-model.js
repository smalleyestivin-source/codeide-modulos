/*
 * CodeIDE Editor Model v0.1.0 — el puente entre un editor de texto simple (un <textarea>) y las extensiones de VS Code
 * ---------------------------------------------------------------------------
 * Las extensiones de lenguaje esperan un `TextDocument` completo (getText, positionAt, lineAt…) y devuelven resultados con
 * Position / Range / TextEdit. Este archivo hace dos cosas, sin tocar red ni disco:
 *   1. TextDocumentModel: construye un TextDocument a partir de {uri, languageId, text}.
 *   2. provide(runtime, petición): busca los proveedores registrados que encajan con el documento, los llama y devuelve el
 *      resultado como JSON simple (listo para enviar al editor). Incluye applyEdits(texto, ediciones) para aplicarlas.
 *
 * Tipos que entiende hoy: formatDocument, formatRange, hover, completion, definition, documentSymbols.
 * Orden de carga en la jaula:  codeide-mobile-api.js → codeide-node-shims.js → codeide-editor-model.js → codeide-web-worker.js
 */
(function (root) {
  'use strict';
  const VERSION = '0.1.0';
  const clip = (s, n) => String(s == null ? '' : s).slice(0, n);
  const err = (message, code) => Object.assign(new Error(message), { code });

  // ── líneas y posiciones ──
  function lineStarts(text) { const starts = [0]; const re = /\r\n|\r|\n/g; let m; while ((m = re.exec(text))) starts.push(m.index + m[0].length); return starts; }
  function lineLen(text, starts, line) { const start = starts[line]; let end = line + 1 < starts.length ? starts[line + 1] : text.length; if (line + 1 < starts.length) { if (text[end - 1] === '\n') { end--; if (text[end - 1] === '\r') end--; } else if (text[end - 1] === '\r') end--; } return end - start; }
  function posToOffset(text, starts, line, character) { if (line < 0) return 0; if (line >= starts.length) return text.length; return starts[line] + Math.max(0, Math.min(character, lineLen(text, starts, line))); }
  function offsetToPos(text, starts, offset) { offset = Math.max(0, Math.min(offset, text.length)); let lo = 0, hi = starts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= offset) lo = mid; else hi = mid - 1; } return { line: lo, character: offset - starts[lo] }; }

  class TextDocumentModel {
    constructor(api, { uri, languageId, text, version, eol }) {
      this._api = api; this._text = String(text == null ? '' : text); this._starts = lineStarts(this._text);
      this.uri = typeof uri === 'string' ? api.Uri.parse(uri) : uri; this.fileName = this.uri.fsPath || this.uri.path || ''; this.languageId = languageId || 'plaintext';
      this.version = version || 1; this.isDirty = false; this.isClosed = false; this.isUntitled = this.uri.scheme === 'untitled';
      this.eol = eol === 2 || /\r\n/.test(this._text) ? api.EndOfLine.CRLF : api.EndOfLine.LF; this.encoding = 'utf8'; this.notebook = undefined;
    }
    get lineCount() { return this._starts.length; }
    getText(range) { if (!range) return this._text; const a = this.offsetAt(range.start), b = this.offsetAt(range.end); return this._text.slice(Math.min(a, b), Math.max(a, b)); }
    offsetAt(position) { return posToOffset(this._text, this._starts, position.line, position.character); }
    positionAt(offset) { const p = offsetToPos(this._text, this._starts, offset); return new this._api.Position(p.line, p.character); }
    validatePosition(position) { const line = Math.max(0, Math.min(position.line, this.lineCount - 1)); const len = this.lineAt(line).text.length; return new this._api.Position(line, Math.max(0, Math.min(position.character, len))); }
    validateRange(range) { return new this._api.Range(this.validatePosition(range.start), this.validatePosition(range.end)); }
    lineAt(lineOrPosition) {
      const n = typeof lineOrPosition === 'number' ? lineOrPosition : lineOrPosition.line; if (n < 0 || n >= this.lineCount) throw err('Illegal value for `line`', 'RangeError');
      const start = this._starts[n], next = n + 1 < this._starts.length ? this._starts[n + 1] : this._text.length; const full = this._text.slice(start, next); const text = full.replace(/(\r\n|\r|\n)$/, '');
      const R = this._api.Range, P = this._api.Position; const first = text.search(/\S|$/);
      return { lineNumber: n, text, range: new R(new P(n, 0), new P(n, text.length)), rangeIncludingLineBreak: new R(new P(n, 0), n + 1 < this.lineCount ? new P(n + 1, 0) : new P(n, text.length)), firstNonWhitespaceCharacterIndex: first, isEmptyOrWhitespace: first === text.length };
    }
    getWordRangeAtPosition(position, regex) {
      const line = this.lineAt(position.line).text; const re = regex ? new RegExp(regex.source, regex.flags.includes('g') ? regex.flags : regex.flags + 'g') : /[A-Za-z_$][\w$]*|\d+(?:\.\d+)?/g; let m;
      while ((m = re.exec(line))) { if (m.index <= position.character && position.character <= m.index + m[0].length && m[0].length) return new this._api.Range(new this._api.Position(position.line, m.index), new this._api.Position(position.line, m.index + m[0].length)); if (m.index > position.character) break; if (m[0].length === 0) re.lastIndex++; }
      return undefined;
    }
    save() { return Promise.resolve(false); }
    toJSON() { return { uri: String(this.uri), languageId: this.languageId, version: this.version, lineCount: this.lineCount }; }
  }

  // ── selectores de documento ──
  function globToRegex(glob) {
    let re = ''; for (let i = 0; i < glob.length; i++) {
      const c = glob[i];
      if (c === '*') { if (glob[i + 1] === '*') { i++; if (glob[i + 1] === '/') { i++; re += '(?:.*/)?'; } else re += '.*'; } else re += '[^/]*'; }
      else if (c === '?') re += '[^/]'; else if (c === '{') { const j = glob.indexOf('}', i); if (j > i) { re += '(?:' + glob.slice(i + 1, j).split(',').map((x) => x.replace(/[.+^$()|[\]\\]/g, '\\$&')).join('|') + ')'; i = j; } else re += '\\{'; }
      else re += c.replace(/[.+^$()|[\]\\}]/g, '\\$&');
    }
    return new RegExp('^' + re + '$');
  }
  function score(selector, doc) {
    if (selector == null) return 0; if (Array.isArray(selector)) return selector.reduce((m, s) => Math.max(m, score(s, doc)), 0);
    if (typeof selector === 'string') return selector === '*' ? 5 : selector === doc.languageId ? 10 : 0;
    let s = 0, any = false;
    if (selector.language !== undefined) { any = true; if (selector.language === '*') s = Math.max(s, 5); else if (selector.language === doc.languageId) s = Math.max(s, 10); else return 0; }
    if (selector.scheme !== undefined) { any = true; if (selector.scheme === '*') s = Math.max(s, 5); else if (selector.scheme === doc.uri.scheme) s = Math.max(s, 10); else return 0; }
    if (selector.pattern !== undefined) { any = true; const g = typeof selector.pattern === 'string' ? selector.pattern : selector.pattern && (selector.pattern.pattern || selector.pattern.glob); if (!g) return 0; const path = (doc.fileName || '').replace(/\\/g, '/'); if (globToRegex(g).test(path) || globToRegex(g).test(path.replace(/^\//, '')) || globToRegex('**/' + g.replace(/^\*\*\//, '')).test(path)) s = Math.max(s, 10); else return 0; }
    return any ? Math.max(s, 1) : 0;
  }

  // ── resultados a JSON simple ──
  function plainify(api, v, depth = 0) {
    if (v == null || typeof v !== 'object') return typeof v === 'function' ? undefined : v; if (depth > 8) return undefined;
    if (v instanceof api.Position) return { line: v.line, character: v.character };
    if (v instanceof api.Range) return { start: { line: v.start.line, character: v.start.character }, end: { line: v.end.line, character: v.end.character } };
    if (api.Uri && v instanceof api.Uri) return v.toString();
    if (api.MarkdownString && v instanceof api.MarkdownString) return { kind: 'markdown', value: v.value };
    if (api.SnippetString && v instanceof api.SnippetString) return { snippet: v.value };
    if (Array.isArray(v)) return v.map((x) => plainify(api, x, depth + 1));
    const out = {}; for (const k of Object.keys(v)) { if (k[0] === '_') continue; const x = plainify(api, v[k], depth + 1); if (x !== undefined) out[k] = x; } return out;
  }

  // ── tipos de petición ──
  const TYPES = {
    formatDocument: { method: 'provideDocumentFormattingEdits', mode: 'first', args: (d, r, a, t) => [d, opts(r), t] },
    formatRange: { method: 'provideDocumentRangeFormattingEdits', mode: 'first', args: (d, r, a, t) => [d, new a.Range(pos(a, r.range.start), pos(a, r.range.end)), opts(r), t] },
    hover: { method: 'provideHover', mode: 'first', args: (d, r, a, t) => [d, pos(a, r.position), t] },
    completion: { method: 'provideCompletionItems', mode: 'merge', args: (d, r, a, t) => [d, pos(a, r.position), t, { triggerKind: r.triggerCharacter ? 2 : 1, triggerCharacter: r.triggerCharacter }] },
    definition: { method: 'provideDefinition', mode: 'first', args: (d, r, a, t) => [d, pos(a, r.position), t] },
    documentSymbols: { method: 'provideDocumentSymbols', mode: 'first', args: (d, r, a, t) => [d, t] },
  };
  const opts = (r) => Object.assign({ tabSize: 2, insertSpaces: true }, r.options || {});
  const pos = (api, p) => new api.Position(p.line | 0, p.character | 0);

  /** Llama a los proveedores del tipo pedido que encajan con el documento. Devuelve { providers, result, errors } en JSON simple. */
  async function provide(rt, req) {
    const api = rt.api, spec = TYPES[req && req.type]; if (!spec) throw err(`Tipo de petición desconocido: ${clip(req && req.type, 40)}`, 'UNKNOWN_PROVIDER_TYPE');
    const doc = new TextDocumentModel(api, { uri: req.uri || 'untitled:Sin-titulo', languageId: req.languageId, text: req.text, version: req.version, eol: req.eol });
    const matched = [...rt.providers.values()].filter((p) => p.type === req.type).map((p) => ({ p, s: score(p.metadata && p.metadata.selector, doc) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).map((x) => x.p);
    if (!matched.length) return { providers: 0, result: null, errors: [] };
    const token = new api.CancellationTokenSource().token; const args = spec.args(doc, req, api, token); const results = [], errors = [];
    for (const p of matched) {
      try { const r = await rt.invokeProvider(p.key, spec.method, args); if (r != null) { const out = plainify(api, r); if (spec.mode === 'first') return { providers: matched.length, owner: p.owner, result: out, errors }; results.push(out); } }
      catch (e) { errors.push({ owner: p.owner, code: clip(e && e.code, 60), message: clip(e && e.message, 300) }); }
    }
    return { providers: matched.length, result: spec.mode === 'merge' ? [].concat(...results.map((r) => (Array.isArray(r) ? r : r && r.items ? r.items : []))) : null, errors };
  }

  /** Aplica ediciones simples ({range:{start,end},newText}) a un texto y devuelve el texto nuevo. Rechaza ediciones que se solapan. */
  function applyEdits(text, edits) {
    const starts = lineStarts(text); const list = (edits || []).map((e) => ({ a: posToOffset(text, starts, e.range.start.line, e.range.start.character), b: posToOffset(text, starts, e.range.end.line, e.range.end.character), t: String(e.newText == null ? '' : e.newText) }));
    list.sort((x, y) => x.a - y.a || x.b - y.b); for (let i = 1; i < list.length; i++) if (list[i].a < list[i - 1].b) throw err('Las ediciones se solapan', 'OVERLAPPING_EDITS');
    let out = text; for (let i = list.length - 1; i >= 0; i--) out = out.slice(0, list[i].a) + list[i].t + out.slice(list[i].b); return out;
  }

  const api = { VERSION, TextDocumentModel, provide, applyEdits, score, plainify, TYPES: Object.keys(TYPES), _internals: { lineStarts, posToOffset, offsetToPos, globToRegex } };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CodeIDEEditorModel = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this);
