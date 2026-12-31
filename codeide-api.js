/* CodeIDE API: localizador y contenedor de vistas.
   Necesita la función toast() de CodeIDE. */

/* Localizador: mira lo que hay en pantalla, sin lista fija */
window.__cideMapa=(function(){
  var n=0;
  function vis(e){var r=e.getBoundingClientRect();return r.width>4&&r.height>4&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth;}
  function todos(s){return Array.from(document.querySelectorAll(s)).filter(vis);}
  function nombre(e){return (e.getAttribute('aria-label')||e.title||(e.tagName==='BUTTON'?e.textContent.trim():'')||e.id).slice(0,40);}
  function zonas(){return todos('#app > [id], #app > * > [id]').map(function(e){return {id:e.id,nombre:nombre(e),explica:'Zona de la app'};});}
  function botones(){
    return todos('#app button, #app [role=button], #app .abt').map(function(b){
      var p=b.parentElement.closest('[id]');
      if(!b.id)b.id='ojo-'+(++n);
      var s=b.querySelector('svg');
      return {id:b.id,icono:s?s.innerHTML.slice(0,300):'',nombre:nombre(b),explica:b.title||'',zona:p?p.id:''};
    });
  }
  function resaltar(id,texto){
    var el=document.getElementById(id);
    if(!el||!vis(el))return false;
    var r=el.getBoundingClientRect(),m=document.createElement('div');
    m.style.cssText='position:fixed;z-index:100000;pointer-events:none;box-sizing:border-box;border:3px solid #ffb86c;left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px;';
    document.body.appendChild(m);toast(texto||nombre(el),'#ffb86c');
    setTimeout(function(){m.remove();},2200);
    return true;
  }
  return {lista:function(){return {zonas:zonas(),botones:botones()};},resaltar:resaltar};
})();

/* Contenedor: tamaño y arrastre */
window.__vP=function(w,o,pos){
  var an=Math.min(+o.ancho||220,innerWidth-16),al=Math.min(+o.alto||220,innerHeight-80);
  w.style.cssText='position:fixed;z-index:9000;display:flex;flex-direction:column;background:#161925;border:1px solid #454c6e;border-radius:8px;overflow:hidden;'+(pos==='completa'?'inset:8px;':pos==='abajo'?'left:8px;right:8px;bottom:8px;height:40vh;':'right:12px;bottom:60px;width:'+an+'px;height:'+al+'px;');
};
window.__vD=function(w,h,movible){
  h.onpointerdown=function(e){
    if(e.target.tagName==='BUTTON'||!movible())return;
    var r=w.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top;
    h.setPointerCapture(e.pointerId);
    h.onpointermove=function(m){w.style.right=w.style.bottom='auto';w.style.left=Math.max(0,Math.min(innerWidth-r.width,m.clientX-dx))+'px';w.style.top=Math.max(0,Math.min(innerHeight-40,m.clientY-dy))+'px';};
    h.onpointerup=h.onpointercancel=function(){h.onpointermove=null;};
  };
};

/* Contenedor: cada diseño va en un marco aislado (sandbox) */
window.__cideVistas=(function(){
  var V={},POS=['flotante','abajo','completa'];
  function cerrar(k){if(V[k]){V[k].remove();delete V[k];}}
  function cerrarDe(p){Object.keys(V).forEach(function(k){if(k.indexOf(p+'|')===0)cerrar(k);});}
  function crear(plugin,csp,o){
    o=o||{};
    var k=plugin+'|'+(o.titulo||plugin);
    cerrar(k);
    if(Object.keys(V).length>=3)return false;
    var w=document.createElement('div'),h=document.createElement('div'),f=document.createElement('iframe'),pos=o.zona;
    try{pos=localStorage.getItem('__vista:'+k)||pos;}catch(e){}
    if(POS.indexOf(pos)<0)pos='flotante';
    h.style.cssText='display:flex;align-items:center;gap:6px;padding:4px 6px;background:#222639;color:#fff;font-size:12px;touch-action:none;';
    var t=document.createElement('span');t.textContent=o.titulo||plugin;t.style.cssText='flex:1;overflow:hidden;white-space:nowrap;';
    h.appendChild(t);
    function btn(txt,fn){var b=document.createElement('button');b.textContent=txt;b.style.cssText='min-width:32px;height:28px;border:0;border-radius:6px;background:#383e5a;color:#fff;';b.onclick=fn;h.appendChild(b);}
    btn('\u21c4',function(){pos=POS[(POS.indexOf(pos)+1)%3];window.__vP(w,o,pos);try{localStorage.setItem('__vista:'+k,pos);}catch(e){}});
    btn('\u2715',function(){cerrar(k);});
    window.__vD(w,h,function(){return pos==='flotante';});
    f.setAttribute('sandbox','allow-scripts');
    f.style.cssText='flex:1;border:0;width:100%;';
    f.srcdoc=csp+String(o.html||'');
    w.appendChild(h);w.appendChild(f);
    if(o.estilo==='libre')pos='flotante';
    window.__vP(w,o,pos);
    if(o.estilo==='libre'){
      var bs=h.querySelectorAll('button'),x=bs[1],tm;
      w.style.background=w.style.border='transparent';
      t.style.display=bs[0].style.display=x.style.display='none';
      h.style.cssText='position:absolute;inset:0;z-index:1;display:flex;justify-content:flex-end;align-items:flex-start;touch-action:none;';
      h.onpointerup=h.onclick=function(){x.style.display='';clearTimeout(tm);tm=setTimeout(function(){x.style.display='none';},3000);};
      h.addEventListener('pointerdown',h.onpointerup);
    }
    document.body.appendChild(w);V[k]=w;
    return true;
  }
  return {crear:crear,cerrarDe:cerrarDe};
})();
