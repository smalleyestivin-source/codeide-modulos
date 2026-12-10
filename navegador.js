/* ══ MÓDULO: navegador (pestañas, marcadores, historial, adblock, buscar en página, salto rápido) ══
   Antes vivía dentro de CodeIDE.html. Se carga la primera vez que se abre el navegador.
   IMPORTANTE: este módulo NO reemplaza openBrowserModal/bwLoadUrl/dsAbrir — solo los ENVUELVE
   y los sigue llamando normalmente, para no romper la lógica de proxies/fallback ya arreglada.
   Usa funciones de CodeIDE.html: openBrowserModal, toast, dsEsc.
*/
(function(){
  if(window.__cideNavegadorMod)return; // ya cargado: no envolver dos veces
  window.__cideNavegadorMod=true;

  window._incognito = window._incognito || false;
  window._adblock = window._adblock || false;

  // ── PESTAÑAS ──
  var tabs=[];
  var activeTabId=null;
  var tabCounter=0;

  function crearPestania(url,silencioso){
    tabCounter++;
    var id='tab_'+tabCounter;
    var tab={id:id, url:url||'', title:url?dsTabTitle(url):'Nueva pestaña'};
    tabs.push(tab);
    activeTabId=id;
    renderTabs();
    if(!silencioso && url) openBrowserModal(url); // usa la funcion REAL ya existente, sin tocarla
    return id;
  }
  window.crearPestania=crearPestania;
  function dsTabTitle(url){
    try{ return new URL(url).hostname.replace('www.',''); }catch(e){ return url.substring(0,20); }
  }
  window.dsTabTitle=dsTabTitle;
  function renderTabs(){
    var row=document.getElementById('bw-tabs-row');
    if(!row)return;
    row.innerHTML='';
    tabs.forEach(function(tab){
      var el=document.createElement('div');
      el.className='bw-tab-item'+(tab.id===activeTabId?' active':'');
      var favHtml='';
      if(tab.url){
        var dominio='';
        try{ dominio=new URL(tab.url).hostname; }catch(e){}
        if(dominio) favHtml='<img class="bw-tab-favicon" src="https://www.google.com/s2/favicons?sz=32&domain='+encodeURIComponent(dominio)+'" onerror="this.style.visibility=\'hidden\'">';
      }
      el.innerHTML=favHtml+'<span class="bw-tab-title">'+(window._incognito?'🕵️ ':'')+dsEsc(tab.title)+'</span><span class="bw-tab-close">✕</span>';
      el.addEventListener('click',function(e){
        if(e.target.classList.contains('bw-tab-close'))return;
        activeTabId=tab.id;
        renderTabs();
        if(tab.url) openBrowserModal(tab.url);
      });
      el.querySelector('.bw-tab-close').addEventListener('click',function(e){
        e.stopPropagation();
        cerrarPestania(tab.id);
      });
      row.appendChild(el);
    });
    var newBtn=document.createElement('button');
    newBtn.className='bw-tab-new';
    newBtn.textContent='+';
    newBtn.title='Nueva pestaña';
    newBtn.addEventListener('click',function(){ crearPestania(); openBrowserModal(); });
    row.appendChild(newBtn);
  }
  function cerrarPestania(id){
    var idx=tabs.findIndex(function(t){return t.id===id;});
    if(idx===-1)return;
    if(tabs.length===1){ toast('No puedes cerrar la última pestaña','var(--ylw)'); return; }
    var wasActive=activeTabId===id;
    tabs.splice(idx,1);
    if(wasActive){
      var newIdx=Math.min(idx,tabs.length-1);
      activeTabId=tabs[newIdx].id;
      renderTabs();
      if(tabs[newIdx].url) openBrowserModal(tabs[newIdx].url);
    } else {
      renderTabs();
    }
  }
  // Mantener sincronizada la pestaña activa con la URL real que se este navegando
  function syncActiveTabUrl(url){
    var tab=tabs.find(function(t){return t.id===activeTabId;});
    if(tab){ tab.url=url; tab.title=dsTabTitle(url); renderTabs(); }
  }
  window.syncActiveTabUrl=syncActiveTabUrl;

  // ── MARCADORES ──
  function getBookmarks(){
    try{ return JSON.parse(localStorage.getItem('devhub_bookmarks')||'[]'); }catch(e){ return []; }
  }
  function saveBookmarksList(list){
    try{ localStorage.setItem('devhub_bookmarks',JSON.stringify(list)); }catch(e){}
  }
  function agregarMarcador(url,titulo){
    if(!url)return;
    var list=getBookmarks();
    if(list.some(function(b){return b.url===url;})){ toast('Ya está en marcadores','var(--ylw)'); return; }
    list.unshift({url:url,titulo:titulo||url,fecha:new Date().toISOString()});
    saveBookmarksList(list);
    toast('Marcador añadido','var(--grn)');
  }
  function eliminarMarcador(url){
    saveBookmarksList(getBookmarks().filter(function(b){return b.url!==url;}));
    renderBookmarksPanel();
  }
  function renderBookmarksPanel(){
    var panel=document.getElementById('bw-bookmarks-panel');
    if(!panel)return;
    var list=getBookmarks();
    if(!list.length){ panel.innerHTML='<div class="bw-panel-empty">Sin marcadores. Toca la estrella para guardar la página actual.</div>'; return; }
    panel.innerHTML='';
    list.forEach(function(b){
      var el=document.createElement('div');
      el.className='bw-panel-item';
      el.innerHTML='<span class="bw-panel-item-title">⭐ '+dsEsc(b.titulo)+'</span><span class="bw-panel-item-del">✕</span>';
      el.addEventListener('click',function(e){
        if(e.target.classList.contains('bw-panel-item-del'))return;
        openBrowserModal(b.url);
        panel.style.display='none';
      });
      el.querySelector('.bw-panel-item-del').addEventListener('click',function(e){
        e.stopPropagation();
        eliminarMarcador(b.url);
      });
      panel.appendChild(el);
    });
  }

  // ── HISTORIAL COMPLETO ──
  function getHistorialCompleto(){
    try{ return JSON.parse(localStorage.getItem('devhub_full_history')||'[]'); }catch(e){ return []; }
  }
  function agregarHistorialCompleto(url,titulo){
    if(window._incognito || !url)return;
    var hist=getHistorialCompleto();
    if(hist.length && hist[0].url===url)return;
    hist.unshift({url:url,titulo:titulo||url,fecha:new Date().toISOString()});
    if(hist.length>200)hist.pop();
    try{ localStorage.setItem('devhub_full_history',JSON.stringify(hist)); }catch(e){}
  }
  window.agregarHistorialCompleto=agregarHistorialCompleto;
  function renderHistoryPanel(){
    var panel=document.getElementById('bw-history-panel');
    if(!panel)return;
    var hist=getHistorialCompleto();
    panel.innerHTML='';
    if(!hist.length){ panel.innerHTML='<div class="bw-panel-empty">Historial vacío</div>'; return; }
    hist.slice(0,40).forEach(function(h){
      var el=document.createElement('div');
      el.className='bw-panel-item';
      el.innerHTML='<span style="font-size:9px;color:var(--t3);flex-shrink:0;">'+new Date(h.fecha).toLocaleTimeString()+'</span><span class="bw-panel-item-title">'+dsEsc(h.titulo)+'</span>';
      el.addEventListener('click',function(){ openBrowserModal(h.url); panel.style.display='none'; });
      panel.appendChild(el);
    });
    var clearBtn=document.createElement('button');
    clearBtn.className='bw-panel-clear';
    clearBtn.textContent='Limpiar historial';
    clearBtn.addEventListener('click',function(){
      if(confirm('¿Eliminar todo el historial de navegación?')){
        try{ localStorage.setItem('devhub_full_history','[]'); }catch(e){}
        renderHistoryPanel();
        toast('Historial limpiado','var(--grn)');
      }
    });
    panel.appendChild(clearBtn);
  }

  // ── ADBLOCK toggle ──
  function toggleAdblockMode(){
    window._adblock=!window._adblock;
    var btn=document.getElementById('bw-adblock-btn');
    if(btn)btn.classList.toggle('active',window._adblock);
    toast(window._adblock?'Bloqueo de anuncios activado':'Bloqueo de anuncios desactivado','var(--cyn)');
    var input=document.getElementById('bwurlinput');
    if(input&&input.value) openBrowserModal(input.value); // recargar con el nuevo estado
  }

  // ── BÚSQUEDA EN PÁGINA (Ctrl+F) — usa window.find del iframe cuando es posible ──
  var findMatches=[]; var findIdx=-1;
  function toggleFindBar(){
    var bar=document.getElementById('bw-find-bar');
    if(!bar)return;
    var showing=bar.style.display==='flex';
    bar.style.display=showing?'none':'flex';
    if(!showing){
      var input=document.getElementById('bw-find-input');
      if(input){ input.value=''; input.focus(); }
      updateFindCount(0,0);
    }
  }
  function doFind(term,dir){
    var frame=document.getElementById('bwframe');
    if(!frame)return;
    var win;
    try{ win=frame.contentWindow; }catch(e){ toast('No se puede buscar en este sitio','var(--ylw)'); return; }
    if(!win||typeof win.find!=='function'){ toast('Búsqueda no disponible en este sitio','var(--ylw)'); return; }
    if(!term){ updateFindCount(0,0); return; }
    try{
      var found=win.find(term,false,dir==='prev',true,false,true,false);
      if(found){ findIdx = findIdx<0?1:(dir==='prev'?Math.max(1,findIdx-1):findIdx+1); }
      updateFindCount(found?findIdx:0, found?'?':0);
    }catch(e){ /* algunos navegadores restringen esto en iframes cross-origin, es normal */ }
  }
  function updateFindCount(cur,total){
    var el=document.getElementById('bw-find-count');
    if(el)el.textContent=cur+'/'+total;
  }

  // ── SALTO RÁPIDO (atajos tipo "g: consulta", "y: consulta", etc.) ──
  var QUICK_JUMP_CMDS={
    'g:':'https://www.google.com/search?q=', 'y:':'https://www.youtube.com/results?search_query=',
    'w:':'https://es.wikipedia.org/wiki/', 'gh:':'https://github.com/search?q=',
    'so:':'https://stackoverflow.com/search?q=', 'mdn:':'https://developer.mozilla.org/search?q=',
    'npm:':'https://www.npmjs.com/search?q=', 'maps:':'https://www.google.com/maps/search/',
    'news:':'https://news.google.com/search?q='
  };
  function resolveQuickJump(text){
    text=(text||'').trim();
    if(!text)return null;
    for(var cmd in QUICK_JUMP_CMDS){
      if(text.indexOf(cmd)===0){
        var q=text.slice(cmd.length).trim();
        if(q)return QUICK_JUMP_CMDS[cmd]+encodeURIComponent(q);
      }
    }
    return null; // null = dejar que bwResolveUrl (la logica ya existente) decida
  }

  // ── Wiring de todos los botones nuevos ──
  function wireNavExtras(){
    var bookmarkBtn=document.getElementById('bw-bookmark-btn');
    var historyBtn=document.getElementById('bw-history-btn');
    var adblockBtn=document.getElementById('bw-adblock-btn');
    var findBtn=document.getElementById('bw-find-btn');
    var findClose=document.getElementById('bw-find-close');
    var findInput=document.getElementById('bw-find-input');
    var findPrev=document.getElementById('bw-find-prev');
    var findNext=document.getElementById('bw-find-next');
    var bookmarksPanel=document.getElementById('bw-bookmarks-panel');
    var historyPanel=document.getElementById('bw-history-panel');
    var urlInput=document.getElementById('bwurlinput');
    if(!bookmarkBtn)return; // el navegador aun no esta en el DOM

    bookmarkBtn.addEventListener('click',function(){
      var url=urlInput?urlInput.value:'';
      if(!url){ toast('No hay página cargada','var(--ylw)'); return; }
      agregarMarcador(url,dsTabTitle(url));
    });
    historyBtn.addEventListener('click',function(){
      if(bookmarksPanel)bookmarksPanel.style.display='none';
      var showing=historyPanel.style.display==='block';
      historyPanel.style.display=showing?'none':'block';
      if(!showing)renderHistoryPanel();
    });
    adblockBtn.addEventListener('click',toggleAdblockMode);
    findBtn.addEventListener('click',toggleFindBar);
    findClose.addEventListener('click',toggleFindBar);
    findInput.addEventListener('input',function(){ findIdx=-1; doFind(this.value,'next'); });
    findInput.addEventListener('keydown',function(e){ if(e.key==='Enter')doFind(this.value,'next'); });
    findPrev.addEventListener('click',function(){ doFind(findInput.value,'prev'); });
    findNext.addEventListener('click',function(){ doFind(findInput.value,'next'); });

    // Crear la primera pestaña al abrir el navegador si aun no hay ninguna
    var origOpenBrowserModal=window.openBrowserModal;
    window.openBrowserModal=function(urlOrQuery){
      origOpenBrowserModal(urlOrQuery); // SIEMPRE llamamos primero a la version real, sin tocarla
      var input=document.getElementById('bwurlinput');
      var finalUrl=input?input.value:urlOrQuery;
      if(!tabs.length){ crearPestania(finalUrl,true); }
      else { syncActiveTabUrl(finalUrl); }
      agregarHistorialCompleto(finalUrl,dsTabTitle(finalUrl));
    };

    // Salto rapido: interceptar Enter en la barra de URL para revisar atajos antes de la logica normal
    if(urlInput){
      urlInput.addEventListener('keydown',function(e){
        if(e.key!=='Enter')return;
        var quick=resolveQuickJump(this.value);
        if(quick){ e.preventDefault(); e.stopImmediatePropagation(); openBrowserModal(quick); }
        // si quick es null, se deja que el listener original (bw-go / Enter) siga su curso normal
      },true); // captura: se ejecuta ANTES que el listener original de Enter
    }
  }

  // Al cargarse como módulo, la página ya está lista: se conecta de inmediato (antes esperaba 600 ms)
  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded',wireNavExtras);
  } else { wireNavExtras(); }

  if(window.CodeIDE&&window.CodeIDE.registrar)window.CodeIDE.registrar('navegador',{version:'1.0.0'});
})();
