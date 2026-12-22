/* PARCHE DE CONECTORES (provisional). Cambia la ficha de un conector sin tocar mods-panel.js:
   1) «Ver el código» y «Editar» solo salen en conectores propios (Origen: Propio).
   2) El nombre del autor es tocable y abre su perfil público.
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
function iniciar(){
  new MutationObserver(function(ms){
    ms.forEach(function(m){m.addedNodes.forEach(function(nd){
      if(nd.nodeType===1&&nd.classList&&nd.classList.contains('np-ov'))setTimeout(function(){arreglar(nd.querySelector('.np-sh'));},0);
    });});
  }).observe(document.body,{childList:true});
}
if(document.body)iniciar();else document.addEventListener('DOMContentLoaded',iniciar);
})();
