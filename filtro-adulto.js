/* Filtro de contenido para adultos — módulo de codeide-modulos. Se carga ANTES que resultados.js.
   Capas:
   1) Búsquedas: si el texto buscado es explícito, no se hace ninguna búsqueda (web, imágenes, videos, noticias): se muestra un aviso.
   2) Resultados: web, imágenes y videos con texto o dirección explícitos se descartan antes de pintarse y, por seguridad, también después.
   3) Enlaces: sitios para adultos conocidos se bloquean (se amplía window.dsEsAdulto, que la app ya usa).
   Es estricto a propósito (la app la usan menores): puede bloquear alguna búsqueda médica o educativa legítima.
   Apagar no está permitido por configuración local. */
(function () {
    'use strict';
    if (window.CideFiltro) return;

    var PALABRAS = ('porn porno pornos pornografia pornografico pornstar xxx xnxx xvideos hentai nsfw sexo sex sexy sexting sexcam ' +
        'desnudo desnuda desnudos desnudas desnudez nude nudes nudity naked topless erotico erotica eroticos eroticas erotic erotica erotismo ' +
        'pene penes vagina vaginas penis vulva clitoris testiculos escroto genital genitales pubis ' +
        'cock cocks pussy pussies tits titties boobs boob tetas teta pezon pezones culo culos nalgas ' +
        'anal orgasmo orgasmos orgasm masturbacion masturbarse masturbate masturbating ' +
        'blowjob handjob footjob cumshot creampie gangbang threesome bukkake fellatio felacion cunnilingus coito cogida cojer ' +
        'slut sluts whore whores puta putas puto putos prostituta prostitutas prostitucion escorts putero ' +
        'fetish fetiche bdsm bondage dominatrix camgirl camgirls camsex onlyfans fansly chaturbate stripchat bongacams livejasmin ' +
        'stripper striptease playboy milf milfs dildo dildos vibrador consolador lesbico lesbiana lesbianas ' +
        'incesto incest fap fapping jerkoff semen eyacular eyaculacion ereccion ' +
        'lolita lolicon shota pedofilia pedofilo upskirt voyeur voyerismo swinger swingers orgia orgy').split(/\s+/).filter(Boolean);
    var SET = Object.create(null); PALABRAS.forEach(function (p) { SET[p] = 1; });
    // Prefijos que casi siempre son explícitos
    var PREFIJOS = /^(porn|xxx|hentai|nsfw|sexcam|sexshop|pornh|xvid|xham|redtube|youporn|rule34|e621|nhentai|brazzers|spankbang|motherless|erome|fapello|livejasmin|onlyfan)/;
    var DOMINIOS = /(^|\.)(pornhub|xvideos|xnxx|xhamster|redtube|youporn|tube8|spankbang|brazzers|motherless|erome|fapello|onlyfans|fansly|chaturbate|stripchat|bongacams|cam4|livejasmin|myfreecams|rule34|e621|nhentai|hentaihaven|hanime|literotica|porntrex|eporner|beeg|tnaflix|thumbzilla|youjizz|xtube|sunporno|hqporn|porn[a-z0-9-]*|[a-z0-9-]*porn|xxx[a-z0-9-]*|[a-z0-9-]*xxx|sex(cam|shop|chat|video|tube|y)[a-z0-9-]*|[a-z0-9-]*sex(cam|chat|video|tube)|adultfriendfinder|ashleymadison|playboy|penthouse|hustler|sexcam|camsoda|manyvids|clips4sale|nsfw[a-z0-9-]*)\.[a-z.]+$/i;

    function limpiar(t) {
        t = String(t == null ? '' : t).toLowerCase();
        try { t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { /* nada */ }
        return t;
    }
    function leet(t) { return t.replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/\$/g, 's').replace(/@/g, 'a').replace(/!/g, 'i'); }
    function textoExplicito(t) {
        if (!t) return false;
        var base = limpiar(t), vers = [base, leet(base), base.replace(/[^a-z0-9]+/g, '')];
        var tokens = base.split(/[^a-z0-9-]+/).concat(leet(base).split(/[^a-z0-9-]+/));
        for (var i = 0; i < tokens.length; i++) {
            var w = tokens[i]; if (!w) continue;
            if (SET[w] || PREFIJOS.test(w)) return true;
            var sin = w.replace(/-/g, ''); if (sin !== w && SET[sin]) return true;
        }
        // palabras pegadas o con separadores (p o r n, s.e.x.o)
        var junto = vers[2];
        if (/(porn|xxx|hentai|nsfw|onlyfans|xvideos|pornhub|xnxx)/.test(junto) && junto.length < 60) return true;
        return false;
    }
    function hostDe(u) { try { return new URL(u, location.href).hostname.replace(/^www\./, '').toLowerCase(); } catch (e) { return ''; } }
    function urlExplicita(u) {
        if (!u) return false;
        var s = String(u), h = hostDe(s);
        if (h && DOMINIOS.test(h)) return true;
        try { var x = new URL(s, location.href); return textoExplicito(decodeURIComponent(x.pathname + ' ' + x.search).replace(/[\/_.+=&?-]+/g, ' ')); } catch (e) { return textoExplicito(s.replace(/[\/_.+=&?-]+/g, ' ')); }
    }
    function mala(x) {
        if (x == null) return false;
        if (typeof x === 'object') return [x.url, x.title, x.titulo, x.desc, x.page, x.full, x.thumb, x.txt, x.embedUrl, x.author, x.resumen].some(function (v) { return v && malaTexto(String(v)); });
        return malaTexto(String(x));
    }
    function malaTexto(s) { return /^(https?:)?\/\//i.test(s) ? urlExplicita(s) : (textoExplicito(s) || urlExplicita(s)); }

    // ── 3) Ampliar el filtro de enlaces que ya usa la app ──
    function envolverAdulto() {
        var o = window.dsEsAdulto;
        if (o && o.__cf) return true;
        window.dsEsAdulto = function (x) { var r = false; try { r = typeof o === 'function' ? !!o.apply(this, arguments) : false; } catch (e) { r = true; } return r || mala(x); };
        window.dsEsAdulto.__cf = true; return true;
    }
    envolverAdulto();

    // ── 1) Búsquedas bloqueadas ──
    var AVISO = 'Esta búsqueda está bloqueada por el filtro de contenido para mayores de edad.';
    function bloquear(id) {
        var c = typeof id === 'string' ? document.getElementById(id) : id;
        if (!c) return;
        c.textContent = '';
        var d = document.createElement('div'); d.className = 'ds-empty'; d.setAttribute('data-cf', '1');
        d.style.cssText = 'padding:28px 16px;text-align:center;color:#aab5de;font:14px/1.5 system-ui,sans-serif';
        d.textContent = '🔒 ' + AVISO; c.appendChild(d);
    }
    function envolverBuscador(nombre, posQuery, posId, filtrarSalida) {
        var o = window[nombre];
        if (typeof o !== 'function' || o.__cf) return typeof o === 'function';
        var f = function () {
            var q = arguments[posQuery];
            if (typeof q === 'string' && textoExplicito(q)) {
                if (posId != null && arguments[posId]) bloquear(arguments[posId]);
                return filtrarSalida === 'lista' ? Promise.resolve([]) : undefined;
            }
            var r = o.apply(this, arguments);
            if (filtrarSalida === 'lista') return Promise.resolve(r).then(function (l) { return (l || []).filter(function (x) { return !mala(x); }); });
            return r;
        };
        f.__cf = true; window[nombre] = f; return true;
    }
    var BUSCADORES = [
        ['dsBuscarWeb', 0, 1], ['dsBuscarImagenes', 0, 1], ['dsBuscarVideos', 0, 1], ['dsBuscarNoticias', 0, 1], ['dsBuscarTodo', 0, 1],
        ['dsWebTodo', 0, null, 'lista'], ['dsWebSinServidor', 0, null, 'lista'], ['dsImagenesSinServidor', 0, null, 'lista'], ['dsVideosSinServidor', 0, null, 'lista']
    ];
    function envolverTodo() { var ok = true; BUSCADORES.forEach(function (b) { ok = envolverBuscador(b[0], b[1], b[2], b[3]) && ok; }); envolverAdulto(); return ok; }
    var n = 0, w = setInterval(function () { if (envolverTodo() || ++n > 400) clearInterval(w); }, 300);

    // ── 2) Red de seguridad: lo que ya esté pintado y sea explícito se quita ──
    var ATTR = ['data-url', 'data-titulo', 'data-full', 'data-src', 'data-page', 'title', 'alt', 'aria-label'];
    function revisar(raiz) {
        var cajas = raiz.querySelectorAll ? raiz.querySelectorAll('[data-url],[data-titulo],[data-full],[data-page]') : [];
        Array.prototype.forEach.call(cajas, function (c) { if (ATTR.some(function (a) { var v = c.getAttribute(a); return v && malaTexto(v); }) || malaTexto((c.textContent || '').slice(0, 400))) c.remove(); });
        var ims = raiz.querySelectorAll ? raiz.querySelectorAll('[id^="dr"] img') : [];
        Array.prototype.forEach.call(ims, function (im) {
            if (ATTR.some(function (a) { var v = im.getAttribute(a); return v && malaTexto(v); })) { var it = im.closest('div,a,li') || im; it.remove(); }
        });
    }
    var t = 0;
    new MutationObserver(function (m) {
        if (m.every(function (x) { return x.target && x.target.nodeType === 1 && x.target.closest && !x.target.closest('[id^="dr"],.ds-res-item'); })) return;
        clearTimeout(t); t = setTimeout(function () { revisar(document); }, 150);
    }).observe(document.documentElement, { childList: true, subtree: true });

    window.CideFiltro = { texto: textoExplicito, url: urlExplicita, mala: mala };
})();
