/* PARCHE DE CONECTORES (provisional). Cambia la ficha de un conector sin tocar mods-panel.js:
   1) «Ver el código» y «Editar» solo salen en conectores propios (Origen: Propio).
   2) El nombre del autor es tocable y abre su perfil público.
   3) En «Nuevo conector» aclara qué tipo necesita enlace y cuál no (los de código no lo piden).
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
function iniciar(){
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
