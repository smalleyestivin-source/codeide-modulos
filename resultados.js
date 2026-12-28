/* Resultados de búsqueda — diseño A (lista limpia). Módulo de codeide-modulos, se carga desde el repositorio.
   - Reestiliza los resultados web que ya pinta la app (no cambia de dónde salen ni cómo se abren).
   - Pone el sitio oficial primero (consulta el servidor propio), una fila de imágenes tras el 2.º resultado
     y "Búsquedas relacionadas" al final.
   - Apagar: localStorage.cide_res_off = '1'. Seguro: todo el texto entra con textContent; sitios para adultos se omiten. */
(function () {
    'use strict';
    if (window.CideResultados) return;
    try { if (localStorage.getItem('cide_res_off') === '1') return; } catch (e) { /* nada */ }

    var IDS = ['dr2-web', 'dr-web'];
    var BASE = function () { return String(window.MI_SERVIDOR_BASE || 'https://mi-servidor-v2.onrender.com').replace(/\/$/, ''); };

    // ── Estilos ──
    var css = '' +
        '.rv-lista .ds-res-item.rv{display:block;padding:14px 2px 15px;margin:0;background:none;border:0;border-bottom:1px solid rgba(255,255,255,.07);border-radius:0;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
        '.rv-lista .ds-res-item.rv:active{background:rgba(255,255,255,.04)}' +
        '.rv-top{display:flex;align-items:center;gap:8px;min-width:0;margin-bottom:5px}' +
        '.rv-fav{width:18px;height:18px;border-radius:5px;flex:none;background:rgba(255,255,255,.08)}' +
        '.rv-host{font:600 12.5px/1.2 system-ui,sans-serif;color:#aeb8dc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}' +
        '.rv-path{font:12px/1.2 system-ui,sans-serif;color:#6f7aa3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}' +
        '.rv-title{font:600 17px/1.3 system-ui,sans-serif;color:#8ab4ff;margin:0 0 4px;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
        '.rv-desc{font:13.5px/1.45 system-ui,sans-serif;color:#b9c1e0;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
        '.rv-imgs{padding:14px 0 12px;border-bottom:1px solid rgba(255,255,255,.07)}' +
        '.rv-h{font:700 13px/1 system-ui,sans-serif;color:#e8ecff;margin:0 0 10px;letter-spacing:.2px}' +
        '.rv-fila{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;scrollbar-width:none;-webkit-overflow-scrolling:touch}' +
        '.rv-fila::-webkit-scrollbar{display:none}' +
        '.rv-img{flex:none;width:112px;height:112px;border-radius:12px;object-fit:cover;background:#1b2036;cursor:pointer}' +
        '.rv-rel{padding:16px 0 28px}' +
        '.rv-chips{display:flex;flex-wrap:wrap;gap:8px}' +
        '.rv-chip{border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#d7def7;border-radius:999px;padding:8px 14px;font:13px/1 system-ui,sans-serif;cursor:pointer}' +
        '.rv-chip:active{background:rgba(255,255,255,.12)}' +
        '@media (prefers-reduced-motion:no-preference){.rv-lista .ds-res-item.rv{animation:rvIn .25s ease both}@keyframes rvIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}}';
    var st = document.createElement('style'); st.id = 'cide-resultados-css'; st.textContent = css;
    (document.head || document.documentElement).appendChild(st);

    // ── Utilidades ──
    function adulto(u) { try { return typeof window.dsEsAdulto === 'function' && !!window.dsEsAdulto(u); } catch (e) { return true; } }
    function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
    function partes(u) {
        try { var x = new URL(u); return { host: x.hostname.replace(/^www\./, ''), ruta: (x.pathname + x.search).replace(/\/$/, '') }; }
        catch (e) { return { host: '', ruta: '' }; }
    }
    function clave(u) { var p = partes(u); return p.host + p.ruta; }
    function consulta(id) {
        var v = '';
        try { if (id === 'dr2-web') v = window.dsQueryActual2 || (document.getElementById('devsearch-input2') || {}).value; } catch (e) { /* nada */ }
        if (!v) { var i = document.getElementById('devsearch-input2') || document.getElementById('dsh-search-input'); v = i ? i.value : ''; }
        return String(v || '').trim();
    }

    // ── Reconstruye un resultado con la estructura del diseño (mismo elemento: los clics de la app siguen valiendo) ──
    function pintar(item) {
        if (item.__rv) return;
        var url = item.getAttribute('data-url') || '';
        var t = item.querySelector('.ds-res-title'), d = item.querySelector('.ds-res-desc');
        var titulo = (t ? t.textContent : item.getAttribute('data-titulo')) || url;
        var desc = d ? d.textContent : '';
        var p = partes(url);
        item.textContent = '';
        item.classList.add('rv');
        var top = el('div', 'rv-top');
        var fav = el('img', 'rv-fav'); fav.alt = ''; fav.loading = 'lazy'; fav.referrerPolicy = 'no-referrer';
        fav.src = 'https://www.google.com/s2/favicons?sz=64&domain=' + encodeURIComponent(p.host);
        fav.onerror = function () { fav.style.visibility = 'hidden'; };
        top.appendChild(fav); top.appendChild(el('span', 'rv-host', p.host));
        if (p.ruta && p.ruta !== '/') top.appendChild(el('span', 'rv-path', '› ' + decodeURIComponent(p.ruta.slice(0, 60)).replace(/\//g, ' › ').replace(/^ › /, '')));
        item.appendChild(top);
        item.appendChild(el('div', 'rv-title', titulo));
        if (desc) item.appendChild(el('div', 'rv-desc', desc));
        item.__rv = true;
    }
    function nuevoItem(url, titulo, desc) {
        var it = el('div', 'ds-res-item');
        it.setAttribute('data-url', url); it.setAttribute('data-titulo', titulo); it.setAttribute('data-rv-ins', '1');
        it.appendChild(el('div', 'ds-res-title', titulo));
        if (desc) it.appendChild(el('div', 'ds-res-desc', desc));
        pintar(it);
        return it;
    }

    // ── Extras ──
    function filaImagenes(q, ancla) {
        if (typeof window.dsImagenesSinServidor !== 'function') return;
        Promise.resolve(window.dsImagenesSinServidor(q)).then(function (lista) {
            lista = (lista || []).filter(function (x) { return x && x.thumb && !adulto(x.full || x.thumb) && !adulto(x.page || ''); }).slice(0, 10);
            if (lista.length < 3 || !ancla.isConnected) return;
            var box = el('div', 'rv-imgs'); box.setAttribute('data-rv-ins', '1');
            box.appendChild(el('div', 'rv-h', 'Imágenes'));
            var fila = el('div', 'rv-fila');
            lista.forEach(function (x) {
                var im = el('img', 'rv-img'); im.alt = x.title || ''; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; im.src = x.thumb;
                im.onerror = function () { im.remove(); };
                im.onclick = function () {
                    var u = x.full || x.thumb;
                    if (window.MiFlotante && window.MiFlotante.abrir({ tipo: 'img', url: u, titulo: x.title || q })) return;
                    if (typeof window.dsAbrirVisor === 'function') { try { window.dsAbrirVisor(lista, lista.indexOf(x)); } catch (e) { /* nada */ } }
                };
                fila.appendChild(im);
            });
            box.appendChild(fila);
            ancla.parentNode.insertBefore(box, ancla.nextSibling);
        }).catch(function () { /* sin imágenes: no pasa nada */ });
    }
    function relacionadas(q, caja) {
        var base = q.replace(/\s+/g, ' ').slice(0, 60), extra = ['oficial', 'qué es', 'tutorial', 'noticias'];
        var box = el('div', 'rv-rel'); box.setAttribute('data-rv-ins', '1');
        box.appendChild(el('div', 'rv-h', 'Búsquedas relacionadas'));
        var chips = el('div', 'rv-chips');
        extra.forEach(function (e) {
            var s = e === 'qué es' ? e + ' ' + base : base + ' ' + e;
            var b = el('button', 'rv-chip', s); b.type = 'button';
            b.onclick = function () {
                var i = document.getElementById('devsearch-input2'); if (i) i.value = s;
                if (typeof window.dsSearch === 'function') window.dsSearch(s, 2);
            };
            chips.appendChild(b);
        });
        box.appendChild(chips); caja.appendChild(box);
    }
    function oficialPrimero(q, caja) {
        var ctl = typeof AbortController === 'function' ? new AbortController() : null;
        var tm = setTimeout(function () { if (ctl) ctl.abort(); }, 6000);
        fetch(BASE() + '/api/buscar-web?q=' + encodeURIComponent(q), ctl ? { signal: ctl.signal } : {}).then(function (r) { return r.json(); }).then(function (j) {
            clearTimeout(tm);
            var o = ((j && j.resultados) || []).filter(function (x) { return x && x.oficial && /^https?:\/\//i.test(x.url) && !adulto(x.url); })[0];
            if (!o || !caja.isConnected || consulta(caja.id) !== q) return;
            var k = clave(o.url), ya = Array.prototype.some.call(caja.querySelectorAll('.ds-res-item'), function (n) { return clave(n.getAttribute('data-url') || '') === k; });
            if (ya) return;
            var primero = caja.querySelector('.ds-res-item');
            var it = nuevoItem(o.url, o.titulo || partes(o.url).host, o.resumen || '');
            if (primero) primero.parentNode.insertBefore(it, primero); else caja.appendChild(it);
        }).catch(function () { clearTimeout(tm); });
    }

    // ── Procesa un contenedor cuando la app termina de pintar ──
    function procesar(caja) {
        if (caja.querySelector('.ds-loading')) return;
        var items = caja.querySelectorAll('.ds-res-item:not([data-rv-ins])');
        if (!items.length) return;
        var q = consulta(caja.id), sig = q + '|' + items.length + '|' + (items[0].getAttribute('data-url') || '');
        if (caja.__rvSig === sig) { Array.prototype.forEach.call(caja.querySelectorAll('.ds-res-item'), pintar); return; }
        caja.__rvSig = sig;
        caja.classList.add('rv-lista');
        Array.prototype.forEach.call(caja.querySelectorAll('.rv-imgs,.rv-rel,[data-rv-ins]'), function (n) { n.remove(); });
        Array.prototype.forEach.call(caja.querySelectorAll('.ds-res-item'), pintar);
        var lista = caja.querySelectorAll('.ds-res-item');
        if (q) {
            if (lista[1]) filaImagenes(q, lista[1]); else if (lista[0]) filaImagenes(q, lista[0]);
            oficialPrimero(q, caja);
            relacionadas(q, caja);
        }
    }
    function vigilar(id) {
        var caja = document.getElementById(id);
        if (!caja || caja.__rvObs) return !!caja;
        var t = 0;
        caja.__rvObs = new MutationObserver(function () { clearTimeout(t); t = setTimeout(function () { procesar(caja); }, 250); });
        caja.__rvObs.observe(caja, { childList: true });
        procesar(caja);
        return true;
    }
    var n = 0, w = setInterval(function () {
        var todos = IDS.map(vigilar).filter(Boolean).length;
        if (todos === IDS.length || ++n > 240) clearInterval(w);
    }, 500);

    window.CideResultados = { procesar: procesar };
})();
