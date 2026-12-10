/* ══ MÓDULO: motores de búsqueda elegibles ══
   El usuario elige su motor (Google, DuckDuckGo, Bing…) o agrega uno propio.
   Funciona sin internet: solo guarda la elección y arma la dirección.

   API:
     motores.lista()               → todos los motores (base + propios)
     motores.actual()              → el motor elegido
     motores.elegir(id)            → cambia el motor
     motores.agregar(nombre,url)   → motor propio; la url debe ser https y llevar %s
     motores.quitar(id)            → quita un motor propio
     motores.urlDe(texto)          → dirección lista para abrir (búsqueda o sitio)
*/
(function(){
  var KEY_ACTUAL='cide_motor_v1', KEY_PROPIOS='cide_motores_propios_v1';

  var BASE=[
    {id:'google',    nombre:'Google',      url:'https://www.google.com/search?q=%s'},
    {id:'duckduckgo',nombre:'DuckDuckGo',  url:'https://duckduckgo.com/?q=%s'},
    {id:'bing',      nombre:'Bing',        url:'https://www.bing.com/search?q=%s'},
    {id:'brave',     nombre:'Brave',       url:'https://search.brave.com/search?q=%s'},
    {id:'ecosia',    nombre:'Ecosia',      url:'https://www.ecosia.org/search?q=%s'},
    {id:'startpage', nombre:'Startpage',   url:'https://www.startpage.com/do/search?q=%s'},
    {id:'yahoo',     nombre:'Yahoo',       url:'https://search.yahoo.com/search?p=%s'},
    {id:'wikipedia', nombre:'Wikipedia',   url:'https://es.wikipedia.org/w/index.php?search=%s'},
    {id:'youtube',   nombre:'YouTube',     url:'https://www.youtube.com/results?search_query=%s'}
  ];

  function leer(k,def){ try{ var v=localStorage.getItem(k); return v==null?def:JSON.parse(v); }catch(e){ return def; } }
  function guardar(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); return true; }catch(e){ return false; } }

  function propios(){ var p=leer(KEY_PROPIOS,[]); return Array.isArray(p)?p:[]; }
  function lista(){ return BASE.concat(propios().map(function(m){ return {id:m.id,nombre:m.nombre,url:m.url,propio:true}; })); }
  function porId(id){ return lista().filter(function(m){ return m.id===id; })[0]; }
  function actual(){ return porId(leer(KEY_ACTUAL,'google'))||BASE[0]; }

  function elegir(id){
    if(!porId(id))return false;
    return guardar(KEY_ACTUAL,id);
  }

  function urlValida(u){
    if(typeof u!=='string'||u.indexOf('%s')<0)return false;
    try{ var x=new URL(u.replace('%s','prueba')); return x.protocol==='https:'; }catch(e){ return false; }
  }

  function agregar(nombre,url){
    nombre=String(nombre||'').trim().slice(0,40);
    url=String(url||'').trim();
    if(!nombre)return {ok:false,error:'Falta el nombre.'};
    if(!urlValida(url))return {ok:false,error:'La dirección debe empezar con https:// y llevar %s donde va lo que se busca.'};
    var id='propio-'+Date.now().toString(36);
    var p=propios(); p.push({id:id,nombre:nombre,url:url});
    if(!guardar(KEY_PROPIOS,p))return {ok:false,error:'No se pudo guardar (almacenamiento lleno).'};
    return {ok:true,id:id};
  }

  function quitar(id){
    var p=propios(), n=p.filter(function(m){ return m.id!==id; });
    if(n.length===p.length)return false;
    guardar(KEY_PROPIOS,n);
    if(leer(KEY_ACTUAL,'google')===id)guardar(KEY_ACTUAL,'google');
    return true;
  }

  // Si el texto parece un sitio (ejemplo.com, https://…) devuelve esa dirección;
  // si no, arma la búsqueda con el motor elegido.
  function urlDe(texto){
    var t=String(texto||'').trim();
    if(!t)return '';
    if(/^https?:\/\/\S+$/i.test(t))return t;
    if(/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(t)&&t.indexOf(' ')<0)return 'https://'+t;
    return actual().url.replace('%s',encodeURIComponent(t));
  }

  var api={lista:lista,actual:actual,elegir:elegir,agregar:agregar,quitar:quitar,urlDe:urlDe};
  if(window.CodeIDE&&window.CodeIDE.registrar)window.CodeIDE.registrar('motores',api);
  else window.CodeIDEMotores=api;
})();
