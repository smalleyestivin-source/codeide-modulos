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
        '.ds-res-item.rv{display:block;padding:14px 2px 15px;margin:0;background:none;border:0;border-bottom:1px solid rgba(255,255,255,.07);border-radius:0;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
        '.ds-res-item.rv:active{background:rgba(255,255,255,.04)}' +
        '.rv-top{display:flex;align-items:center;gap:8px;min-width:0;margin-bottom:5px}' +
        '.rv-fav{width:18px;height:18px;border-radius:5px;flex:none;background:rgba(255,255,255,.08)}' +
        '.rv-host{font:600 12.5px/1.2 system-ui,sans-serif;color:#aeb8dc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}' +
        '.rv-path{font:12px/1.2 system-ui,sans-serif;color:#6f7aa3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}' +
        '.rv-title{font:600 17px/1.3 system-ui,sans-serif;color:#8ab4ff;margin:0 0 4px;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
        '.rv-desc{font:13.5px/1.45 system-ui,sans-serif;color:#b9c1e0;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
        '.cide-sitio [data-drtab2="imagenes"],.cide-sitio [data-drtab2="videos"],.cide-sitio [data-drtab="imagenes"],.cide-sitio [data-drtab="videos"]{display:none!important}' +
        '.rv-volver{border:0;background:rgba(138,180,255,.14);color:#cfe0ff;border-radius:999px;padding:7px 13px;margin:0 8px 0 0;font:600 12.5px/1 system-ui,sans-serif;cursor:pointer;white-space:nowrap}' +
        '.dsh-shortcuts,.dsh-articles,.dsh-article{flex-shrink:0!important}' +
        '*:has(>.dsh-shortcuts){overflow-y:auto!important;-webkit-overflow-scrolling:touch}' +
        '.dsh-articles{padding-bottom:24px}' +
        '.rv-yt{display:flex;gap:12px;align-items:stretch;padding:12px;margin:10px 0;border:1px solid rgba(255,255,255,.12);border-radius:14px;background:rgba(255,255,255,.04);cursor:pointer}' +
        '.rv-yt .rv-vt{flex:none;width:44%;max-width:210px}' +
        '.rv-yt ~ .ds-empty{display:none}' +
        '.rv-yt-t{display:flex;flex-direction:column;gap:8px;min-width:0;justify-content:center}' +
        '.rv-yt-n{font:600 14.5px/1.3 system-ui,sans-serif;color:#e8ecff;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}' +
        '.rv-yt-s{font:12px/1.2 system-ui,sans-serif;color:#7b86ad}' +
        '.rv-open{margin-left:auto;flex:none;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#cfd8ff;border-radius:999px;padding:5px 11px;font:600 11.5px/1 system-ui,sans-serif;cursor:pointer}' +
        '.rv-open:active{background:rgba(255,255,255,.16)}' +
        '.rv-imgs,.rv-vids{padding:14px 0 14px;border-bottom:1px solid rgba(255,255,255,.07)}' +
        '.rv-hd{display:flex;justify-content:space-between;align-items:baseline;margin:0 0 10px}' +
        '.rv-h{font:700 13px/1 system-ui,sans-serif;color:#e8ecff;letter-spacing:.2px}' +
        '.rv-mas{border:0;background:none;color:#8ab4ff;font:12px/1 system-ui,sans-serif;padding:6px 0 6px 10px;cursor:pointer}' +
        '.rv-gi{display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x proximity;scrollbar-width:none;-webkit-overflow-scrolling:touch;margin:0 -2px;padding:0 2px 2px}' +
        '.rv-gi::-webkit-scrollbar,.rv-gv::-webkit-scrollbar{display:none}' +
        '.rv-img{flex:none;width:34%;max-width:150px;min-width:104px;aspect-ratio:1/1;border-radius:12px;object-fit:cover;background:#1b2036;cursor:pointer;display:block;scroll-snap-align:start}' +
        '.rv-gv{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x proximity;scrollbar-width:none;-webkit-overflow-scrolling:touch;margin:0 -2px;padding:0 2px 2px}' +
        '.rv-vid{flex:none;width:62%;max-width:250px;min-width:190px;display:flex;flex-direction:column;gap:5px;cursor:pointer;scroll-snap-align:start}' +
        '.rv-vt{position:relative;aspect-ratio:16/9;border-radius:10px;background:#1b2036;overflow:hidden}' +
        '.rv-vt img{width:100%;height:100%;object-fit:cover;display:block}' +
        '.rv-play{position:absolute;right:8px;bottom:8px;width:26px;height:26px;border-radius:50%;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center}' +
        '.rv-play:after{content:"";border-left:9px solid #fff;border-top:5.5px solid transparent;border-bottom:5.5px solid transparent;margin-left:2px}' +
        '.rv-dur{position:absolute;left:8px;bottom:8px;background:rgba(0,0,0,.7);color:#fff;border-radius:6px;padding:2px 6px;font:600 11px/1.3 system-ui,sans-serif}' +
        '.rv-vn{font:12.5px/1.3 system-ui,sans-serif;color:#c9d2f5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
        '.rv-va{font:11.5px/1.2 system-ui,sans-serif;color:#7b86ad;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
        '.rv-rel{padding:16px 0 28px}' +
        '.rv-chips{display:flex;flex-wrap:wrap;gap:8px}' +
        '.rv-chip{border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#d7def7;border-radius:999px;padding:8px 14px;font:13px/1 system-ui,sans-serif;cursor:pointer}' +
        '.rv-chip:active{background:rgba(255,255,255,.12)}' +
        '@media (prefers-reduced-motion:no-preference){.ds-res-item.rv{animation:rvIn .25s ease both}@keyframes rvIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}}';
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
    var CQ = {};
    function consulta(id) {
        if (CQ[id]) return CQ[id];
        var i = document.getElementById(id === 'dr2-web' ? 'devsearch-input2' : 'dsh-search-input') || document.getElementById('devsearch-input2');
        return String((i && i.value) || '').trim();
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
        if (p.host) {
            var ab = el('button', 'rv-open', 'Abrir sitio'); ab.type = 'button'; ab.title = 'Abrir ' + p.host + ' dentro de la app';
            ab.onclick = function (ev) {
                ev.stopPropagation(); ev.preventDefault();
                var raiz = 'https://' + p.host + '/';
                if (window.MiEnlace && window.MiEnlace.abrir) window.MiEnlace.abrir(raiz);
                else if (typeof window.openDevHubBrowser === 'function') window.openDevHubBrowser(raiz);
            };
            top.appendChild(ab);
        }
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
    function pedir(ruta) {
        var ctl = typeof AbortController === 'function' ? new AbortController() : null;
        var tm = setTimeout(function () { if (ctl) ctl.abort(); }, 12000);
        return fetch(BASE() + ruta, ctl ? { signal: ctl.signal } : {}).then(function (r) { clearTimeout(tm); return r.json(); });
    }
    function imagenesApp(q) { return typeof window.dsImagenesSinServidor === 'function' ? Promise.resolve(window.dsImagenesSinServidor(q)).catch(function () { return []; }) : Promise.resolve([]); }
    function imagenesServidor(q) {
        return pedir('/api/buscar-imagenes?q=' + encodeURIComponent(q)).then(function (j) {
            return relevancia(q, ((j && j.resultados) || []).map(function (x) { return { thumb: x.url, full: x.url, page: x.fuente || '', title: x.titulo || x.autor || '' }; }));
        }).catch(function () { return []; });
    }
    function videosApp(q) { return typeof window.dsVideosSinServidor === 'function' ? Promise.resolve(window.dsVideosSinServidor(q)).catch(function () { return []; }) : Promise.resolve([]); }
    function videosServidor(q) {
        return pedir('/api/videos/buscar?q=' + encodeURIComponent(q)).then(function (j) {
            return ((j && j.resultados) || []).map(function (x) { return { embedUrl: x.embed_url, thumb: x.miniatura, title: x.titulo, author: x.canal || x.fuente || '', dur: x.duracion || '' }; });
        }).catch(function () { return []; });
    }
    function verTodo(txt) {
        var c = document.querySelectorAll('button,a,div,span,li');
        for (var i = 0; i < c.length; i++) {
            var n = c[i];
            if (n.children.length === 0 && n.offsetParent && n.textContent.trim().toLowerCase().replace('á', 'a') === txt && !n.closest('.rv-lista')) { n.click(); return; }
        }
    }
    function cabecera(titulo, tab) {
        var h = el('div', 'rv-hd'); h.appendChild(el('span', 'rv-h', titulo));
        var b = el('button', 'rv-mas', tab === 'imagenes' ? 'Ver todas' : 'Ver todos'); b.type = 'button';
        b.onclick = function () { verTodo(tab); }; h.appendChild(b); return h;
    }
    function insertarDespues(ancla, nodo) { ancla.parentNode.insertBefore(nodo, ancla.nextSibling); }
    function filaImagenes(q, caja, pos) {
        var intento = function (n) {
            imagenesApp(q).then(function (l0) { return l0.length >= 2 ? l0 : imagenesServidor(q).then(function (m) { return m.length > l0.length ? m : l0; }); }).then(function (lista) {
                lista = (lista || []).map(function (x) { return x && { thumb: x.thumb || x.full || x.url, full: x.full || x.url || x.thumb, page: x.page || '', title: x.title || '' }; })
                    .filter(function (x) { return x && x.thumb && /^https?:/i.test(x.thumb) && !adulto(x.full) && !adulto(x.page); }).slice(0, 12);
                if (lista.length < 2) { if (n < 2) setTimeout(function () { intento(n + 1); }, 2500); return; }
                if (!caja.isConnected || caja.querySelector('.rv-imgs') || consulta(caja.id) !== q) return;
                var items = caja.querySelectorAll('.ds-res-item:not([data-rv-ins])');
                var ancla = items[Math.min(pos, items.length) - 1] || items[0]; if (!ancla) return;
                var box = el('div', 'rv-imgs'); box.setAttribute('data-rv-ins', '1');
                box.appendChild(cabecera('Imágenes', 'imagenes'));
                var g = el('div', 'rv-gi');
                lista.forEach(function (x) {
                    var im = el('img', 'rv-img'); im.alt = x.title; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; im.src = x.thumb;
                    im.onerror = function () { im.remove(); };
                    im.onclick = function () {
                        if (typeof window.dsAbrirVisor === 'function') { try { window.dsAbrirVisor(lista, lista.indexOf(x)); return; } catch (e) { /* sigue */ } }
                        if (window.MiFlotante) window.MiFlotante.abrir({ tipo: 'img', url: x.full, titulo: x.title || q });
                    };
                    g.appendChild(im);
                });
                box.appendChild(g); insertarDespues(ancla.closest('.ds-res-item') || ancla, box);
            }).catch(function () { if (n < 2) setTimeout(function () { intento(n + 1); }, 2500); });
        };
        intento(0);
    }
    function filaVideos(q, caja, pos) {
        var seguro = typeof window.dsSafeUrl === 'function' ? window.dsSafeUrl : function (u) { return /^https:/i.test(u || '') ? u : ''; };
        var intento = function (n) {
            videosServidor(q).then(function (m) { return m.length >= 2 ? m : videosApp(q).then(function (l0) { return l0.length > m.length ? l0 : m; }); }).then(function (lista) {
                lista = (lista || []).filter(function (v) {
                    var bloq = false; try { bloq = typeof window.dsVidBloqueado === 'function' && window.dsVidBloqueado(v && v.embedUrl); } catch (e) { bloq = true; }
                    return v && !bloq && seguro(v.embedUrl) && seguro(v.thumb) && !adulto(v.embedUrl) && !adulto(v.title || '');
                }).slice(0, 8);
                if (lista.length < 2) { if (n < 2) setTimeout(function () { intento(n + 1); }, 3000); return; }
                if (!caja.isConnected || caja.querySelector('.rv-vids') || consulta(caja.id) !== q) return;
                var items = caja.querySelectorAll('.ds-res-item:not([data-rv-ins])');
                var ancla = items[Math.min(pos, items.length) - 1] || items[items.length - 1]; if (!ancla) return;
                var box = el('div', 'rv-vids'); box.setAttribute('data-rv-ins', '1');
                box.appendChild(cabecera('Videos', 'videos'));
                var g = el('div', 'rv-gv');
                lista.forEach(function (v, i) {
                    var c = el('div', 'rv-vid'), t = el('div', 'rv-vt');
                    var im = el('img'); im.alt = ''; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; im.src = seguro(v.thumb);
                    im.onerror = function () { c.remove(); };
                    t.appendChild(im); t.appendChild(el('span', 'rv-play'));
                    if (v.dur) t.appendChild(el('span', 'rv-dur', v.dur));
                    c.appendChild(t); c.appendChild(el('div', 'rv-vn', v.title || 'Video'));
                    if (v.author) c.appendChild(el('div', 'rv-va', v.author));
                    c.onclick = function () { if (typeof window.openVideoPanel === 'function') window.openVideoPanel(seguro(v.embedUrl), v.title, lista, i); };
                    g.appendChild(c);
                });
                box.appendChild(g); insertarDespues(ancla.closest('.ds-res-item') || ancla, box);
            }).catch(function () { if (n < 2) setTimeout(function () { intento(n + 1); }, 3000); });
        };
        intento(0);
    }
    function relacionadas(q, caja) {
        var base = q.replace(/\s+/g, ' ').slice(0, 60), extra = ['oficial', 'qué es', 'tutorial', 'noticias'];
        var box = el('div', 'rv-rel'); box.setAttribute('data-rv-ins', '1');
        box.appendChild(el('div', 'rv-h', 'Búsquedas relacionadas')); box.firstChild.style.marginBottom = '10px';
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
            var it = nuevoItem(o.url, o.titulo || partes(o.url).host, o.resumen || ''); it.__oficial = true;
            if (primero) primero.parentNode.insertBefore(it, primero); else caja.appendChild(it);
        }).catch(function () { clearTimeout(tm); });
    }

    // ── Fuentes serias primero: sube sitios confiables y baja Wikipedia / foros ──
    var CONFIABLE = /(\.(gov|edu|mil)(\.[a-z]{2})?$)|(^|\.)(who\.int|un\.org|nasa\.gov|nih\.gov|cdc\.gov|europa\.eu|bbc\.(com|co\.uk)|reuters\.com|apnews\.com|bloomberg\.com|nytimes\.com|washingtonpost\.com|theguardian\.com|elpais\.com|dw\.com|cnn\.com|nature\.com|science\.org|britannica\.com|nationalgeographic\.com|mayoclinic\.org|clinicbarcelona\.org|investopedia\.com|developer\.mozilla\.org|docs\.python\.org|developer\.android\.com|learn\.microsoft\.com|cloud\.google\.com|aws\.amazon\.com|react\.dev|nodejs\.org)$/i;
    var BAJAR = /(^|\.)(wikipedia\.org|wikimedia\.org|wikiwand\.com|news\.ycombinator\.com|npmjs\.com|reddit\.com|quora\.com|pinterest\.[a-z.]+)$/i;
    var TECNICA = /\b(c[oó]digo|code|error|api|npm|javascript|python|java|css|html|react|node|git|github|linux|docker|sql|programar|programaci[oó]n|bug|stack)\b/i;
    function puntaje(item, q) {
        var h = partes(item.getAttribute('data-url') || '').host, p = 0;
        if (item.__oficial) p += 100;
        if (CONFIABLE.test(h)) p += 30;
        if (BAJAR.test(h)) p -= 25;
        if (/(^|\.)(stackoverflow\.com|github\.com|developer\.mozilla\.org)$/i.test(h) && TECNICA.test(q)) p += 35;
        return p;
    }
    function ordenar(caja, q) {
        var items = Array.prototype.slice.call(caja.querySelectorAll('.ds-res-item:not([data-rv-ins-x])'));
        if (items.length < 3) return;
        var con = items.map(function (n, i) { return { n: n, i: i, p: puntaje(n, q) }; });
        con.sort(function (a, b) { return b.p - a.p || a.i - b.i; });
        var padre = items[0].parentNode, ref = items[0].previousSibling;
        var moved = con.map(function (x) { return x.n; });
        if (moved.every(function (n, i) { return n === items[i]; })) return;
        moved.forEach(function (n) { padre.insertBefore(n, ref ? ref.nextSibling : padre.firstChild); ref = n; });
    }

    // ── Enlace de YouTube pegado en la búsqueda: muestra el video (miniatura) y deja reproducirlo en el cuadrito flotante ──
    function idYT(t) {
        var m = String(t || '').trim().match(/^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i);
        return m ? m[1] : '';
    }
    function tarjetaEnlace(caja, q) {
        var id = idYT(q);
        var viejo = caja.querySelector('.rv-yt');
        if (!id) { if (viejo) viejo.remove(); return; }
        if (viejo && viejo.getAttribute('data-id') === id) return;
        if (viejo) viejo.remove();
        var url = 'https://www.youtube.com/watch?v=' + id, emb = 'https://www.youtube.com/embed/' + id;
        var c = el('div', 'rv-yt'); c.setAttribute('data-rv-ins', '1'); c.setAttribute('data-id', id);
        var t = el('div', 'rv-vt'), im = el('img'); im.alt = ''; im.referrerPolicy = 'no-referrer'; im.src = 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg';
        t.appendChild(im); t.appendChild(el('span', 'rv-play'));
        var d = el('div', 'rv-yt-t'), nombre = el('div', 'rv-yt-n', 'Video de YouTube');
        d.appendChild(nombre); d.appendChild(el('div', 'rv-yt-s', 'Toca para verlo aquí'));
        var b = el('button', 'rv-open', 'Abrir YouTube'); b.type = 'button'; b.style.margin = '0'; b.style.alignSelf = 'flex-start';
        b.onclick = function (ev) { ev.stopPropagation(); if (window.MiEnlace && window.MiEnlace.abrir) window.MiEnlace.abrir('https://www.youtube.com/'); };
        d.appendChild(b);
        c.appendChild(t); c.appendChild(d);
        c.onclick = function () {
            if (typeof window.openVideoPanel === 'function') window.openVideoPanel(emb, nombre.textContent, [{ embedUrl: emb, thumb: im.src, title: nombre.textContent }], 0);
            else if (window.MiEnlace && window.MiEnlace.abrir) window.MiEnlace.abrir(url);
        };
        caja.insertBefore(c, caja.firstChild);
        pedirTitulo(url).then(function (n) { if (n) nombre.textContent = n; });
    }
    function pedirTitulo(url) {
        return fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(url)).then(function (r) { return r.json(); }).then(function (j) { return String((j && j.title) || '').slice(0, 140); }).catch(function () { return ''; });
    }

    // ── Procesa un contenedor cuando la app termina de pintar ──
    function procesar(caja) {
        if (caja.querySelector('.ds-loading')) return;
        try { tarjetaEnlace(caja, consulta(caja.id)); } catch (e) { /* nada */ }
        var items = caja.querySelectorAll('.ds-res-item:not([data-rv-ins])');
        if (!items.length) return;
        var q = consulta(caja.id), sig = q + '|' + items.length + '|' + Array.prototype.map.call(items, function (n) { return clave(n.getAttribute('data-url') || ''); }).sort().join(',').length;
        if (caja.__rvSig === sig) { Array.prototype.forEach.call(caja.querySelectorAll('.ds-res-item'), pintar); return; }
        caja.__rvSig = sig;
        caja.classList.add('rv-lista');
        Array.prototype.forEach.call(caja.querySelectorAll('[data-rv-ins]'), function (n) { n.remove(); });
        Array.prototype.forEach.call(caja.querySelectorAll('.ds-res-item'), pintar);
        if (q) ordenar(caja, q);
        if (q) {
            filaImagenes(q, caja, 2);
            filaVideos(q, caja, 5);
            oficialPrimero(q, caja);
            relacionadas(q, caja);
        }
    }
    function vigilar(id) {
        var caja = document.getElementById(id);
        if (!caja || caja.__rvObs) return !!caja;
        var t = 0;
        caja.__rvObs = new MutationObserver(function (m) {
            if (m.every(function (x) { var n = x.target; return n.nodeType === 1 && (n.closest('.rv') || n.closest('[data-rv-ins]')); })) return;
            clearTimeout(t); t = setTimeout(function () { procesar(caja); }, 250);
        });
        caja.__rvObs.observe(caja, { childList: true, subtree: true });
        procesar(caja);
        return true;
    }
    var n = 0, w = setInterval(function () {
        var todos = IDS.map(vigilar).filter(Boolean).length;
        if (todos === IDS.length || ++n > 240) clearInterval(w);
    }, 500);

    function envolver() {
        if (typeof window.dsBuscarWeb !== 'function' || window.dsBuscarWeb.__rv) return typeof window.dsBuscarWeb === 'function';
        var orig = window.dsBuscarWeb;
        window.dsBuscarWeb = function (query, id) {
            try { CQ[id] = String(query || '').trim(); var c = document.getElementById(id); if (c) c.__rvSig = ''; } catch (e) { /* nada */ }
            var r = orig.apply(this, arguments);
            Promise.resolve(r).then(function () { var c = document.getElementById(id); if (c) setTimeout(function () { procesar(c); }, 300); }).catch(function () { /* nada */ });
            return r;
        };
        window.dsBuscarWeb.__rv = true; return true;
    }
    var w2 = setInterval(function () { if (envolver()) clearInterval(w2); }, 400);
    setTimeout(function () { clearInterval(w2); }, 120000);

    // Red de seguridad: cualquier resultado que la app pinte fuera de los contenedores vigilados también recibe el diseño nuevo
    setInterval(function () {
        Array.prototype.forEach.call(document.querySelectorAll('.ds-res-item:not(.rv)'), function (it) { if (!it.closest('[data-rv-ins]')) pintar(it); });
    }, 1200);

    // ── Mientras hay un sitio abierto: solo la pestaña Web y un botón para volver a los resultados sin salir de la app ──
    function sitioAbierto() {
        var f = document.getElementById('devhub-bw-frame');
        return !!(f && f.offsetParent && f.getBoundingClientRect().height > 80 && (f.getAttribute('src') || '').length > 0);
    }
    setInterval(function () {
        var abierto = sitioAbierto();
        document.documentElement.classList.toggle('cide-sitio', abierto);
        Array.prototype.forEach.call(document.querySelectorAll('.ds-restabs'), function (fila) {
            var b = fila.querySelector('.rv-volver');
            if (abierto && !b) {
                b = el('button', 'rv-volver', '← Resultados'); b.type = 'button';
                b.onclick = function () { var c = document.getElementById('devhub-bw-close'); if (c) c.click(); };
                fila.insertBefore(b, fila.firstChild);
            } else if (!abierto && b) b.remove();
        });
    }, 600);


    // ── Relevancia de imágenes: lo que menciona lo buscado va primero; si hay suficientes, se descarta lo que no lo menciona ──
    var VACIAS = /^(de|la|el|los|las|un|una|unos|unas|y|o|en|con|por|para|del|al|the|of|and|a|to|in|on|for)$/;
    function norm(t) { t = String(t || '').toLowerCase(); try { t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { /* nada */ } return t; }
    function relevancia(q, lista) {
        var tk = norm(q).split(/[^a-z0-9]+/).filter(function (w) { return w.length >= 3 && !VACIAS.test(w); });
        if (!tk.length || !Array.isArray(lista) || lista.length < 2) return lista;
        var pts = lista.map(function (x, i) {
            var tt = norm((x.title || '') + ' ' + (x.txt || '')), pg = norm((x.page || '') + ' ' + (x.full || '')), p = 0;
            tk.forEach(function (w) { if (tt.indexOf(w) >= 0) p += 2; else if (pg.indexOf(w) >= 0) p += 1; });
            return { x: x, p: p, i: i };
        });
        var buenas = pts.filter(function (o) { return o.p > 0; }).length;
        pts.sort(function (a, b) { return b.p - a.p || a.i - b.i; });
        if (buenas >= 6) pts = pts.filter(function (o) { return o.p > 0; });
        return pts.map(function (o) { return o.x; });
    }
    function envolverRel() {
        var o = window.dsImgRel;
        if (typeof o !== 'function') return false;
        if (o.__rv) return true;
        window.dsImgRel = function (q, lista) {
            var r = o.apply(this, arguments);
            return Promise.resolve(r).then(function (l) { try { return relevancia(q, l); } catch (e) { return l; } });
        };
        window.dsImgRel.__rv = true; return true;
    }
    var w3 = setInterval(function () { if (envolverRel()) clearInterval(w3); }, 400);
    setTimeout(function () { clearInterval(w3); }, 120000);

    window.CideResultados = { procesar: procesar, relevancia: relevancia };
})();
