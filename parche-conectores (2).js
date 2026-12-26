/* PARCHE DE CONECTORES (provisional). Cambia la ficha de un conector sin tocar mods-panel.js:
   1) «Ver el código» y «Editar» solo salen en conectores propios (Origen: Propio).
   2) El nombre del autor es tocable y abre su perfil público.
   3) En «Nuevo conector» aclara qué tipo necesita enlace y cuál no (los de código no lo piden).
   5) Botón 📦 en Conectores para importar un paquete .zip (manifest.json + app.html) o un .json de complemento:
      queda guardado en Mis conectores, APAGADO; al encenderlo, CodeIDE pide los permisos como siempre.
   4) Si al guardar un conector el navegador se queda sin espacio, avisa con un cartel rojo que no se quita solo
      (antes el aviso rojo se tapaba con «Conector guardado» y parecía que sí se había guardado).
   Para quitarlo: borra su <script> del IDE. */
(function(){
'use strict';
function txt(e){return (e&&e.textContent||'').trim();}
function aviso(m){try{(window.toast||function(){})(m,'var(--ylw)');}catch(e){}}
function origen(sh){
  var o='';
  sh.querySelectorAll('.np-row').forEach(function(r){var s=r.querySelector('span');if(s&&txt(s)==='Origen')o=txt(r.querySelector('b'));});
  return o;
}
function buscar(sb,col,val){
  return Promise.resolve(sb.from('codeide_perfiles').select('usuario').eq(col,val).limit(2)).then(function(r){return (r&&r.data)||[];});
}
function abrirPerfil(nombre){
  var sb=window.getSupabaseClient&&window.getSupabaseClient();
  if(!sb||typeof window.cxPerfil!=='function'){aviso('El perfil no está disponible ahora');return;}
  var q=nombre.replace(/^@/,'').toLowerCase();
  buscar(sb,'usuario',q).then(function(a){return a.length?a:buscar(sb,'apodo',nombre);}).then(function(a){
    if(a.length!==1){aviso(a.length?'Hay varias personas con ese nombre':'No encontré el perfil de '+nombre);return;}
    window.cxPerfil(a[0].usuario);
  }).catch(function(){aviso('No se pudo abrir el perfil');});
}
function autor(sh){
  var el=sh.querySelector('.np-hero .np-by');if(!el)return;
  var n=txt(el).replace(/^por\s+/,'');
  if(!n||/^(Tú|anónimo|Equipo de CodeIDE)$/.test(n))return;
  el.style.textDecoration='underline';el.style.cursor='pointer';
  el.onclick=function(ev){ev.stopPropagation();abrirPerfil(n);};
}
function arreglar(sh){
  if(!sh||sh.getAttribute('data-acp')||!sh.querySelector('.np-row'))return;
  sh.setAttribute('data-acp','1');
  if(origen(sh)!=='Propio'){
    sh.querySelectorAll('details').forEach(function(d){if(/Ver el c/.test(txt(d.querySelector('summary'))))d.remove();});
    sh.querySelectorAll('.np-act button').forEach(function(b){if(txt(b)==='Editar')b.remove();});
  }
  autor(sh);
}
function mb(n){return (n/1048576).toFixed(2)+' MB';}
function sinEspacio(){
  var tot=0,arr=[];
  try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i),n=(localStorage.getItem(k)||'').length;tot+=n+k.length;arr.push([k,n]);}}catch(e){}
  arr.sort(function(a,b){return b[1]-a[1];});
  var old=document.getElementById('acp-espacio');if(old)old.remove();
  var d=document.createElement('div');d.id='acp-espacio';
  d.style.cssText='position:fixed;left:8px;right:8px;top:8px;z-index:2147483600;background:#7a1414;color:#fff;border:2px solid #ff5a55;border-radius:12px;padding:12px;font:13px/1.45 system-ui,sans-serif;';
  d.textContent='⚠ NO se guardó: el navegador se quedó sin espacio. Ahora ocupa unos '+mb(tot*2)+' de unos 10 MB. Lo más pesado: '+arr.slice(0,3).map(function(x){return x[0]+' ('+mb(x[1]*2)+')';}).join(', ')+'. Borra lo que no uses y vuelve a guardar.';
  var b=document.createElement('button');b.textContent='Cerrar';b.style.cssText='display:block;margin-top:8px;border:0;border-radius:8px;padding:6px 14px;font:700 13px system-ui;background:#fff;color:#7a1414;';
  b.onclick=function(){d.remove();};d.appendChild(b);document.body.appendChild(d);
}
var TIPOS={
  'Herramienta':'Llama a un servicio de internet. Necesita un enlace https://.',
  'Enviar proyecto':'Manda tu proyecto (.zip) a un servicio. Necesita un enlace https://.',
  'Mini-app':'Tu código HTML, sin enlaces. Elige esta si tu app es de código.',
  'Complemento':'Diseño, botón de menú o herramienta hecha con código (JSON). No pide enlace.'
};
function guiar(sh){
  if(!sh)return;
  sh.querySelectorAll('.np-opt').forEach(function(b){
    var t=txt(b.querySelector('b')),em=b.querySelector('em');
    if(em&&TIPOS[t]&&em.getAttribute('data-acp')!=='1'){em.textContent=TIPOS[t];em.setAttribute('data-acp','1');}
  });
}
function avisoEnlace(){
  var t0=window.toast;
  if(typeof t0!=='function'||t0.__acp)return;
  var w=function(m){
    var a=[].slice.call(arguments);
    if(typeof m==='string'&&m.indexOf('No hay espacio para guardar')===0){try{sinEspacio();}catch(e){}}
    if(typeof m==='string'&&m.indexOf('La dirección debe empezar con https://')===0)
      a[0]=m+' Si tu app es de código, vuelve atrás y elige «Mini-app» o «Complemento»: no piden enlace.';
    return t0.apply(this,a);
  };
  w.__acp=1;window.toast=w;
}
/* ── Importar paquetes (.zip) ── */
var PERMS=['toast','storage','editor.read','editor.write','theme','ai','net','notify','clipboard','clipboard.read','link','file.read','file.write'];
var CATS={juegos:'juegos','sitios web':'sitios',sitios:'sitios',apps:'apps',app:'apps',herramientas:'herr',herramienta:'herr',herr:'herr','diseños':'dis',disenos:'dis',dis:'dis',otros:'otros',otro:'otros'};
function cut(s,n){return String(s==null?'':s).trim().slice(0,n);}
function tamOK(f,max){var t=f&&f._data&&f._data.uncompressedSize;return !(t>max);}
function leerPaquete(file){
  if(!window.JSZip)return Promise.reject(new Error('No cargó la herramienta para abrir .zip. Revisa tu conexión y recarga.'));
  if(file.size>2097152)return Promise.reject(new Error('El paquete pesa más de 2 MB.'));
  return JSZip.loadAsync(file).then(function(z){
    var m=z.file('manifest.json');if(!m)throw new Error('El paquete no tiene manifest.json');
    return m.async('string').then(function(t){
      var man;try{man=JSON.parse(t);}catch(e){throw new Error('manifest.json no es un JSON válido');}
      if(!man||typeof man!=='object')throw new Error('manifest.json está vacío');
      var arch=cut(man.archivo||'app.html',60),f=z.file(arch);
      if(!f)throw new Error('Falta el archivo «'+arch+'» dentro del paquete');
      if(!tamOK(f,300000))throw new Error('«'+arch+'» es demasiado grande (máx. 300 KB)');
      var lg=cut(man.logo||'logo.png',60),fl=z.file(lg);
      if(fl&&!tamOK(fl,150000))fl=null;
      return Promise.all([f.async('string'),fl?fl.async('base64'):null]).then(function(r){
        var logo='',ext=(lg.split('.').pop()||'').toLowerCase(),mime={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif'}[ext];
        if(r[1]&&mime)logo='data:'+mime+';base64,'+r[1];
        return {man:man,html:r[0],logo:logo};
      });
    });
  });
}
function leerJson(file){
  return file.text().then(function(t){
    var j;try{j=JSON.parse(t);}catch(e){throw new Error('El archivo no es un JSON válido');}
    if(!j||j.cide_mod!==1)throw new Error('Ese JSON no es un complemento (le falta "cide_mod":1)');
    return {raw:t,man:{nombre:j.name,version:j.ver,descripcion:j.desc,autor:j.author,tipo:'complemento'},html:'',logo:''};
  });
}
function crear(p){
  var api=window.CNAPI;if(!api)throw new Error('El sistema de conectores todavía no está listo');
  var man=p.man,nombre=cut(man.nombre,40);if(!nombre)throw new Error('El manifest no trae «nombre»');
  var ver=cut(man.version||'1.0',12)||'1.0',tipo=(p.raw||man.tipo!=='miniapp')?'mod':'html',html=p.raw||p.html;
  if(tipo==='mod'&&!p.raw){
    var perms=(Array.isArray(man.permisos)?man.permisos:[]).filter(function(x){return PERMS.indexOf(x)>=0;}),icon=cut(man.icono,4);
    if(/[<>&"']/.test(icon))icon='';
    html=JSON.stringify({cide_mod:1,name:nombre,type:man.modo==='tool'?'tool':'menu',icon:icon||'🧩',label:cut(man.etiqueta||nombre,16),author:cut(man.autor,40)||'Yo',ver:ver,desc:cut(man.descripcion,240),perms:perms,view:man.vista==='panel'?'panel':'full',html:html});
  }
  if(!String(html).trim())throw new Error('El paquete no trae código');
  if(html.length>(api.max||300000))throw new Error('El contenido es muy grande (máx. 300 KB)');
  var pkg=cut(man.id||nombre,40).toLowerCase().replace(/[^a-z0-9_-]+/g,'-'),lista=api.get(),ex=null;
  lista.forEach(function(c){if(c&&c.pkgId===pkg)ex=c;});
  if(ex&&ex.pkgVer===ver)throw new Error('«'+nombre+'» versión '+ver+' ya está instalado.');
  if(ex&&api.on&&api.on(ex))throw new Error('«'+nombre+'» está encendido. Apágalo y vuelve a importar para actualizarlo.');
  var u=null;try{u=api.user&&api.user();}catch(e){}
  var rec={cat:CATS[cut(man.categoria,20).toLowerCase()]||'',ads:0,id:ex?ex.id:'conn_'+Date.now(),kind:tipo,name:nombre,desc:cut(man.descripcion,500),url:'',logo:p.logo||(ex&&ex.logo)||'',requiresAuth:false,communityId:null,html:html,shots:[],authorName:cut(man.autor,40)||(u&&u.displayName)||'',created:ex?ex.created:Date.now(),enabled:false,pkgId:pkg,pkgVer:ver};
  if(ex){
    if(ex.modId&&ex.html!==html){try{if(api.mod)api.mod('remove',ex);}catch(e){}}
    rec.lastUsed=ex.lastUsed;lista[lista.indexOf(ex)]=rec;
  }else lista.push(rec);
  api.save(lista);
  var guardado='';try{guardado=localStorage.getItem('cide_connectors_v1')||'';}catch(e){}
  if(guardado.indexOf('"pkgId":"'+pkg+'"')<0)throw new Error('No se pudo guardar: el navegador se quedó sin espacio.');
  return {rec:rec,actualizado:!!ex};
}
function importar(f){
  var esZip=/\.zip$/i.test(f.name)||/zip/.test(f.type);
  (esZip?leerPaquete(f):leerJson(f)).then(function(p){
    var r=crear(p);
    aviso((r.actualizado?'Actualizado: ':'Instalado: ')+r.rec.name+' v'+r.rec.pkgVer+' (apagado). Enciéndelo en Mis conectores.','var(--grn)');
    var tab=document.querySelector('#np .np-tab');if(tab)tab.click();
  }).catch(function(e){aviso('No se pudo importar: '+(e&&e.message||e),'var(--red)');});
}
function elegir(){
  var inp=document.createElement('input');inp.type='file';inp.accept='.zip,.json,application/zip,application/x-zip-compressed,application/json';
  inp.onchange=function(){var f=inp.files&&inp.files[0];if(f)importar(f);};inp.click();
}
function botonImportar(){
  var hd=document.querySelector('#np .np-hd');
  if(!hd||hd.getAttribute('data-acp-imp'))return;
  hd.setAttribute('data-acp-imp','1');
  var b=document.createElement('button');b.className='np-ib';b.title='Importar paquete';b.setAttribute('aria-label','Importar paquete');b.textContent='📦';b.onclick=elegir;
  hd.insertBefore(b,hd.querySelector('.np-cta'));
}
window.__acpTest={crear:crear,leerPaquete:leerPaquete};
function iniciar(){
  new MutationObserver(botonImportar).observe(document.body,{childList:true});
  avisoEnlace();window.addEventListener('load',avisoEnlace);
  new MutationObserver(function(ms){
    ms.forEach(function(m){m.addedNodes.forEach(function(nd){
      if(nd.nodeType===1&&nd.classList&&nd.classList.contains('np-ov'))setTimeout(function(){
        var sh=nd.querySelector('.np-sh');arreglar(sh);guiar(sh);
        if(sh)new MutationObserver(function(){guiar(sh);}).observe(sh,{childList:true});
      },0);
    });});
  }).observe(document.body,{childList:true});
}
if(document.body)iniciar();else document.addEventListener('DOMContentLoaded',iniciar);
})();
