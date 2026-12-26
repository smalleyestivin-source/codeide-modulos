/* ═ MODO PRUEBA DEL AUTOCOMPLETADO ═ Se carga en lugar del puente. Para quitarlo: borra su <script> del IDE. */
(function(){
var AC=window.__AC={errs:[],chk:{},listo:false,last:null};
AC.emit=function(){if(AC.ui)AC.ui();};
AC.set=function(id,txt,st,det){AC.chk[id]={txt:txt,st:st,det:det||''};AC.emit();};
AC.fail=function(que,donde,pistas){var k=que+'|'+donde,e=AC.errs.filter(function(x){return x.k===k;})[0];if(e){e.n++;e.t=new Date();}else AC.errs.push({k:k,que:que,donde:donde,pistas:pistas||[],t:new Date(),n:1});AC.emit();};
window.addEventListener('error',function(e){var m=String(e.message||'')+' '+String(e.filename||'');if(/autocomp|AutoComp|suggest|getSuggestions|updateBar|showAC/i.test(m))AC.fail('Error de código: '+e.message,(e.filename||'?')+' línea '+e.lineno,[]);});
var f0=window.fetch;
window.fetch=function(u){
  var url=String((u&&u.url)||u);
  if(url.indexOf('datos.json')<0)return f0.apply(this,arguments);
  var t0=performance.now();AC.set('datos','Descargando datos…','wait',url);
  return f0.apply(this,arguments).then(function(r){
    var ms=Math.round(performance.now()-t0);
    if(r.ok)AC.set('datos','Datos descargados','ok','HTTP '+r.status+' · '+ms+' ms');
    else{AC.set('datos','Los datos NO se descargaron','bad','HTTP '+r.status+' · '+url);
      AC.fail('El servidor respondió con error HTTP '+r.status,url,[r.status===404?'No se encontró el archivo o la carpeta: datos.json en el repositorio codeide-terminal, rama main.':'raw.githubusercontent.com devolvió un error o un límite.']);}
    return r;
  },function(e){
    AC.set('datos','Los datos NO se descargaron','bad',url);
    AC.fail('No se pudo conectar con el servidor de datos ('+e.message+')',url,[navigator.onLine?'Hay red, pero la petición fue bloqueada (CORS, VPN o bloqueador).':'El dispositivo está sin internet.','Servidor: raw.githubusercontent.com']);
    throw e;});
};
AC.cache=function(cb){
  try{var r=indexedDB.open('autocomp_datos',1);
    r.onupgradeneeded=function(){r.result.createObjectStore('f');};
    r.onsuccess=function(){try{var q=r.result.transaction('f').objectStore('f').get('datos_v6');q.onsuccess=function(){cb(q.result||null);};q.onerror=function(){cb(null);};}catch(e){cb(null);}};
    r.onerror=function(){AC.fail('IndexedDB bloqueado',String(r.error),['Modo privado o permisos del navegador.']);cb(null);};
  }catch(e){AC.fail('IndexedDB no disponible',e.message,[]);cb(null);}
};
})();
(function(){
var AC=window.__AC;if(!AC)return;
AC.init=function(modo){
  if(!window.AutoComp)return;
  AC.set('datos','Cargando datos…','wait','');
  var oc=window.confirm;if(modo==='cache')window.confirm=function(){return false;};
  AutoComp.init({confirm:modo==='cache'}).then(function(s){
    window.confirm=oc;
    if(!s.datos){AC.set('datos','El motor quedó SIN DATOS','bad',s.origen);AC.fail('El motor quedó sin datos: '+s.origen,'AutoComp.status()',[/descargar/.test(s.origen)?'Mira la falla de descarga: ahí está el motivo.':'Falló al leer la copia guardada; recarga e intenta de nuevo.']);}
    else{AC.set('datos','Datos listos ('+s.origen+')','ok',s.lenguajes+' lenguajes');AC.listo=true;if(!s.lenguajes)AC.fail('Los datos no traen lenguajes','datos.json',['Archivo vacío o con otro formato.']);}
    AC.emit();
  },function(e){window.confirm=oc;AC.fail('Falló el arranque del motor: '+e,'AutoComp.init',[]);});
};
AC.boot=function(){
  AC.set('red','Conexión a internet',navigator.onLine?'ok':'bad',navigator.onLine?'En línea':'Sin internet');
  if(!navigator.onLine)AC.fail('El dispositivo dice que no tiene internet','navigator.onLine',[]);
  if(!window.AutoComp){AC.set('motor','El motor NO cargó','bad','cdn.jsdelivr.net/gh/smalleyestivin-source/autocompletado@main/autocompletado-motor.js');AC.fail('No cargó autocompletado-motor.js','cdn.jsdelivr.net · repositorio smalleyestivin-source/autocompletado · rama main',[navigator.onLine?'jsDelivr bloqueado, o el archivo o la carpeta no existe.':'Sin internet.']);return;}
  AC.set('motor','Motor cargado','ok','autocompletado-motor.js');
  AC.cache(function(c){
    var viejo=c&&(Date.now()-c.t)>7*864e5;
    AC.set('guardado',c?'Hay datos guardados en el dispositivo'+(viejo?' (de hace más de 7 días)':''):'Todavía no hay datos guardados',c&&!viejo?'ok':'wait','');
    if(c&&!viejo)AC.init('bajar');else AC.ask(!!c);
  });
};
AC.sync=function(){try{
  var F=window.__ideFiles,id=window.__ideActiveId,ED=document.getElementById('ed');
  if(!window.AutoComp||!F||!ED)return;
  var ai=0,arr=F.map(function(f,i){if(f.id===id)ai=i;return{name:f.name||'',text:f.id===id?ED.value:(f.content||'')};});
  AutoComp.setFiles(arr,ai);
}catch(e){if(!AC.se){AC.se=1;AC.fail('No se pudo pasar la lista de archivos al motor: '+e.message,'AutoComp.setFiles',[]);}}};
setInterval(AC.sync,3000);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',AC.boot);else AC.boot();
})();
/* ═ EN VIVO: qué recibe y qué devuelve el motor cada vez que escribes ═ */
(function(){
var AC=window.__AC;if(!AC)return;
var tm=null;
function lenguaje(){
  try{ var f=(typeof getActive==='function')?getActive():null; return (f&&f.lang)||'JS'; }catch(e){ return 'JS'; }
}
function medir(){
  var E=document.getElementById('ed'); if(!E) return;
  var txt=E.value, pos=E.selectionStart, L=lenguaje();
  var n=0, prim=[], err=null;
  try{
    if(window.AutoComp){
      var r=AutoComp.suggestSync(txt,pos,L);
      n=r.length; prim=r.slice(0,3).map(function(x){return x.w;});
    } else err='AutoComp no existe en la página';
  }catch(e){ err=e.message; }
  var bar=document.getElementById('pred-bar'), casillas=0;
  for(var i=0;i<21;i++){ var s=document.getElementById('pb'+i); if(s&&s.dataset&&s.dataset.word) casillas++; }
  var fl=document.getElementById('autocomplete');
  AC.last={t:new Date(), texto:txt.slice(Math.max(0,pos-30),pos), lang:L, n:n, prim:prim, err:err,
    barShow:!!(bar&&bar.classList.contains('show')), casillas:casillas, flotante:!!(fl&&fl.classList.contains('on'))};
  if(err) AC.fail('Falló la consulta al motor: '+err,'AutoComp.suggestSync',['Mira el texto y el lenguaje de la consulta en el panel.']);
  AC.emit();
}
function programar(){ clearTimeout(tm); tm=setTimeout(medir,150); }
document.addEventListener('input',programar,true);
document.addEventListener('keyup',programar,true);
document.addEventListener('click',programar,true);
})();
(function(){
var AC=window.__AC;if(!AC)return;
function el(t,s,x){var e=document.createElement(t);if(s)e.style.cssText=s;if(x!=null)e.textContent=x;return e;}
function mk(){
  if(document.getElementById('ac-fab'))return;
  var fab=el('button','position:fixed;left:8px;bottom:150px;z-index:99998;border:0;border-radius:20px;padding:8px 12px;font:700 12px system-ui;color:#fff;background:#b45309;','🧪 AC');fab.id='ac-fab';
  var pan=el('div','display:none;position:fixed;left:0;right:0;bottom:0;max-height:70vh;overflow:auto;z-index:99999;background:#10101a;color:#e8e8f4;border-top:2px solid #7c6aff;padding:12px;font:13px/1.4 system-ui;');pan.id='ac-panel';
  var sp=el('div','display:none;position:fixed;top:0;left:0;right:0;z-index:99997;background:#b91c1c;color:#fff;padding:8px 12px;font:700 13px system-ui;text-align:center;');sp.id='ac-strip';
  document.body.append(fab,pan,sp);
  fab.onclick=sp.onclick=function(){pan.style.display=pan.style.display==='none'?'block':'none';};
  AC.ui=function(){draw(fab,pan,sp);};AC.ui();
}
function draw(fab,pan,sp){
  var n=AC.errs.length, L=AC.last;
  fab.style.background=n?'#dc2626':AC.listo?'#059669':'#b45309';
  fab.textContent='🧪 AC '+(n?'✖'+n:AC.listo?'✔':'…')+(L?' · '+L.n:'');
  sp.style.display=n?'block':'none';sp.textContent='⚠ '+n+' falla'+(n>1?'s':'')+' del autocompletado — toca para ver';
  pan.innerHTML='';
  pan.append(el('div','font-weight:700;margin-bottom:6px;','Modo de prueba del autocompletado'));
  if(L){
    var box=el('div','background:#17172a;border-radius:10px;padding:8px;margin:6px 0;');
    box.append(el('div','font-weight:700;margin-bottom:4px;','Última consulta · '+L.t.toLocaleTimeString()));
    box.append(el('div','font-size:12px;','Texto antes del cursor: «'+L.texto+'» · lenguaje: '+L.lang));
    box.append(el('div','font-size:12px;','El motor devolvió: '+L.n+(L.prim.length?' → '+L.prim.join(', '):' (ninguna)')));
    box.append(el('div','font-size:12px;','Barra visible: '+(L.barShow?'sí':'no')+' · casillas con palabra: '+L.casillas));
    box.append(el('div','font-size:12px;','Ventana flotante abierta: '+(L.flotante?'sí':'no')));
    if(L.err) box.append(el('div','font-size:12px;color:#ff9a97;','Error: '+L.err));
    pan.append(box);
  }
  Object.keys(AC.chk).forEach(function(k){var c=AC.chk[k],r=el('div','padding:4px 0;border-bottom:1px solid #222;');
    r.append(el('span','display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:8px;background:'+(c.st==='ok'?'#34d399':c.st==='bad'?'#ef4444':'#fbbf24')),el('span','',c.txt));
    if(c.det)r.append(el('div','color:#8a92b8;font-size:11px;margin-left:18px;word-break:break-all;',c.det));pan.append(r);});
  AC.errs.forEach(function(e){var b=el('div','background:#3a1010;border:2px solid #ef4444;border-radius:10px;padding:8px;margin:8px 0;color:#ffd2d0;');
    b.append(el('div','font-weight:700;color:#fff;','✖ '+e.que+(e.n>1?' (x'+e.n+')':'')),el('div','font-size:11px;color:#ff9a97;',e.t.toLocaleTimeString()+' · '+e.donde));
    e.pistas.forEach(function(p){b.append(el('div','font-size:12px;margin-top:3px;','• '+p));});pan.append(b);});
  var row=el('div','display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;');
  [['Copiar informe',AC.copy],['Recargar y reintentar',function(){location.reload();}],['Borrar fallas',function(){AC.errs=[];AC.emit();}],['Cerrar',function(){pan.style.display='none';}]].forEach(function(b){var x=el('button','border:0;border-radius:8px;padding:8px 12px;background:#23233a;color:#fff;font:inherit;',b[0]);x.onclick=b[1];row.append(x);});
  pan.append(row);
}
if(document.body)mk();else document.addEventListener('DOMContentLoaded',mk);
})();
(function(){
var AC=window.__AC;if(!AC)return;
AC.copy=function(){
  var t='Informe del autocompletado\n'+new Date().toISOString()+'\n'+navigator.userAgent+'\n\n'+Object.keys(AC.chk).map(function(k){var c=AC.chk[k];return c.st.toUpperCase()+' · '+c.txt+' · '+c.det;}).join('\n')+'\n\nÚLTIMA CONSULTA:\n'+(AC.last?('texto: «'+AC.last.texto+'» · lenguaje: '+AC.last.lang+' · devolvió: '+AC.last.n+' · barra visible: '+AC.last.barShow+' · casillas: '+AC.last.casillas+' · flotante: '+AC.last.flotante):'ninguna')+'\n\nFALLAS:\n'+(AC.errs.length?AC.errs.map(function(e){return '- '+e.que+' ['+e.donde+'] x'+e.n+'\n  '+e.pistas.join('\n  ');}).join('\n'):'ninguna');
  (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){AC.set('copia','Informe copiado','ok','');},function(){prompt('Copia este informe:',t);});
};
AC.ask=function(viejo){
  var o=document.getElementById('ac-ask');if(o)o.remove();
  var b=document.createElement('div');b.id='ac-ask';
  b.style.cssText='position:fixed;left:8px;right:8px;top:44px;z-index:99999;background:#14141f;border:2px solid #7c6aff;color:#e8e8f4;border-radius:12px;padding:12px;font:13px/1.4 system-ui;';
  b.textContent=(viejo?'Tus datos de autocompletado tienen más de 7 días. ¿Actualizarlos? ':'Para sugerir palabras de 180 lenguajes hay que descargar datos y guardarlos en tu dispositivo. ')+'(1,4 MB)';
  var r=document.createElement('div');r.style.cssText='display:flex;gap:8px;margin-top:8px;';
  [['Descargar',function(){b.remove();AC.init('bajar');}],['Ahora no',function(){b.remove();
    if(viejo)AC.init('cache');else AC.set('guardado','Elegiste no descargar los datos por ahora','wait','Recarga la página cuando quieras que te lo vuelva a preguntar');}]].forEach(function(x){
    var k=document.createElement('button');k.textContent=x[0];
    k.style.cssText='border:0;border-radius:8px;padding:8px 14px;font:700 13px system-ui;color:#fff;background:'+(x[0]==='Descargar'?'#7c6aff':'#23233a');k.onclick=x[1];r.append(k);});
  b.append(r);
  if(document.body)document.body.append(b);else document.addEventListener('DOMContentLoaded',function(){document.body.append(b);});
};
})();
