/* CodeIDE Mods — sistema de mods aislado. Se carga solo cuando hace falta. */
(function(){var M=window.CMOD=window.CMOD||{};
M.PERMS={toast:'Mostrar avisos',storage:'Guardar sus propios datos en este dispositivo','editor.read':'Leer el texto que seleccionas','editor.write':'Insertar texto en tu editor',theme:'Cambiar los colores de la app',ai:'Usar tu IA local',net:'Conectarse a internet (solo a los sitios que declara)'};
M.TYPES={theme:'Diseño',menu:'Menú',tool:'Herramienta',ai:'IA local'};
var VARS=['--bg0','--bg1','--bg2','--bg3','--bg4','--bd','--bd2','--acc','--acc2','--grn','--red','--ylw','--cyn','--t1','--t2','--t3','--t4','--kw','--str','--num','--fn','--cmt','--tag','--prop','--at'];
var OKP='color background background-color background-image border border-color border-width border-style border-radius border-top border-bottom border-left border-right box-shadow text-shadow outline outline-color opacity font-family font-weight letter-spacing text-transform fill stroke transition'.split(' ');
M.themeClean=function(o){var r={};if(!o||typeof o!=='object')return r;
 VARS.forEach(function(k){var v=o[k];if(typeof v!=='string')return;v=v.trim();
  if(/^#[0-9a-f]{3,8}$/i.test(v)||/^(rgb|hsl)a?\(\s*[\d.%\s,\/-]{3,40}\)$/i.test(v))r[k]=v;});
 return r;};
M.cssClean=function(src){
 var css=String(src||'').slice(0,30000).replace(/\/\*[\s\S]*?\*\//g,'');
 if(!css.trim())return {css:'',dropped:0};
 if(/@import|@font-face|@charset|@namespace|expression\s*\(|behavio|binding|javascript:|\\|</i.test(css))return {css:'',dropped:0,err:'El estilo usa algo no permitido (@import, scripts o caracteres de escape)'};
 var dropped=0,count=0;
 function decls(b){var out=[];b.split(';').forEach(function(d){var i=d.indexOf(':');if(i<1)return;
  var p=d.slice(0,i).trim().toLowerCase(),v=d.slice(i+1).trim();
  if(OKP.indexOf(p)<0||!v||v.length>200||/url\s*\(|image-set|attr\s*\(|element\s*\(|paint\s*\(|cross-fade/i.test(v)){dropped++;return;}
  if((p==='color'||p==='fill'||p==='stroke')&&/transparent|,\s*0(\.\d*)?\s*\)/i.test(v)){dropped++;return;}
  if(p==='opacity'&&!(parseFloat(v)>=.5)){dropped++;return;}
  out.push(p+':'+v);});return out.join(';');}
 function rules(s,depth){var i=0,res='';
  while(i<s.length){var o=s.indexOf('{',i);if(o<0)break;var sel=s.slice(i,o).trim(),d=1,j=o+1;
   while(j<s.length&&d>0){var c=s[j];if(c==='{')d++;else if(c==='}')d--;j++;}
   var body=s.slice(o+1,d>0?s.length:j-1);i=j;
   if(++count>400){dropped++;break;}
   if(sel[0]==='@'){if(depth===0&&/^@media[\w\s:(),.\-]{1,120}$/i.test(sel)){var inner=rules(body,1);if(inner)res+=sel+'{'+inner+'}';}else dropped++;continue;}
   var ok=sel.split(',').map(function(x){return x.trim();}).filter(function(x){return x&&x.length<=120&&/^[\w\s.#:\[\]="'*>+~()\-]+$/.test(x)&&!/cmod|connectorsmodal|cn-detail|connedit|::?(-|backdrop)/i.test(x);});
   var dd=decls(body);if(!ok.length||!dd){dropped++;continue;}
   res+=ok.join(',')+'{'+dd+'}';}
  return res;}
 return {css:rules(css,0),dropped:dropped};};
})();

(function(){var M=window.CMOD;
function icon(i){if(typeof i!=='string')return null;i=i.trim();
 if(/^<svg[\s>]/i.test(i)&&i.length<=20000){try{return {k:'svg',v:'data:image/svg+xml;base64,'+btoa(String.fromCharCode.apply(null,new TextEncoder().encode(i)))};}catch(e){return null;}}
 if(i&&i.length<=4&&!/[<>&"']/.test(i))return {k:'txt',v:i};return null;}
M.iconHtml=function(ic){if(ic&&ic.k==='svg'&&/^data:image\/svg\+xml;base64,[A-Za-z0-9+\/=]+$/.test(ic.v))return '<img alt="" src="'+ic.v+'" style="width:100%;height:100%;object-fit:contain">';
 if(ic&&ic.k==='txt')return String(ic.v).replace(/[<>&"']/g,'');return '🧩';};
M.parse=function(t){var o,w=[];
 try{o=typeof t==='string'?JSON.parse(t):t;}catch(e){return {ok:0,err:'No es un JSON válido'};}
 if(!o||typeof o!=='object'||o.cide_mod!==1)return {ok:0,err:'Falta "cide_mod":1 (no es un mod de CodeIDE)'};
 var name=String(o.name||'').trim().slice(0,40);if(!name)return {ok:0,err:'Falta el nombre del mod'};
 if(!M.TYPES[o.type])return {ok:0,err:'"type" debe ser theme, menu, tool o ai'};
 var type=o.type,m={cide_mod:1,name:name,type:type,desc:String(o.desc||'').slice(0,240),author:String(o.author||'').slice(0,40),ver:String(o.ver||'1.0').slice(0,12),icon:icon(o.icon),perms:[],net:[]};
 (Array.isArray(o.perms)?o.perms:[]).slice(0,12).forEach(function(p){p=String(p);var h=/^net:([a-z0-9.\-]{3,80})$/i.exec(p);
  if(h){m.net.push(h[1].toLowerCase());if(m.perms.indexOf('net')<0)m.perms.push('net');}
  else if(M.PERMS[p]&&p!=='net'){if(m.perms.indexOf(p)<0)m.perms.push(p);}else w.push('Permiso desconocido ignorado: '+p.slice(0,30));});
 if(type==='theme'){m.theme=M.themeClean(o.theme);var c=M.cssClean(o.skin);if(c.err)return {ok:0,err:c.err};m.skin=c.css;
  if(!Object.keys(m.theme).length&&!m.skin)return {ok:0,err:'El diseño no tiene colores ni estilos válidos'};if(c.dropped)w.push(c.dropped+' reglas de estilo no permitidas se descartaron');}
 if(type==='menu'||type==='tool'){var h=String(o.html||'');if(!h.trim())return {ok:0,err:'Falta el "html" del mod'};if(h.length>300000)return {ok:0,err:'El HTML supera 300 KB'};m.html=h;m.label=String(o.label||name).slice(0,16);}
 if(type==='ai'){var a=o.ai||{},en=(a.engine==='openai'||a.engine==='ollama')?a.engine:'';if(!en)return {ok:0,err:'La IA necesita engine "openai" u "ollama"'};
  var ep=String(a.endpoint||'').trim().replace(/\/+$/,'');if(!/^https:\/\/[^\s]+$/i.test(ep)&&!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/[^\s]*)?$/i.test(ep))return {ok:0,err:'El endpoint debe ser https:// o localhost'};
  m.ai={engine:en,endpoint:ep.slice(0,200),model:String(a.model||'').slice(0,80),system:String(a.system||'').slice(0,500)};}
 return {ok:1,mod:m,warn:w};};
})();

(function(){var M=window.CMOD,KEY='cide_mods_v1',root=document.documentElement;
M.all=function(){try{var a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a:[];}catch(e){return [];}};
function sv(a){try{localStorage.setItem(KEY,JSON.stringify(a));return true;}catch(e){return false;}}
M.get=function(id){return M.all().filter(function(r){return r.id===id;})[0]||null;};
M.add=function(m,o){o=o||{};var l=M.all(),r={id:'mod_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),m:m,review:o.review||'local',origin:o.origin||'importado',grants:[],on:false,t:Date.now()};l.push(r);return sv(l)?r:null;};
M.put=function(id,p){var l=M.all(),r=l.filter(function(x){return x.id===id;})[0];if(!r)return null;Object.keys(p).forEach(function(k){r[k]=p[k];});sv(l);return r;};
M.store=function(id,v){var k='cide_modstore_'+id;if(v===undefined){try{return JSON.parse(localStorage.getItem(k)||'{}')||{};}catch(e){return {};}}
 var s=JSON.stringify(v);if(s.length>200000)return false;try{localStorage.setItem(k,s);return true;}catch(e){return false;}};
var prev=null;
M.unTheme=function(){if(prev){Object.keys(prev).forEach(function(k){if(prev[k])root.style.setProperty(k,prev[k]);else root.style.removeProperty(k);});}prev=null;var s=document.getElementById('cmod-skin');if(s)s.remove();};
M.doTheme=function(r){M.unTheme();var m=r.m,v=m.theme||{};if(window.cxSafeTheme){try{v=window.cxSafeTheme(v)||v;}catch(e){}}
 prev={};Object.keys(v).forEach(function(k){prev[k]=root.style.getPropertyValue(k);root.style.setProperty(k,v[k]);});
 var c=m.skin?M.cssClean(m.skin).css:'';if(c){var s=document.createElement('style');s.id='cmod-skin';s.textContent=c;document.head.appendChild(s);}
 if(window.renderHL){try{window.renderHL();}catch(e){}}};
M.enable=function(id,on){var l=M.all(),r=l.filter(function(x){return x.id===id;})[0];if(!r)return false;
 if(on&&(r.m.type==='theme'||r.m.type==='ai')){l.forEach(function(x){if(x.m.type===r.m.type&&x.id!==id)x.on=false;});}
 r.on=!!on;sv(l);if(r.m.type==='theme'){if(on)M.doTheme(r);else M.unTheme();}return true;};
M.remove=function(id){var r=M.get(id);if(!r)return;if(r.on&&r.m.type==='theme')M.unTheme();sv(M.all().filter(function(x){return x.id!==id;}));try{localStorage.removeItem('cide_modstore_'+id);}catch(e){}};
function stable(o){if(Array.isArray(o))return '['+o.map(stable).join(',')+']';if(o&&typeof o==='object')return '{'+Object.keys(o).sort().map(function(k){return JSON.stringify(k)+':'+stable(o[k]);}).join(',')+'}';return JSON.stringify(o);}
M.hash=function(m){return crypto.subtle.digest('SHA-256',new TextEncoder().encode(stable(m))).then(function(b){return Array.from(new Uint8Array(b)).map(function(x){return ('0'+x.toString(16)).slice(-2);}).join('');});};
(function(f){if(document.readyState==='complete')f();else window.addEventListener('load',f);})(function(){setTimeout(function(){var r=M.all().filter(function(x){return x.on&&x.m.type==='theme';})[0];if(r)M.doTheme(r);},700);});
})();

(function(){var X=window.CMODX=window.CMODX||{};
function sdk(){var n=0,p={};
 addEventListener('message',function(e){var d=e.data;if(!d||typeof d!=='object')return;if(d.r&&p[d.r]){p[d.r](d);delete p[d.r];}else if(d.ev&&window.CIDE.onEvent)window.CIDE.onEvent(d.ev,d.data);});
 function call(op,a){return new Promise(function(ok,no){var id=++n;p[id]=function(d){d.err?no(new Error(d.err)):ok(d.v);};parent.postMessage({cide:1,id:id,op:op,a:a||{}},'*');setTimeout(function(){if(p[id]){delete p[id];no(new Error('sin respuesta'));}},120000);});}
 window.CIDE={call:call,toast:function(t){return call('toast',{text:t});},selection:function(){return call('editor.read');},insert:function(t){return call('editor.write',{text:t});},get:function(k){return call('store.get',{k:k});},set:function(k,v){return call('store.set',{k:k,v:v});},ai:function(m){return call('ai.chat',{messages:typeof m==='string'?[{role:'user',content:m}]:m});},theme:function(v){return call('theme.apply',{vars:v});},onEvent:null};}
X.SDK='<script>('+sdk.toString()+')();<\/script>';
X.csp=function(m,G){var h=(G.indexOf('net')>-1?(m.net||[]):[]).map(function(x){return 'https://'+x;}).join(' '),s=h?' '+h:'';
 return "default-src 'none'; script-src 'unsafe-inline'"+s+"; style-src 'unsafe-inline'"+s+"; img-src data: blob:"+s+"; media-src data: blob:; font-src data:"+s+"; connect-src "+(h||"'none'")+"; form-action 'none'; base-uri 'none'; frame-src 'none'; object-src 'none'";};
X.perm={'toast':'','store.get':'storage','store.set':'storage','editor.read':'editor.read','editor.write':'editor.write','theme.apply':'theme','ai.chat':'ai'};
X.handler=function(rec,H){var M=window.CMOD,t=[],G=rec.grants||[];
 return function(msg){return new Promise(function(ok,no){
  var op=String(msg.op||''),a=msg.a&&typeof msg.a==='object'?msg.a:{},now=Date.now();
  t=t.filter(function(x){return now-x<10000;});if(t.length>=80)return no('demasiadas llamadas');t.push(now);
  if(!X.perm.hasOwnProperty(op))return no('operación desconocida');
  var need=X.perm[op];if(need&&G.indexOf(need)<0)return no('permiso no concedido: '+need);
  var net=(rec.m.net||[]).length&&G.indexOf('net')>-1,nm='"'+rec.m.name+'" ';
  if(op==='toast'){H.toast(String(a.text||'').slice(0,120));return ok(true);}
  if(op==='store.get'){var s=M.store(rec.id);return ok(a.k==null?s:s[String(a.k).slice(0,60)]);}
  if(op==='store.set'){if(typeof a.k!=='string'||!a.k)return no('falta la clave');var s2=M.store(rec.id);s2[a.k.slice(0,60)]=a.v;return M.store(rec.id,s2)?ok(true):no('almacenamiento lleno');}
  if(op==='editor.read'){return H.ask('Leer tu selección',nm+'quiere leer el texto que seleccionaste'+(net?' y puede conectarse a internet':'')+'.').then(function(y){y?ok(String(H.read()||'').slice(0,50000)):no('el usuario dijo no');});}
  if(op==='editor.write'){var tx=String(a.text==null?'':a.text).slice(0,50000);return H.ask('Insertar en el editor',nm+'quiere insertar '+tx.length+' caracteres en tu editor.',tx).then(function(y){if(!y)return no('el usuario dijo no');ok(!!H.insert(tx));});}
  if(op==='theme.apply'){var v=M.themeClean(a.vars);if(!Object.keys(v).length)return no('sin colores válidos');return H.ask('Cambiar colores',nm+'quiere cambiar '+Object.keys(v).length+' colores de la app.').then(function(y){if(!y)return no('el usuario dijo no');H.theme(v);ok(true);});}
  var ms=(Array.isArray(a.messages)?a.messages:[]).slice(-20).map(function(x){var r=x&&x.role;return {role:r==='assistant'||r==='system'?r:'user',content:String(x&&x.content||'').slice(0,4000)};});
  if(!ms.length)return no('sin mensajes');H.ai(ms).then(ok,function(e){no(String(e&&e.message||e));});
 });};};
})();

(function(){var M=window.CMOD,X=window.CMODX,UI=window.CMODUI=window.CMODUI||{};
function E(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
M.E=E;
M.toast=function(t,c){try{if(window.toast)window.toast(t,c||'var(--cyn)');}catch(e){}};
// Los avisos de permisos viven en un Shadow DOM con colores fijos: ningún mod puede cambiarles el estilo ni esconder el texto
})();
(function(){var M=window.CMOD,X=window.CMODX,E=M.E,UI=window.CMODUI=window.CMODUI||{};
M.CSS='.o{position:fixed;inset:0;background:rgba(0,0,0,.78);display:flex;align-items:flex-end;justify-content:center;font:13px/1.5 system-ui,sans-serif;color:#e8eaf6}.b{background:#0d0d16;border:1px solid #3a3a60;border-radius:22px 22px 0 0;width:min(100%,560px);max-height:92dvh;overflow:auto;padding:18px;box-sizing:border-box}@media(min-width:768px){.o{align-items:center;padding:16px}.b{border-radius:22px}}h4{margin:0 0 6px;font-size:17px;color:#fff}.s{color:#9aa3c7;font-size:12px;margin-bottom:8px}.t{display:inline-block;background:#22223a;color:#c4c9e8;border-radius:20px;padding:2px 9px;font-size:11px;margin:0 6px 6px 0}.t.w{background:#3a2e12;color:#ffd27a}.t.g{background:#12372c;color:#6ee7b7}pre{background:#050508;color:#a99eff;border-radius:10px;padding:10px;font:11.5px/1.5 monospace;white-space:pre-wrap;word-break:break-all;max-height:220px;overflow:auto;margin:8px 0}label.p{display:flex;gap:10px;align-items:flex-start;background:#14141f;border:1px solid #2a2a44;border-radius:12px;padding:10px;margin:6px 0}input[type=checkbox]{width:20px;height:20px;accent-color:#7c6aff;flex:none;margin-top:2px}textarea,input[type=text]{width:100%;box-sizing:border-box;background:#14141f;color:#e8eaf6;border:1px solid #2a2a44;border-radius:12px;padding:10px;font:12px monospace}textarea{min-height:140px}.r{display:flex;gap:8px;margin-top:14px}button{flex:1;border:0;border-radius:12px;padding:12px;font:700 13px system-ui,sans-serif;cursor:pointer;background:#2a2a44;color:#e8eaf6}button.y{background:#7c6aff;color:#fff}.e{color:#ff8f8f;margin:8px 0}.m{background:#14141f;border-radius:12px;padding:8px 10px;margin:6px 0;white-space:pre-wrap;word-break:break-word}.m.u{background:#2a2450}.f{position:fixed;inset:0;background:#0a0a10;display:flex;flex-direction:column;font:13px system-ui,sans-serif;color:#e8eaf6}.bar{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #2a2a44}.bar b{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bar button{flex:none;padding:8px 14px}iframe{flex:1;border:0;width:100%;background:#fff}';
})();
(function(){var M=window.CMOD,X=window.CMODX,E=M.E,UI=window.CMODUI=window.CMODUI||{};
M.sheet=function(build,onClose){var host=document.createElement('div');host.style.cssText='all:initial;position:fixed;inset:0;z-index:2147483000';
 var sh=host.attachShadow({mode:'closed'}),st=document.createElement('style');st.textContent=M.CSS;sh.appendChild(st);
 var o=E('div','o'),b=E('div','b'),closed=false;o.appendChild(b);sh.appendChild(o);
 function close(){if(closed)return;closed=true;host.remove();if(onClose)onClose();}
 o.addEventListener('click',function(e){if(e.target===o)close();});document.body.appendChild(host);build(b,close,sh);return close;};
M.ask=function(title,msg,detail,ok){return new Promise(function(res){var d=false;function fin(v){if(!d){d=true;res(v);}}
 M.sheet(function(b,close){b.appendChild(E('h4','',title));b.appendChild(E('div','s',msg));if(detail)b.appendChild(E('pre','',String(detail).slice(0,1500)));
  var r=E('div','r'),n=E('button','','No'),y=E('button','y',ok||'Permitir');
  n.onclick=function(){fin(false);close();};y.onclick=function(){fin(true);close();};r.appendChild(n);r.appendChild(y);b.appendChild(r);},function(){fin(false);});});};
})();
(function(){var M=window.CMOD,X=window.CMODX,E=M.E,UI=window.CMODUI=window.CMODUI||{};
M.chat=function(ms){var r=M.all().filter(function(x){return x.on&&x.m.type==='ai';})[0];if(!r)return Promise.reject(new Error('No hay una IA local activada'));
 var a=r.m.ai,sys=a.system?[{role:'system',content:a.system}].concat(ms):ms,url,ol=a.engine==='ollama';
 url=a.endpoint+(ol?'/api/chat':(/\/v1$/.test(a.endpoint)?'/chat/completions':'/v1/chat/completions'));
 var init={method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:a.model,messages:sys,stream:false})};
 if(typeof window.timeoutSignal==='function')init.signal=window.timeoutSignal(120000);
 return fetch(url,init).then(function(x){if(!x.ok)throw new Error('La IA respondió HTTP '+x.status);return x.json();}).then(function(j){
  var t=ol?(j&&j.message&&j.message.content):(j&&j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content);
  if(typeof t!=='string')throw new Error('Respuesta inesperada de la IA');return t.slice(0,50000);},function(e){
  if(/Failed to fetch|NetworkError|Load failed/i.test(e.message||''))throw new Error('No pude conectar con tu IA en '+a.endpoint+'. Revisa que esté encendida'+(ol?' y que Ollama permita este origen (OLLAMA_ORIGINS=*)':'')+'.');throw e;});};
M.host={toast:function(t){M.toast(t);},ask:function(t,m,d){return M.ask(t,m,d);},ai:function(ms){return M.chat(ms);},
 read:function(){var e=document.getElementById('ed');return e?e.value.slice(e.selectionStart,e.selectionEnd):'';},
 insert:function(t){var e=document.getElementById('ed'),f=typeof getActive==='function'?getActive():null;
  if(!e||!f||f.lang==='IMG'){M.toast('Abre un archivo de texto primero','var(--ylw)');return false;}
  var a=e.selectionStart,b=e.selectionEnd;e.value=e.value.slice(0,a)+t+e.value.slice(b);e.selectionStart=e.selectionEnd=a+t.length;f.content=e.value;f.mod=true;e.dispatchEvent(new Event('input'));return true;},
 theme:function(v){var r=document.documentElement;Object.keys(v).forEach(function(k){r.style.setProperty(k,v[k]);});}};
})();
(function(){var M=window.CMOD,X=window.CMODX,E=M.E,UI=window.CMODUI=window.CMODUI||{};
M.review=function(r){return r.review==='revisado'?['Revisado ✓','g']:['Sin revisar','w'];};
M.run=function(id){var rec=M.get(id);if(!rec||(rec.m.type!=='tool'&&rec.m.type!=='menu'))return false;
 if(!rec.on){M.toast('Enciende el mod para abrirlo','var(--ylw)');return false;}
 var m=rec.m,h=String(m.html||'').replace(/<meta[^>]+http-equiv\s*=\s*["']?refresh[^>]*>/gi,'').replace(/<base\b[^>]*>/gi,'').replace(/<meta[^>]+content-security-policy[^>]*>/gi,'');
 var doc='<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+X.csp(m,rec.grants||[])+'"><meta name="viewport" content="width=device-width,initial-scale=1">'+X.SDK+'</head><body>'+h+'</body></html>';
 var handle=X.handler(rec,M.host),fr=null,loads=0,stop=null;
 function onMsg(e){if(!fr||e.source!==fr.contentWindow)return;var d=e.data;if(!d||typeof d!=='object'||d.cide!==1||typeof d.id!=='number')return;
  handle(d).then(function(v){fr.contentWindow.postMessage({r:d.id,v:v},'*');},function(er){fr.contentWindow.postMessage({r:d.id,err:String(er&&er.message||er)},'*');});}
 M.sheetFull=function(){};
 var host=document.createElement('div');host.style.cssText='all:initial;position:fixed;inset:0;z-index:2147482000';
 var sh=host.attachShadow({mode:'closed'}),st=document.createElement('style');st.textContent=M.CSS;sh.appendChild(st);
 var f=E('div','f'),bar=E('div','bar'),rv=M.review(rec),ti=E('b','','🔒 '+m.name+' · aislado · '+rv[0]),x=E('button','','Cerrar');
 bar.appendChild(ti);bar.appendChild(x);f.appendChild(bar);
 fr=document.createElement('iframe');fr.setAttribute('sandbox','allow-scripts');fr.setAttribute('referrerpolicy','no-referrer');fr.setAttribute('allow','');
 fr.addEventListener('load',function(){if(++loads>1){fr.srcdoc='';fr.removeAttribute('src');M.toast('Bloqueada: la mini-app intentó abrir otra página','var(--red)');}});
 fr.srcdoc=doc;f.appendChild(fr);sh.appendChild(f);
 stop=function(){window.removeEventListener('message',onMsg);host.remove();};
 x.onclick=stop;window.addEventListener('message',onMsg);document.body.appendChild(host);return true;};
})();
(function(){var M=window.CMOD,X=window.CMODX,E=M.E,UI=window.CMODUI=window.CMODUI||{};
M.syncMenu=function(){document.querySelectorAll('.cmod-btn').forEach(function(b){b.remove();});
 var bar=document.getElementById('menubar');if(!bar)return;var ref=document.getElementById('mbtools');
 M.all().filter(function(r){return r.on&&r.m.type==='menu';}).forEach(function(r){
  var b=document.createElement('button');b.className='mb cmod-btn';b.title=r.m.name;
  var ic=E('span','cmod-ic');ic.style.cssText='display:inline-flex;width:16px;height:16px;align-items:center;justify-content:center';ic.innerHTML=M.iconHtml(r.m.icon);
  b.appendChild(ic);b.appendChild(E('span','',r.m.label||r.m.name));b.addEventListener('click',function(){M.run(r.id);});
  if(ref&&ref.parentNode)ref.parentNode.insertBefore(b,ref);else bar.appendChild(b);});};
(function(f){if(document.readyState==='complete')f();else window.addEventListener('load',f);})(function(){setTimeout(M.syncMenu,900);});
})();
(function(){var M=window.CMOD,X=window.CMODX,E=M.E,UI=window.CMODUI=window.CMODUI||{};
var NEEDS={theme:'Cambia los colores y el estilo de toda la app',menu:'Agrega un botón al menú y abre una mini-app aislada',tool:'Mini-app aislada que abres cuando quieras',ai:'Se conecta a una IA que corre en tu equipo'};
UI.inspect=function(m,rec,warn){return new Promise(function(res){var d=false;function fin(v){if(!d){d=true;res(v);}}
 M.sheet(function(b,close){var rv=rec?M.review(rec):['Sin revisar','w'];
  b.appendChild(E('h4','',m.name));b.appendChild(E('div','s',(M.TYPES[m.type]||'')+' · v'+m.ver+(m.author?' · por '+m.author:'')));
  var tg=E('div');tg.appendChild(E('span','t '+rv[1],rv[0]));tg.appendChild(E('span','t',NEEDS[m.type]||''));b.appendChild(tg);
  if(m.desc)b.appendChild(E('div','s',m.desc));
  (warn||[]).forEach(function(w){b.appendChild(E('div','s',w));});
  var boxes={},g=rec?(rec.grants||[]):m.perms.slice();
  if(m.perms.length){b.appendChild(E('div','s','Permisos que pide (tú decides cuáles darle):'));
   m.perms.forEach(function(p){var l=E('label','p'),c=document.createElement('input');c.type='checkbox';c.checked=g.indexOf(p)>-1;boxes[p]=c;l.appendChild(c);
    var tx=E('div');tx.appendChild(E('div','',M.PERMS[p]||p));if(p==='net')tx.appendChild(E('div','s','Sitios: '+(m.net.join(', ')||'ninguno')));l.appendChild(tx);b.appendChild(l);});}
  else b.appendChild(E('div','s','No pide ningún permiso.'));
  var code=m.type==='theme'?JSON.stringify({theme:m.theme,skin:m.skin},null,1):(m.type==='ai'?JSON.stringify(m.ai,null,1):m.html);
  var dt=document.createElement('details');dt.appendChild(E('summary','s','Ver el código ('+String(code||'').length+' caracteres)'));dt.appendChild(E('pre','',String(code||'').slice(0,6000)));b.appendChild(dt);
  var r=E('div','r'),n=E('button','',rec?'Cerrar':'Cancelar'),y=E('button','y',rec?(rec.seen?'Guardar permisos':'Guardar y activar'):'Instalar (queda apagado)');
  n.onclick=function(){fin(null);close();};
  y.onclick=function(){var out=m.perms.filter(function(p){return boxes[p]&&boxes[p].checked;});fin(out);close();};
  r.appendChild(n);r.appendChild(y);b.appendChild(r);},function(){fin(null);});});};
})();
(function(){var M=window.CMOD,X=window.CMODX,E=M.E,UI=window.CMODUI=window.CMODUI||{};
UI.importDlg=function(after){M.sheet(function(b,close){b.appendChild(E('h4','','Importar un mod'));
 b.appendChild(E('div','s','Pega el JSON del mod o elige el archivo. Antes de instalar verás qué pide y su código; se instala apagado.'));
 var ta=document.createElement('textarea');ta.placeholder='{"cide_mod":1,"name":"…","type":"theme"…}';b.appendChild(ta);
 var fi=document.createElement('input');fi.type='file';fi.accept='.json,.cidemod,application/json';fi.style.cssText='margin:8px 0;color:#9aa3c7';b.appendChild(fi);
 var er=E('div','e');b.appendChild(er);
 fi.onchange=function(){var f=fi.files&&fi.files[0];if(!f)return;if(f.size>400000){er.textContent='El archivo es muy grande (máx. 400 KB)';return;}var rd=new FileReader();rd.onload=function(){ta.value=String(rd.result||'');};rd.readAsText(f);};
 var r=E('div','r'),n=E('button','','Cancelar'),y=E('button','y','Revisar');n.onclick=close;
 y.onclick=function(){var p=M.parse(ta.value);if(!p.ok){er.textContent=p.err;return;}close();UI.install(p.mod,p.warn,after);};
 r.appendChild(n);r.appendChild(y);b.appendChild(r);});};
UI.install=function(m,warn,after,origin){return UI.inspect(m,null,warn).then(function(g){if(!g)return null;var r=M.add(m,{origin:origin||'importado'});if(!r){M.toast('No hay espacio para guardar el mod','var(--red)');return null;}
 M.put(r.id,{grants:g});M.toast('"'+m.name+'" instalado. Enciéndelo para usarlo.','var(--grn)',4000);if(after)after();return r;});};
})();
(function(){var M=window.CMOD,X=window.CMODX,E=M.E,UI=window.CMODUI=window.CMODUI||{};
UI.JG='<!doctype html><body style="font-family:sans-serif;background:#0a0a10;color:#e8eaf6;padding:16px"><h3>Mi lista de juegos</h3><div id=l></div><input id=n placeholder="Agregar juego" style="width:70%;padding:8px"> <button id=a style="padding:8px 14px">＋</button><script>var L=[];function d(){var h="";L.forEach(function(g,i){h+="<p><label><input type=checkbox "+(g.ok?"checked":"")+" data-i="+i+"> "+g.t.replace(/[<>&]/g,"")+"</label></p>";});document.getElementById("l").innerHTML=h;}document.addEventListener("change",function(e){var i=e.target.getAttribute("data-i");if(i!=null){L[i].ok=e.target.checked;CIDE.set("L",L);}});document.getElementById("a").onclick=function(){var v=document.getElementById("n").value.trim();if(v){L.push({t:v,ok:false});document.getElementById("n").value="";CIDE.set("L",L);d();}};CIDE.get("L").then(function(x){L=x||[];d();});<\/script></body>';
UI.WC='<!doctype html><body style="font-family:sans-serif;background:#0a0a10;color:#e8eaf6;padding:16px"><h3>Contador de palabras</h3><button id=b style="padding:10px 16px">Contar mi selección</button><p id=r>—</p><script>document.getElementById("b").onclick=function(){CIDE.selection().then(function(t){var w=t.trim()?t.trim().split(/\\s+/).length:0;document.getElementById("r").textContent=w+" palabras · "+t.length+" caracteres";},function(e){document.getElementById("r").textContent=e.message;});};<\/script></body>';
})();
(function(){var M=window.CMOD,X=window.CMODX,E=M.E,UI=window.CMODUI=window.CMODUI||{};
UI.EX=[
{cide_mod:1,name:'Neón Arcade',type:'theme',icon:'🎮',author:'CodeIDE',desc:'Violeta y rosa neón con brillo en el menú.',theme:{'--bg0':'#07030f','--bg1':'#0f0620','--bg2':'#1a0b33','--bg3':'#26104a','--bg4':'#341866','--bd':'#4a1d8a','--bd2':'#7a2fe0','--acc':'#ff2bd6','--acc2':'#c21fa0','--cyn':'#27f5ff','--grn':'#39ff88','--t1':'#ffffff','--t2':'#e0c8ff','--t3':'#a98ad6'},skin:'#menubar{border-bottom:2px solid #ff2bd6;box-shadow:0 2px 18px #ff2bd655}.mb{border-radius:10px}'},
{cide_mod:1,name:'Bosque',type:'theme',icon:'🌲',author:'CodeIDE',desc:'Verdes profundos y descanso para la vista.',theme:{'--bg0':'#06100b','--bg1':'#0b1a12','--bg2':'#10261a','--bg3':'#173524','--bg4':'#1f4631','--bd':'#245a3b','--bd2':'#2f7a4f','--acc':'#4ade80','--acc2':'#22a35a','--cyn':'#5eead4','--t1':'#f0fff6','--t2':'#bfe8cf','--t3':'#7fb597'}}];
UI.EX.push(
{cide_mod:1,name:'Lista de juegos',type:'menu',icon:'🕹️',label:'Juegos',author:'CodeIDE',desc:'Un botón en el menú con tu lista de juegos, que se guarda sola.',perms:['storage'],html:UI.JG},
{cide_mod:1,name:'Contador de palabras',type:'tool',icon:'🔢',author:'CodeIDE',desc:'Cuenta las palabras de lo que selecciones en el editor.',perms:['editor.read'],html:UI.WC},
{cide_mod:1,name:'IA local (Ollama)',type:'ai',icon:'🤖',author:'CodeIDE',desc:'Conecta tu propia IA: Ollama corriendo en tu equipo o en tu red.',ai:{engine:'ollama',endpoint:'http://localhost:11434',model:'llama3.2:1b',system:'Responde en español, breve y claro.'}});
})();
(function(){var M=window.CMOD,X=window.CMODX,E=M.E,UI=window.CMODUI=window.CMODUI||{};
UI.card=function(r,filter){var m=r.m,on=!!r.on,k=m.type==='theme'?'mod':(m.type==='ai'?'api':'html'),rv=M.review(r),c=E('div','cn-card'+(on?'':' off'));c.setAttribute('data-k',k);
 var row=E('div','cn-row'),lg=E('div','cn-logo'),inf=E('div','cn-info'),meta=E('div','cn-meta');lg.innerHTML=M.iconHtml(m.icon);
 inf.appendChild(E('div','cn-name',m.name));meta.appendChild(E('span','cn-tag '+(on?'ok':'off'),on?'Activo':'Apagado'));meta.appendChild(E('span','cn-tag',M.TYPES[m.type]));meta.appendChild(E('span','cn-tag'+(r.review==='revisado'?' ok':''),rv[0]));
 inf.appendChild(meta);row.appendChild(lg);row.appendChild(inf);c.appendChild(row);if(m.desc)c.appendChild(E('div','cn-desc',m.desc));
 var gr=(r.grants||[]).map(function(p){return M.PERMS[p]||p;});c.appendChild(E('div','cn-last','Permisos dados: '+(gr.length?gr.join(' · '):'ninguno')));
 var ft=E('div','cn-foot');ft.innerHTML=window.cxSwitch?window.cxSwitch(on):'<label class="pc-sw"><input type="checkbox"'+(on?' checked':'')+'></label>';var inp=ft.querySelector('input');
 var bs=E('div','cn-btns');
 if(m.type==='tool'||m.type==='menu'||m.type==='ai'){var go=E('button','cn-btn pri',m.type==='ai'?'Chatear':'Abrir');go.disabled=!on;go.onclick=function(){if(m.type==='ai')UI.chat();else M.run(r.id);};bs.appendChild(go);}
 var pm=E('button','cn-btn ghost','Permisos'),dl=E('button','cn-btn ghost','🗑');
 pm.onclick=function(){UI.inspect(m,Object.assign({},r,{seen:1})).then(function(g){if(g){M.put(r.id,{grants:g,seen:1});UI.render(filter);}});};
 dl.onclick=function(){M.ask('Quitar "'+m.name+'"','Se borrará el mod y todos los datos que guardó.','','Quitar').then(function(y){if(y){M.remove(r.id);M.syncMenu();UI.render(filter);}});};
 bs.appendChild(pm);bs.appendChild(dl);ft.appendChild(bs);c.appendChild(ft);
 inp.onchange=function(){var want=inp.checked;
  if(want&&m.perms.length&&!r.seen){UI.inspect(m,r).then(function(g){if(!g){inp.checked=false;return;}M.put(r.id,{grants:g,seen:1});M.enable(r.id,true);M.syncMenu();UI.render(filter);});return;}
  M.enable(r.id,want);M.syncMenu();UI.render(filter);};
 return c;};
})();
(function(){var M=window.CMOD,X=window.CMODX,E=M.E,UI=window.CMODUI=window.CMODUI||{};
UI.render=function(filter){var box=document.getElementById('conn-list');if(!box)return;box.innerHTML='';var q=(filter||'').toLowerCase();
 var list=M.all().filter(function(r){return !q||(r.m.name+' '+r.m.desc).toLowerCase().indexOf(q)>-1;});
 var tip=E('div','cn-desc','Los mods cambian el diseño, agregan menús o herramientas y conectan tu IA local. Corren aislados y tú decides qué permisos reciben.');tip.style.cssText='margin:0 0 6px;grid-column:1/-1';box.appendChild(tip);
 list.forEach(function(r){box.appendChild(UI.card(r,filter));});
 var have={};M.all().forEach(function(r){have[r.m.name]=1;});var ex=q?[]:UI.EX.filter(function(e){return !have[e.name];});
 if(ex.length){var h=E('div','cn-desc','Para empezar');h.style.cssText='font-weight:800;margin:10px 0 0;grid-column:1/-1';box.appendChild(h);
  ex.forEach(function(e){var p=M.parse(e);if(!p.ok)return;var c=E('div','cn-card off'),row=E('div','cn-row'),lg=E('div','cn-logo'),inf=E('div','cn-info');c.setAttribute('data-k',e.type==='theme'?'mod':(e.type==='ai'?'api':'html'));lg.innerHTML=M.iconHtml(p.mod.icon);
   inf.appendChild(E('div','cn-name',e.name));inf.appendChild(E('div','cn-meta',M.TYPES[e.type]+' · oficial'));row.appendChild(lg);row.appendChild(inf);c.appendChild(row);c.appendChild(E('div','cn-desc',e.desc));
   var ft=E('div','cn-foot'),b=E('button','cn-btn pri','Ver e instalar');b.style.marginLeft='auto';b.onclick=function(){UI.install(p.mod,p.warn,function(){UI.render(filter);},'oficial');};ft.appendChild(b);c.appendChild(ft);box.appendChild(c);});}};
})();
(function(){var M=window.CMOD,X=window.CMODX,E=M.E,UI=window.CMODUI=window.CMODUI||{};
UI.chat=function(){M.sheet(function(b,close){b.appendChild(E('h4','','IA local'));var lg=E('div'),inp=document.createElement('input');inp.type='text';inp.placeholder='Escribe tu mensaje…';b.appendChild(lg);b.appendChild(inp);
 var er=E('div','e'),r=E('div','r'),n=E('button','','Cerrar'),y=E('button','y','Enviar'),h=[];b.appendChild(er);n.onclick=close;
 function send(){var t=inp.value.trim();if(!t||y.disabled)return;inp.value='';er.textContent='';h.push({role:'user',content:t});lg.appendChild(E('div','m u',t));y.disabled=true;
  M.chat(h).then(function(a){h.push({role:'assistant',content:a});lg.appendChild(E('div','m',a));},function(e){er.textContent=e.message;h.pop();}).then(function(){y.disabled=false;});}
 y.onclick=send;inp.onkeydown=function(e){if(e.key==='Enter')send();};r.appendChild(n);r.appendChild(y);b.appendChild(r);});};
})();
/* Puente con Conectores: un conector de tipo "mod" guarda el JSON del mod; este puente lo entiende y lo aplica de forma aislada. */
(function(){var M=window.CMOD,UI=window.CMODUI;
var B=UI.bridge={
 rec:function(c){var r=c.modId&&M.get(c.modId);if(r)return r;var p=M.parse(c.html||'');if(!p.ok)return null;
  r=M.add(p.mod,{origin:c.communityId?'comunidad':'propio'});if(r)c.modId=r.id;return r;},
 toggle:function(c,on){var r=B.rec(c);if(!r){M.toast('Este mod no es válido','var(--red)');return Promise.resolve(false);}
  if(!on){M.enable(r.id,false);M.syncMenu();return Promise.resolve(false);}
  function go(g){M.put(r.id,{grants:g,seen:1});M.enable(r.id,true);M.syncMenu();return true;}
  if(r.seen)return Promise.resolve(go(r.grants||[]));
  var p=M.parse(c.html||'');return UI.inspect(r.m,Object.assign({},r,{seen:0}),p.warn).then(function(g){return g?go(g):false;});},
 run:function(c){var r=B.rec(c);if(!r)return M.toast('Este mod no es válido','var(--red)');
  if(!r.on)return M.toast('Enciende el mod para usarlo','var(--ylw)');
  if(r.m.type==='ai')return UI.chat();if(r.m.type==='theme')return M.toast('El diseño ya está aplicado','var(--grn)');M.run(r.id);},
 remove:function(c){if(c.modId){M.remove(c.modId);M.syncMenu();}}};
})();

/* Panel de Conectores: vive aquí; la app solo expone window.CNAPI. */
try{(function(){var U=window.CMODUI;if(!U||U.panel)return;
var KEY='cn_view',V=function(){return window.CNAPI;};
function tt(m,c,ms){try{(window.toast||U.toast)(m,c||'var(--cyn)',ms);}catch(e){}}
function h(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
var I={hub:'<circle cx="12" cy="12" r="3"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/>',
search:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',plus:'<path d="M12 5v14M5 12h14"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',
mod:'<path d="M12 3a9 9 0 100 18c1.4 0 2-1 1.6-2.2-.4-1.2.3-2.3 1.6-2.3H17a4 4 0 004-4c0-5-4-9.5-9-9.5z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10.5" cy="7" r="1"/><circle cx="15.5" cy="7.5" r="1"/>',
api:'<path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/>',html:'<rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="M3.5 9h17M8 14h8"/>',
zip:'<path d="M3.5 8L12 3.5 20.5 8v8L12 20.5 3.5 16z M3.5 8L12 12.5 20.5 8M12 12.5v8"/>',otro:'<path d="M12 3l2.4 5 5.6.8-4 4 1 5.6L12 15.6 7 18.4l1-5.6-4-4 5.6-.8z"/>',
mine:'<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M8 12.5l3 3 5-6"/>',official:'<path d="M12 3l7 3v5c0 5-3.4 8.4-7 10-3.6-1.6-7-5-7-10V6z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
list:'<path d="M4 6h16M4 12h16M4 18h16"/>',grid:'<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
rows:'<path d="M4 5h9M4 9.5h5M4 16h9M4 20.5h5"/><rect x="15" y="4" width="5" height="6" rx="1.2"/><rect x="15" y="14" width="5" height="6" rx="1.2"/>',
warn:'<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.2v.3"/>',check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',back:'<path d="M15 5l-7 7 7 7"/>',
img:'<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5"/>',free:'<path d="M12 3v12M7 11l5 5 5-5M5 20h14"/>',
ad:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5v5l4-2.5z"/>',tag:'<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/>',trash:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
wifi:'<path d="M3 9.5a14 14 0 0118 0M6 13a9.5 9.5 0 0112 0M9.3 16.4a5 5 0 015.4 0M12 20h.01"/><path d="M4 4l16 16"/>'};
function ic(n,c){var s=h('span','np-i'+(c?' '+c:''));s.innerHTML='<svg viewBox="0 0 24 24">'+(I[n]||I.hub)+'</svg>';return s;}
var T={mod:{n:'Mod',s:'Diseños y mods',d:'Un diseño, un botón de menú, una herramienta o una IA local.',i:'mod',k:'--ylw'},
api:{n:'Herramienta',s:'Servicios externos',d:'Llama a un servicio de internet con el texto que elijas.',i:'api',k:'--cyn'},
html:{n:'Mini-app',s:'Mini-apps',d:'Una página HTML que se abre dentro de la app.',i:'html',k:'--grn'},
zip:{n:'Enviar proyecto',s:'Proyectos',d:'Manda tu proyecto (.zip) a un servicio y recibe el resultado.',i:'zip',k:'--acc'},
otro:{n:'Otro',s:'Otros',d:'Algo distinto: cuéntanos qué hiciste con tus palabras.',i:'otro',k:'--t2'}};
function kd(k){return T[k]?k:'zip';}
var PERMS={toast:['Mostrar avisos',0],storage:['Guardar sus propios datos en este dispositivo',0],'editor.read':['Leer el texto que seleccionas',0],'editor.write':['Insertar texto en tu editor',1],theme:['Cambiar los colores de la app',0],ai:['Usar tu IA local',1],net:['Conectarse a internet',1]};
var CSS=`#np{position:fixed;inset:0;z-index:9600;background:var(--bg0,#0a0a10);color:var(--t1,#e8eaf6);font:14px system-ui,sans-serif;display:flex;justify-content:center;overflow:hidden}
#np *{box-sizing:border-box}#np button,.np-ov button{font:inherit;cursor:pointer;color:inherit}
.np-i{display:inline-grid;place-items:center;flex:none}.np-i svg{width:1.15em;height:1.15em;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.np-wrap{width:100%;max-width:1180px;height:100%;display:grid;grid-template-rows:auto auto minmax(0,1fr);grid-template-columns:minmax(0,1fr)}
.np-hd{display:flex;align-items:center;gap:10px;padding:max(14px,env(safe-area-inset-top)) 16px 10px}
.np-brand{width:36px;height:36px;border-radius:10px;background:var(--bg2,#1a1a2e);border:1px solid var(--bd2,#34345a);display:grid;place-items:center;color:var(--acc,#7c6aff);font-size:20px}
.np-hd h2{margin:0;font:700 18px 'Syne',system-ui,sans-serif;flex:1;color:var(--t1,#fff)}
.np-ib{width:36px;height:36px;border-radius:10px;background:var(--bg2,#14141f);border:1px solid var(--bd,#2a2a40);display:grid;place-items:center;color:var(--t2,#b8bfe0);font-size:17px;padding:0}
.np-cta{height:36px;padding:0 14px;border-radius:10px;background:var(--acc,#7c6aff);color:#fff;border:0;font-weight:700;font-size:13px;display:flex;align-items:center;gap:6px}
.np-tabs{display:flex;gap:7px;padding:0 16px 10px;overflow-x:auto}
.np-tab{display:flex;align-items:center;gap:7px;padding:8px 14px;border-radius:10px;background:var(--bg1,#12121c);border:1px solid var(--bd,#2a2a40);color:var(--t2,#aeb5d8);font-size:13px;white-space:nowrap}
.np-tab.on{background:color-mix(in srgb,var(--acc,#7c6aff) 22%,var(--bg2,#14141f));border-color:color-mix(in srgb,var(--acc,#7c6aff) 60%,transparent);color:var(--t1,#fff);font-weight:600}
.np-main{display:flex;flex-direction:column;min-height:0}
.np-tools{display:flex;gap:8px;padding:0 16px 10px;align-items:center}
.np-search{flex:1;display:flex;align-items:center;gap:8px;background:var(--bg1,#12121c);border:1px solid var(--bd,#2a2a40);border-radius:10px;padding:0 12px;color:var(--t3,#8087ae);min-width:0}
.np-search input{flex:1;min-width:0;background:none;border:0;outline:0;color:var(--t1,#fff);font:inherit;padding:10px 0}
.np-views{display:flex;gap:2px;padding:2px;background:var(--bg1,#12121c);border:1px solid var(--bd,#2a2a40);border-radius:10px}
.np-views button{width:34px;height:30px;border:0;border-radius:8px;background:none;color:var(--t3,#7b83ab);display:grid;place-items:center;padding:0}
.np-views button.on{background:color-mix(in srgb,var(--acc,#7c6aff) 24%,var(--bg2,#14141f));color:var(--t1,#fff)}
.np-scroll{flex:1;overflow-y:auto;padding:0 16px max(24px,env(safe-area-inset-bottom));min-height:0}
.np-box{display:flex;flex-direction:column;gap:8px}
.np-box.np-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:10px;align-content:start}
.np-sec{margin:14px 2px 8px;font:700 14px 'Syne',system-ui,sans-serif;color:var(--t1,#fff);display:flex;justify-content:space-between;align-items:baseline}
.np-sec small{font:500 11.5px system-ui,sans-serif;color:var(--t3,#8087ae)}
.np-car{display:flex;gap:10px;overflow-x:auto;padding-bottom:6px;scroll-snap-type:x proximity}.np-car .np-c{flex:0 0 min(250px,76%);scroll-snap-align:start}
.np-c{--k:var(--acc,#7c6aff);position:relative;display:flex;align-items:center;gap:12px;background:var(--bg2,#101018);border:1px solid var(--bd,#23233a);border-radius:14px;padding:11px 12px;min-width:0;cursor:pointer}
.np-c:hover{border-color:var(--bd2,#34345a)}.np-c.off{opacity:.8;background:var(--bg1,#101018)}
.np-lg{width:46px;height:46px;border-radius:12px;background:var(--bg3,#15152a);border:1px solid var(--k);display:grid;place-items:center;color:var(--k);font-size:22px;flex:none;overflow:hidden}
.np-lg img{width:100%;height:100%;object-fit:cover}
.np-bd{flex:1;min-width:0}.np-nm{font-weight:700;color:var(--t1,#fff);font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.np-by{font-size:11.5px;color:var(--t3,#8087ae);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.np-ds{font-size:12px;color:var(--t2,#aeb5d8);margin-top:5px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.4}
.np-tg{display:inline-block;font-size:10.5px;padding:1px 7px;border-radius:6px;margin-right:5px;font-weight:600;background:var(--bg3,#1c1c30);color:var(--t2,#aeb5d8);border:1px solid var(--bd,#2a2a40)}
.np-tg.ok{background:color-mix(in srgb,var(--grn,#34d399) 16%,var(--bg2,#14141f));color:var(--grn,#34d399);border-color:color-mix(in srgb,var(--grn,#34d399) 35%,transparent)}
.np-tg.wr{background:color-mix(in srgb,var(--ylw,#f0c35a) 16%,var(--bg2,#14141f));color:var(--ylw,#f0c35a);border-color:color-mix(in srgb,var(--ylw,#f0c35a) 35%,transparent)}
.np-tg.rd{background:color-mix(in srgb,var(--red,#ef5350) 14%,var(--bg2,#14141f));color:var(--red,#ef5350);border-color:color-mix(in srgb,var(--red,#ef5350) 30%,transparent)}
.np-sd{display:flex;flex-direction:column;align-items:flex-end;gap:6px;flex:none}
.np-rk{position:absolute;top:8px;right:12px;font:700 12px system-ui;color:var(--t3,#6c74a0)}
.np-b{height:32px;padding:0 13px;border-radius:9px;border:1px solid var(--bd2,#34345a);background:var(--bg3,#1c1c30);color:var(--t1,#e8eaf6);font-size:12.5px;font-weight:600;display:inline-flex;align-items:center;justify-content:center;gap:6px}
.np-b.pri{background:var(--k,var(--acc,#7c6aff));border-color:transparent;color:var(--bg0,#0a0a10)}.np-b.acc{background:var(--acc,#7c6aff);border-color:transparent;color:#fff}.np-b.dng{color:var(--red,#ef5350)}.np-b:disabled{opacity:.45;cursor:default}
.np-sw{position:relative;width:38px;height:22px;flex:none;display:inline-block}.np-sw input{opacity:0;position:absolute;inset:0;margin:0;cursor:pointer;z-index:1}
.np-sw i{position:absolute;inset:0;border-radius:11px;background:var(--bg4,#2a2a44);border:1px solid var(--bd2,#34345a);transition:.15s}.np-sw i::after{content:'';position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--t2,#aeb5d8);transition:.15s}
.np-sw input:checked+i{background:var(--grn,#34d399);border-color:transparent}.np-sw input:checked+i::after{left:18px;background:#fff}
.np-grid .np-c{flex-direction:column;align-items:stretch;gap:0;padding:0;overflow:hidden}.np-grid .np-pv{display:flex}.np-pv{display:none;height:78px;align-items:center;justify-content:center;background:var(--bg1,#0d0d16);border-bottom:1px solid var(--bd,#23233a);position:relative;color:var(--k);font-size:30px}
.np-pv b{position:absolute;left:0;right:0;bottom:0;height:4px;display:flex}.np-pv b i{flex:1}
.np-grid .np-top{display:flex;gap:10px;align-items:center;padding:10px 11px 0}.np-grid .np-lg{width:36px;height:36px;font-size:18px}.np-grid .np-ds{padding:0 11px}.np-grid .np-sd{flex-direction:row;justify-content:space-between;align-items:center;padding:10px 11px 11px;margin-top:auto}
.np-top{display:contents}
.np-empty{text-align:center;color:var(--t3,#8087ae);padding:40px 16px;border:1px dashed var(--bd2,#2a2a44);border-radius:16px;background:var(--bg1,#101018);line-height:1.6}.np-empty .np-i{font-size:34px;margin-bottom:8px}
.np-note{display:flex;gap:10px;align-items:flex-start;background:color-mix(in srgb,var(--ylw,#f0c35a) 12%,var(--bg1,#101018));border:1px solid color-mix(in srgb,var(--ylw,#f0c35a) 40%,transparent);border-radius:12px;padding:11px 12px;font-size:12.5px;color:var(--t1,#e8eaf6);line-height:1.5;margin-bottom:10px}
.np-note .np-i{color:var(--ylw,#f0c35a);font-size:18px}.np-note.ok{background:color-mix(in srgb,var(--grn,#34d399) 10%,var(--bg1,#101018));border-color:color-mix(in srgb,var(--grn,#34d399) 40%,transparent)}.np-note.ok .np-i{color:var(--grn,#34d399)}
.np-ov{position:fixed;inset:0;z-index:9650;background:rgba(5,5,10,.72);display:flex;align-items:flex-end;justify-content:center}
.np-sh{width:min(100%,600px);max-height:94vh;overflow-y:auto;background:var(--bg1,#0d0d16);border:1px solid var(--bd,#2a2a44);border-bottom:0;border-radius:24px 24px 0 0;padding:6px 18px max(20px,env(safe-area-inset-bottom));animation:npUp .2s ease-out;color:var(--t1,#e8eaf6);font:14px system-ui,sans-serif}
.np-sh *{box-sizing:border-box}
@keyframes npUp{from{transform:translateY(30px);opacity:0}to{transform:none;opacity:1}}
@media(min-width:768px){.np-ov{align-items:center;padding:16px}.np-sh{border-radius:22px;border-bottom:1px solid var(--bd,#2a2a44)}}
.np-grab{width:40px;height:4px;border-radius:2px;background:var(--bd2,#2a2a44);margin:6px auto 10px}
.np-hero{display:flex;gap:14px;align-items:flex-start}.np-hero .np-lg{width:68px;height:68px;border-radius:19px;font-size:32px}
.np-hero h3{margin:0;font:700 20px 'Syne',system-ui,sans-serif;color:var(--t1,#fff);word-break:break-word}
.np-st{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:14px 0}.np-st div{background:var(--bg2,#14141f);border:1px solid var(--bd,#2a2a44);border-radius:12px;padding:9px 6px;text-align:center}
.np-st b{display:block;font-size:14px;color:var(--t1,#fff);word-break:break-word}.np-st span{font-size:11px;color:var(--t3,#8087ae)}
.np-h{font-size:11px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--t3,#8087ae);margin:14px 0 7px}
.np-bx{background:var(--bg2,#14141f);border:1px solid var(--bd,#2a2a44);border-radius:12px;padding:11px 12px;font-size:13px;line-height:1.6;color:var(--t2,#d4d8f0);white-space:pre-wrap;word-break:break-word}
.np-pm{display:flex;gap:9px;align-items:center;padding:7px 0;border-bottom:1px solid var(--bd,#1e1e38);font-size:12.5px}.np-pm:last-child{border:0}.np-pm .np-i{color:var(--grn,#34d399)}.np-pm.risk{color:var(--ylw,#f0c35a)}.np-pm.risk .np-i{color:var(--ylw,#f0c35a)}
.np-act{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:14px}.np-act .np-b{height:42px;border-radius:12px;font-size:14px;flex:1;min-width:120px}
.np-gal{display:flex;gap:10px;overflow-x:auto;padding-bottom:6px}.np-gal img{height:170px;border-radius:12px;border:1px solid var(--bd,#2a2a44);flex:none}
.np-code{background:var(--bg0,#050508);border-radius:10px;padding:10px;font:11.5px/1.55 monospace;color:var(--acc,#a99eff);white-space:pre-wrap;word-break:break-all;max-height:260px;overflow:auto;margin:8px 0 0}
.np-row{display:flex;justify-content:space-between;gap:12px;font-size:12.5px;padding:8px 0;border-bottom:1px solid var(--bd,#1e1e38)}.np-row span{color:var(--t3,#8087ae)}.np-row b{font-weight:500;text-align:right;word-break:break-all}
.np-lk{background:none;border:0;color:var(--t3,#8087ae);text-decoration:underline;font-size:12px;margin-top:12px;padding:0}
.np-steps{display:flex;gap:6px;margin:4px 0 14px}.np-steps i{flex:1;height:4px;border-radius:2px;background:var(--bd,#23233a)}.np-steps i.on{background:var(--acc,#7c6aff)}
.np-opt{display:flex;gap:12px;align-items:center;width:100%;text-align:left;background:var(--bg2,#101018);border:1px solid var(--bd,#23233a);border-radius:14px;padding:10px 12px;margin-bottom:8px}
.np-opt.sel{border-color:var(--acc,#7c6aff);background:color-mix(in srgb,var(--acc,#7c6aff) 12%,var(--bg2,#101018))}.np-opt b{display:block;font-size:13.5px;color:var(--t1,#fff)}.np-opt em{font-style:normal;font-size:11.5px;color:var(--t3,#8f97bd)}.np-opt:disabled{opacity:.5}
.np-f{margin-bottom:12px}.np-f label{display:block;font-size:12px;color:var(--t2,#9ba5c2);margin-bottom:5px;font-weight:600}.np-f small{display:block;color:var(--t3,#8087ae);font-size:11px;margin-top:4px;line-height:1.4}
.np-f input[type=text],.np-f textarea,.np-f select{width:100%;background:var(--bg2,#12121c);border:1px solid var(--bd,#2a2a40);border-radius:10px;padding:10px 12px;color:var(--t1,#fff);font:inherit;font-size:13px;outline:0}
.np-f textarea{resize:vertical;font-family:monospace;font-size:12px}.np-f input:focus,.np-f textarea:focus,.np-f select:focus{border-color:var(--acc,#7c6aff)}
.np-ck{display:flex;gap:9px;align-items:center;font-size:13px;margin-bottom:12px}.np-ck input{width:18px;height:18px;accent-color:var(--acc,#7c6aff)}
.np-shots{display:flex;gap:8px;flex-wrap:wrap}.np-shot{position:relative;width:62px;height:62px;border-radius:10px;border:1.5px dashed var(--bd2,#2a2a44);display:grid;place-items:center;color:var(--t3,#8087ae);background:var(--bg2,#12121c);padding:0;overflow:hidden}
.np-shot img{width:100%;height:100%;object-fit:cover}.np-shot.has{border-style:solid}.np-shot u{position:absolute;top:2px;right:2px;width:18px;height:18px;border-radius:50%;background:#000a;color:#fff;font-size:11px;display:grid;place-items:center;text-decoration:none}
@media(min-width:900px){.np-wrap{grid-template-columns:210px minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}.np-hd{grid-column:1/-1}.np-tabs{flex-direction:column;overflow:visible;padding:0 12px;grid-row:2;border-right:1px solid var(--bd,#23233a)}.np-tab{border:0;background:none;padding:10px;font-size:13.5px}.np-tab.on{background:color-mix(in srgb,var(--acc,#7c6aff) 22%,var(--bg2,#14141f))}
.np-main{grid-row:2}.np-box:not(.np-grid){display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;align-content:start}.np-box .np-note,.np-box .np-sec,.np-box .np-empty{grid-column:1/-1}}`;

var S={scope:'mine',view:'list',q:'',comm:null,root:null,box:null};
try{S.view=localStorage.getItem(KEY)||'list';}catch(e){}if(['list','grid','rows'].indexOf(S.view)<0)S.view='list';
function isImg(u){return /^(https?:|data:image\/)/i.test(u||'');}
function host(u){try{return new URL(u).hostname;}catch(e){return '';}}
function sw(on,fn){var l=h('label','np-sw'),i=document.createElement('input');i.type='checkbox';i.checked=!!on;i.onclick=function(e){e.stopPropagation();};i.onchange=function(){fn(i.checked,i);};l.onclick=function(e){e.stopPropagation();};l.appendChild(i);l.appendChild(h('i'));return l;}
function logo(it){var d=h('div','np-lg');if(isImg(it.logo)){var im=document.createElement('img');im.alt='';im.src=it.logo;im.onerror=function(){im.remove();d.appendChild(ic(T[it.kind].i));};d.appendChild(im);}else d.appendChild(ic(T[it.kind].i));return d;}
function tgs(it){var f=document.createDocumentFragment();
 if(it.src==='mine'){f.appendChild(h('span','np-tg '+(it.on?'ok':'rd'),it.on?'Activo':'Apagado'));}
 f.appendChild(h('span','np-tg',T[it.kind].n));
 if(it.src==='official')f.appendChild(h('span','np-tg ok','Oficial'));
 else if(it.src==='community'&&it.reviewed)f.appendChild(h('span','np-tg ok','Revisado'));
 else if(it.src==='community')f.appendChild(h('span','np-tg wr','Sin revisar'));
 if(it.auth)f.appendChild(h('span','np-tg','Sesión'));
 return f;}
function norm(){var A=V(),out=[];
 if(S.scope==='mine'){A.get().forEach(function(c){var k=kd(c.kind);out.push({src:'mine',id:c.id,kind:k,name:c.name||'Sin nombre',desc:c.desc||'',logo:c.logo||'',author:c.authorName||(c.officialId?'Equipo de CodeIDE':'Tú'),auth:!!c.requiresAuth,on:A.on(c),raw:c,origin:c.communityId?'Comunidad':(c.officialId?'Oficial':'Propio')});});}
 else if(S.scope==='official'){A.official.forEach(function(c){out.push({src:'official',id:c.id,kind:'api',name:c.name,desc:c.desc||'',logo:'',author:'Equipo de CodeIDE',auth:false,raw:c,reviewed:true});});}
 else{(S.comm||[]).forEach(function(c){var k=kd(c.kind);out.push({src:'community',id:c.id,kind:k,name:c.name,desc:c.description||'',logo:c.logo_url||'',author:c.author_name||'anónimo',auth:!!c.requires_auth,dl:+c.downloads||0,reviewed:c.reviewed===true,raw:c});});out.sort(function(a,b){return b.dl-a.dl;});}
 var q=S.q.toLowerCase();if(q)out=out.filter(function(x){return (x.name+' '+x.desc+' '+x.author).toLowerCase().indexOf(q)>-1;});
 return out;}
function preview(it){var d=h('div','np-pv');d.appendChild(ic(T[it.kind].i));
 var th=null;try{if(it.kind==='mod'){var m=JSON.parse((it.raw&&it.raw.html)||'{}');th=m.theme;}}catch(e){}
 if(th){var cs=['--bg2','--acc','--cyn','--grn'].map(function(k){return th[k];}).filter(Boolean);if(cs.length){var b=h('b');cs.forEach(function(c){var i=h('i');i.style.background=String(c).replace(/[;"<>]/g,'');b.appendChild(i);});d.appendChild(b);if(th['--bg1'])d.style.background=String(th['--bg1']).replace(/[;"<>]/g,'');}}
 return d;}
function card(it,rank){var A=V(),c=h('div','np-c'+(it.src==='mine'&&!it.on?' off':''));c.style.setProperty('--k','var('+T[it.kind].k+')');
 var top=h('div','np-top'),bd=h('div','np-bd'),sd=h('div','np-sd');
 top.appendChild(logo(it));bd.appendChild(h('div','np-nm',it.name));
 var by=h('div','np-by','por '+it.author+(it.dl!=null?' · '+it.dl+' usos':''));bd.appendChild(by);
 var tg=h('div');tg.style.marginTop='6px';tg.appendChild(tgs(it));bd.appendChild(tg);
 top.appendChild(bd);c.appendChild(preview(it));c.appendChild(top);
 if(it.desc){var dd=h('div','np-ds',it.desc);if(S.view==='grid')c.appendChild(dd);else bd.appendChild(dd);}
 if(it.src==='mine'){
  if(it.kind!=='otro')sd.appendChild(sw(it.on,function(on,i){A.toggle(it.id,on).then(function(r){i.checked=!!r;draw();});}));
  if(it.kind!=='otro'){var b=h('button','np-b pri',it.kind==='api'?'Usar':(it.kind==='zip'?'Enviar':'Abrir'));b.disabled=!it.on;b.onclick=function(e){e.stopPropagation();A.touch(it.id);A.run(A.get().find(function(x){return x.id===it.id;})||it.raw);};sd.appendChild(b);}
 }else if(it.src==='official'){var u=h('button','np-b pri','Usar');u.onclick=function(e){e.stopPropagation();A.run(it.raw);};sd.appendChild(u);}
 else{var ins=A.localOf(it.id);var b2=h('button','np-b '+(ins?'':'pri'),ins?'Instalado':'Instalar');b2.disabled=!!ins;b2.onclick=function(e){e.stopPropagation();openDet(it);};sd.appendChild(b2);}
 c.appendChild(sd);
 if(rank)c.appendChild(h('span','np-rk',String(rank)));
 c.onclick=function(){openDet(it);};return c;}
function empty(icon,t){var e=h('div','np-empty');e.appendChild(ic(icon));var p=h('div');p.innerHTML=t;e.appendChild(p);return e;}
function draw(){var box=S.box;if(!box)return;box.innerHTML='';box.className='np-box'+(S.view==='grid'?' np-grid':'');
 var items=norm();
 if(S.scope==='community'&&!navigator.onLine&&!S.comm){box.appendChild(empty('wifi','<b>No tienes internet</b><br>La Comunidad necesita conexión. Tus conectores guardados siguen funcionando.'));return;}
 if(!items.length){var m={mine:'Todavía no tienes conectores.<br>Mira los Oficiales o la Comunidad, o toca Nuevo para crear el tuyo.',official:'Sin resultados.',community:S.loading?'Cargando comunidad…':(V().hasCloud()?'Aún no hay nada publicado aquí.':'La Comunidad estará disponible muy pronto.<br>Mientras tanto usa los Oficiales o crea el tuyo.')};
  box.appendChild(empty(S.scope==='community'?'globe':'hub',S.q?'Nada coincide con “'+S.q.replace(/[<>&]/g,'')+'”.':m[S.scope]));return;}
 if(S.view==='rows'){box.className='np-box';Object.keys(T).forEach(function(k){var g=items.filter(function(x){return x.kind===k;});if(!g.length)return;
  var s=h('div','np-sec',T[k].s);s.appendChild(h('small',null,String(g.length)));box.appendChild(s);var r=h('div','np-car');g.forEach(function(x){r.appendChild(card(x));});box.appendChild(r);});return;}
 if(S.scope==='community'){var s=h('div','np-sec','Más populares');s.appendChild(h('small',null,'por usos'));box.appendChild(s);}
 items.forEach(function(x,i){box.appendChild(card(x,S.scope==='community'&&i<3&&x.dl?i+1:0));});}
function load(){if(S.scope!=='community'){draw();return;}
 if(!navigator.onLine){draw();return;}
 S.loading=true;draw();
 V().fetchCommunity().then(function(l){S.comm=l;S.loading=false;if(S.scope==='community')draw();},function(){S.loading=false;draw();});}
function close(){if(S.root){S.root.remove();S.root=null;}}
function css(){if(document.getElementById('np-css'))return;var s=document.createElement('style');s.id='np-css';s.textContent=CSS;document.head.appendChild(s);}
function open(){css();if(S.root){S.root.style.display='flex';return;}
 var r=h('div');r.id='np';var w=h('div','np-wrap'),hd=h('div','np-hd'),br=h('div','np-brand');br.appendChild(ic('hub'));hd.appendChild(br);hd.appendChild(h('h2',null,'Conectores'));
 var nw=h('button','np-cta');nw.appendChild(ic('plus'));nw.appendChild(h('span',null,'Nuevo'));nw.onclick=function(){wiz();};hd.appendChild(nw);
 var cx=h('button','np-ib');cx.setAttribute('aria-label','Cerrar');cx.appendChild(ic('x'));cx.onclick=close;hd.appendChild(cx);
 var tb=h('div','np-tabs');[['mine','Mis conectores','mine'],['official','Oficiales','official'],['community','Comunidad','globe']].forEach(function(t){var b=h('button','np-tab'+(S.scope===t[0]?' on':''));b.appendChild(ic(t[2]));b.appendChild(h('span',null,t[1]));
  b.onclick=function(){S.scope=t[0];S.q='';[].forEach.call(tb.children,function(x){x.classList.toggle('on',x===b);});if(sin)sin.value='';load();};tb.appendChild(b);});
 var mn=h('div','np-main'),tl=h('div','np-tools'),sr=h('label','np-search');sr.appendChild(ic('search'));var sin=document.createElement('input');sin.placeholder='Buscar';sin.oninput=function(){S.q=sin.value.trim();draw();};sr.appendChild(sin);tl.appendChild(sr);
 var vs=h('div','np-views');['list','grid','rows'].forEach(function(k){var b=h('button',S.view===k?'on':'');b.title={list:'Lista',grid:'Cuadrícula',rows:'Por tipo'}[k];b.setAttribute('aria-label',b.title);b.appendChild(ic(k));b.onclick=function(){S.view=k;try{localStorage.setItem(KEY,k);}catch(e){}[].forEach.call(vs.children,function(x){x.classList.toggle('on',x===b);});draw();};vs.appendChild(b);});tl.appendChild(vs);
 var sc=h('div','np-scroll'),bx=h('div','np-box');sc.appendChild(bx);mn.appendChild(tl);mn.appendChild(sc);
 w.appendChild(hd);w.appendChild(tb);w.appendChild(mn);r.appendChild(w);document.body.appendChild(r);S.root=r;S.box=bx;
 document.addEventListener('keydown',function k(e){if(e.key==='Escape'&&S.root&&!document.querySelector('.np-ov')){close();}if(!S.root)document.removeEventListener('keydown',k);});
 load();}

function ov(){var o=h('div','np-ov'),s=h('div','np-sh');o.appendChild(s);o.onclick=function(e){if(e.target===o)o.remove();};document.body.appendChild(o);s.appendChild(h('div','np-grab'));return {o:o,s:s};}
function perms(it){var r=it.raw||{},k=it.kind,L=[];
 if(k==='mod'){var m=null;try{m=JSON.parse(r.html||'');}catch(e){}
  if(m){var ps=Array.isArray(m.perms)?m.perms:[];ps.forEach(function(p){var q=PERMS[p];L.push({t:q?q[0]:String(p).slice(0,40),risk:q?!!q[1]:true});});
   if(!ps.length)L.push({t:'Solo cambia el aspecto o añade un botón; no pide permisos',risk:0});
   if(m.ai&&m.ai.endpoint)L.push({t:'Habla con '+(host(m.ai.endpoint)||'tu IA local'),risk:1});}}
 else if(k==='api'){var u=String(r.endpoint_url||r.url||'').replace(/\{\{[^}]*\}\}/g,'x');L.push({t:'Llama a '+(host(u)||'un servicio externo'),risk:1});L.push({t:'Le envía el texto o archivo que elijas',risk:1});}
 else if(k==='zip'){L.push({t:'Envía todo tu proyecto (.zip) a '+(host(r.endpoint_url||r.url)||'un servicio externo'),risk:1});}
 else if(k==='html'){L.push({t:'Se abre en pantalla y solo ve el texto que tú le des',risk:0});}
 return L;}
function openDet(it){var A=V(),o=ov(),s=o.s,mineRaw=it.src==='mine'?it.raw:null;
 function done(){o.o.remove();}
 var hero=h('div','np-hero'),inf=h('div');inf.style.cssText='flex:1;min-width:0';
 var lg=logo(it);lg.style.setProperty('--k','var('+T[it.kind].k+')');hero.appendChild(lg);
 inf.appendChild(h('h3',null,it.name));var by=h('div','np-by','por '+it.author);by.style.fontSize='12.5px';inf.appendChild(by);var tg=h('div');tg.style.marginTop='8px';tg.appendChild(tgs(it));inf.appendChild(tg);hero.appendChild(inf);
 var x=h('button','np-ib');x.appendChild(ic('x'));x.onclick=done;hero.appendChild(x);s.appendChild(hero);
 var st=h('div','np-st');[[T[it.kind].n,'tipo'],[it.dl!=null?it.dl:(it.origin||'—'),it.dl!=null?'usos':'origen'],[it.src==='community'?(it.reviewed?'Revisado':'Sin revisar'):(it.src==='official'?'Oficial':'Tuyo'),'estado']].forEach(function(a){var d=h('div');d.appendChild(h('b',null,String(a[0])));d.appendChild(h('span',null,a[1]));st.appendChild(d);});s.appendChild(st);
 if(it.src==='community'){var nt=h('div','np-note'+(it.reviewed?' ok':''));nt.appendChild(ic(it.reviewed?'official':'warn'));nt.appendChild(h('div',null,it.reviewed?'Revisado por el equipo de CodeIDE. Aun así, mira lo que puede hacer antes de instalarlo.':'Todavía no lo revisó nadie. Mira con calma lo que puede hacer antes de instalarlo: lo marcado en amarillo es lo más delicado.'));s.appendChild(nt);}
 var P=perms(it);if(P.length){s.appendChild(h('div','np-h','Lo que puede hacer'));var pb=h('div','np-bx');pb.style.padding='4px 12px';P.forEach(function(p){var r=h('div','np-pm'+(p.risk?' risk':''));r.appendChild(ic(p.risk?'warn':'check'));r.appendChild(h('span',null,p.t));pb.appendChild(r);});s.appendChild(pb);}
 s.appendChild(h('div','np-h','Descripción'));s.appendChild(h('div','np-bx',it.desc||'Sin descripción.'));
 var shots=(it.src==='community'?it.raw.shots:(mineRaw&&mineRaw.shots))||[];shots=shots.filter(isImg).slice(0,6);
 if(shots.length){s.appendChild(h('div','np-h','Ejemplos'));var g=h('div','np-gal');shots.forEach(function(u){var im=document.createElement('img');im.src=u;im.alt='';g.appendChild(im);});s.appendChild(g);}
 var code=(it.kind==='html'||it.kind==='mod')?String((it.raw&&it.raw.html)||''):'';
 if(code){var dt=document.createElement('details');dt.style.marginTop='12px';var sm=h('summary',null,'Ver el código ('+code.length+' caracteres)');sm.style.cssText='cursor:pointer;font-size:12.5px;color:var(--t2)';dt.appendChild(sm);dt.appendChild(h('pre','np-code',code.slice(0,40000)));s.appendChild(dt);}
 s.appendChild(h('div','np-h','Datos'));
 [['Autor',it.author],['Origen',it.src==='community'?'Comunidad':(it.src==='official'?'Oficial':it.origin)],['Identificador',it.id]].forEach(function(a){var r=h('div','np-row');r.appendChild(h('span',null,a[0]));r.appendChild(h('b',null,String(a[1])));s.appendChild(r);});
 var act=h('div','np-act');s.appendChild(act);
 function rep(id){var b=h('button','np-lk','Denunciar este conector');b.onclick=function(){try{window.cxReport({kind:'connector',id:id,name:it.name,source:'cide'});}catch(e){}};s.appendChild(b);}
 if(it.src==='mine'){
  var c=mineRaw;
  if(it.kind!=='otro'){var go=h('button','np-b pri',it.kind==='api'?'Usar':(it.kind==='zip'?'Enviar proyecto':'Abrir'));go.style.setProperty('--k','var('+T[it.kind].k+')');go.disabled=!it.on;go.onclick=function(){done();A.touch(c.id);A.run(A.get().find(function(y){return y.id===c.id;})||c);};act.appendChild(go);}
  var ed=h('button','np-b','Editar');ed.onclick=function(){done();wiz(c.id);};act.appendChild(ed);
  if(it.kind!=='otro')act.appendChild(sw(it.on,function(on,i){A.toggle(c.id,on).then(function(r){i.checked=!!r;draw();});}));
  if(c.api&&c.api.ui&&c.api.ui.length){var cf=h('button','np-b');cf.appendChild(ic('gear'));cf.appendChild(h('span',null,'Ajustes'));cf.onclick=function(){A.settings(c);};act.appendChild(cf);}
  if(A.hasKey(c.id)){var fk=h('button','np-b','Olvidar clave');fk.onclick=function(){A.forgetKey(c.id);fk.remove();tt('Clave borrada: te la pediré la próxima vez');};act.appendChild(fk);}
  if(c.communityId)rep(c.communityId);
 }else if(it.src==='official'){
  var u=h('button','np-b pri','Usar');u.onclick=function(){done();A.run(it.raw);};act.appendChild(u);
  var ad=h('button','np-b','Agregar a mis conectores');ad.onclick=function(){if(A.addOfficial(it.raw)){tt('Guardado en Mis conectores','var(--grn)');}else tt('Ya está en Mis conectores','var(--ylw)');};act.appendChild(ad);
 }else{
  function paint(){act.innerHTML='';var l=A.localOf(it.id);
   if(l){act.appendChild(sw(A.on(l),function(on,i){A.toggle(l.id,on).then(function(r){i.checked=!!r;paint();draw();});}));act.appendChild(h('span','np-by',A.on(l)?'Instalado y activo.':'Instalado. Enciéndelo para usarlo.'));return;}
   var b=h('button','np-b '+(it.reviewed?'acc':'dng'),it.reviewed?'Instalar':'Instalar de todos modos');b.onclick=function(){A.install(it.raw);tt('Instalado. Enciéndelo para usarlo.','var(--grn)');paint();draw();};act.appendChild(b);}
  paint();rep(it.id);
 }
}

var NEON='{"cide_mod":1,"name":"Mi diseño","type":"theme","icon":"M","author":"Yo","desc":"Colores propios para la app.","theme":{"--acc":"#ff2bd6","--acc2":"#c21fa0","--cyn":"#27f5ff"},"skin":".mb{border-radius:10px}"}';
function fld(l,el,help){var d=h('div','np-f');if(l)d.appendChild(h('label',null,l));d.appendChild(el);if(help)d.appendChild(h('small',null,help));return d;}
function tin(v,ph){var e=document.createElement('input');e.type='text';e.value=v||'';if(ph)e.placeholder=ph;return e;}
function tar(v,rows,ph){var e=document.createElement('textarea');e.rows=rows||4;e.value=v||'';if(ph)e.placeholder=ph;return e;}
function sel(opts,v){var e=document.createElement('select');opts.forEach(function(o){var p=document.createElement('option');p.value=o[0];p.textContent=o[1];e.appendChild(p);});e.value=v;return e;}
function ck(l,v){var d=h('label','np-ck'),i=document.createElement('input');i.type='checkbox';i.checked=!!v;d.appendChild(i);d.appendChild(h('span',null,l));d.i=i;return d;}
function pick(cb){var f=document.createElement('input');f.type='file';f.accept='image/png,image/jpeg,image/webp,image/gif';f.onchange=function(){var x=f.files&&f.files[0];if(!x)return;if(x.size>10485760){tt('La foto pesa demasiado (máx. 10 MB)','var(--ylw)');return;}cb(x);};f.click();}
function wiz(id){var A=V(),c=id?A.get().find(function(x){return x.id===id;}):null,w=ov(),s=w.s;
 var d={step:c?2:1,type:c?kd(c.kind):'',name:c?c.name:'',desc:c?c.desc||'':'',logo:c?c.logo||'':'',url:c?c.url||'':'',html:c?c.html||'':'',auth:!!(c&&c.requiresAuth),shots:(c&&c.shots?c.shots.slice(0,4):[]),api:(c&&c.api)||{},pub:!!(c&&c.publishedId)};
 var body=h('div');function R(){s.innerHTML='';s.appendChild(h('div','np-grab'));
  var hd=h('div');hd.style.cssText='display:flex;align-items:center;gap:10px;margin-bottom:6px';
  hd.appendChild(h('h3',null,c?'Editar conector':'Nuevo conector')).style.cssText='margin:0;flex:1;font:700 18px Syne,system-ui,sans-serif';
  var x=h('button','np-ib');x.appendChild(ic('x'));x.onclick=function(){w.o.remove();};hd.appendChild(x);s.appendChild(hd);
  var st=h('div','np-steps');for(var i=1;i<=3;i++)st.appendChild(h('i',i<=d.step?'on':''));s.appendChild(st);
  [null,S1,S2,S3][d.step]();}
 function nav(back,nextLabel,next,danger){var a=h('div','np-act');if(back){var b=h('button','np-b');b.appendChild(ic('back'));b.appendChild(h('span',null,'Atrás'));b.onclick=back;a.appendChild(b);}
  if(danger){var dl=h('button','np-b dng');dl.appendChild(ic('trash'));dl.appendChild(h('span',null,'Eliminar'));dl.onclick=danger;a.appendChild(dl);}
  var n=h('button','np-b acc',nextLabel);n.onclick=next;a.appendChild(n);s.appendChild(a);return n;}
 function S1(){s.appendChild(h('div','np-h','¿Qué quieres crear?'));
  Object.keys(T).forEach(function(k){var b=h('button','np-opt'+(d.type===k?' sel':'')),l=h('div','np-lg');l.style.setProperty('--k','var('+T[k].k+')');l.appendChild(ic(T[k].i));var t=h('div');t.style.flex='1';t.appendChild(h('b',null,T[k].n));t.appendChild(h('em',null,T[k].d));b.appendChild(l);b.appendChild(t);b.onclick=function(){d.type=k;R();};s.appendChild(b);});
  var n=nav(null,'Siguiente',function(){if(!d.type){tt('Elige un tipo','var(--ylw)');return;}d.step=2;R();});}
 function S2(){var k=d.type,f=[];
  var nm=tin(d.name,'Nombre'),ds=tar(d.desc,k==='otro'?6:3,k==='otro'?'Cuéntanos qué hiciste, para qué sirve y cómo se usa…':'Qué hace, en pocas palabras'),lgI=tin(d.logo&&!/^data:/.test(d.logo)?d.logo:'','https://… (opcional)');
  s.appendChild(fld('Nombre',nm));s.appendChild(fld(k==='otro'?'Cuéntanos qué hiciste':'Descripción',ds));
  var lr=h('div');lr.style.cssText='display:flex;gap:10px;align-items:center;margin-bottom:12px';var pv=h('div','np-lg');pv.style.cssText='--k:var(--acc);width:52px;height:52px';
  function pl(){pv.innerHTML='';if(isImg(d.logo)){var im=document.createElement('img');im.src=d.logo;pv.appendChild(im);}else pv.appendChild(ic(T[k].i));}pl();
  var up=h('button','np-b');up.appendChild(ic('img'));up.appendChild(h('span',null,'Subir logo'));up.onclick=function(){pick(function(x){A.photo(x,128).then(function(u){d.logo=u;pl();},function(){tt('No pude leer esa foto','var(--red)');});});};
  lr.appendChild(pv);lr.appendChild(up);var lw=h('div','np-f');lw.appendChild(h('label',null,'Logo'));lw.appendChild(lr);s.appendChild(lw);
  var url,au,mth,out,hdr,bdy,pth,uij,html,tst;
  if(k==='zip'||k==='api'){url=tin(d.url,'https://…');s.appendChild(fld(k==='api'?'Dirección del servicio':'Dirección que recibe el proyecto',url,k==='api'?'Usa {{variables}} donde quieras que se escriba algo. {{apikey}} es la clave de cada usuario: nunca se publica.':'Se enviará el proyecto como .zip (campo "archivo", POST).'));}
  if(k==='api'){var a=d.api||{};
   mth=sel([['GET','GET'],['POST','POST'],['PUT','PUT']],a.method||'GET');out=sel([['auto','Detectar solo'],['show','Mostrar texto'],['image','Imagen'],['audio','Sonido'],['css','Tema (CSS)'],['js','Plugin (JS)'],['insert','Insertar en el editor'],['newfile','Archivo nuevo'],['download','Descargar']],a.output||'auto');
   var r2=h('div');r2.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:10px';r2.appendChild(fld('Método',mth));r2.appendChild(fld('Qué hacer con la respuesta',out));s.appendChild(r2);
   hdr=tar(a.headers,3,'Cabecera: valor');bdy=tar(a.body,3);pth=tin(a.path,'datos.resultado');uij=tar((a.ui&&a.ui.length)?JSON.stringify(a.ui,null,1):'',3,'[ {"key":"idioma","label":"Idioma","type":"select","options":["es","en"]} ]');
   var dt=document.createElement('details');dt.style.marginBottom='12px';var sm=h('summary',null,'Opciones avanzadas');sm.style.cssText='cursor:pointer;font-size:12.5px;color:var(--t2);margin-bottom:10px';dt.appendChild(sm);
   dt.appendChild(fld('Cabeceras',hdr));dt.appendChild(fld('Cuerpo',bdy));dt.appendChild(fld('Ruta del resultado',pth));dt.appendChild(fld('Panel de ajustes (JSON)',uij));s.appendChild(dt);
   au=ck('Requiere iniciar sesión',d.auth);s.appendChild(au);
   tst=h('button','np-b','Probar');tst.style.marginBottom='12px';tst.onclick=function(){if(!A.secure(url.value.trim())){tt('Escribe primero una dirección https://…','var(--ylw)');return;}A.test({id:'__prueba',_test:true,kind:'api',name:nm.value.trim()||'Prueba',url:url.value.trim(),api:{method:mth.value,output:out.value,headers:hdr.value.trim(),body:bdy.value.trim(),path:pth.value.trim(),ui:(function(){try{var t=uij.value.trim();return t?JSON.parse(t):[];}catch(e){return [];}})()}});};s.appendChild(tst);}
  if(k==='zip'){au=ck('Requiere iniciar sesión',d.auth);s.appendChild(au);}
  if(k==='html'||k==='mod'){html=tar(d.html,8,k==='mod'?'{"cide_mod":1, …}':'<!doctype html>…');
   s.appendChild(fld(k==='mod'?'JSON del mod':'Código HTML',html,k==='mod'?'Un mod es un JSON que incluye "cide_mod":1. Puede traer diseño, botón de menú, herramienta o IA local.':'Máximo 300 KB. Sin internet; recibe solo el texto que el usuario le dé.'));
   var rw=h('div','np-act');rw.style.marginTop='0';rw.style.marginBottom='12px';var ex=h('button','np-b','Ver ejemplo');ex.onclick=function(){html.value=k==='mod'?NEON:A.sample;};rw.appendChild(ex);
   if(k==='html'){var cp=h('button','np-b','Copiar archivo abierto');cp.onclick=function(){var t=A.activeHtml();if(t==null){tt('Abre primero un archivo .html en el editor','var(--ylw)');return;}html.value=t;tt('HTML copiado','var(--grn)');};rw.appendChild(cp);}s.appendChild(rw);}
  s.appendChild(h('div','np-h','Imágenes de ejemplo (opcional)'));var sh=h('div','np-shots');
  function ps(){sh.innerHTML='';d.shots.forEach(function(u,i){var b=h('div','np-shot has'),im=document.createElement('img');im.src=u;b.appendChild(im);var q=h('u','','×');q.onclick=function(){d.shots.splice(i,1);ps();};b.appendChild(q);sh.appendChild(b);});
   if(d.shots.length<4){var ad=h('button','np-shot');ad.appendChild(ic('plus'));ad.onclick=function(){pick(function(x){A.photo(x,640).then(function(u){d.shots.push(u);ps();},function(){tt('No pude leer esa imagen','var(--red)');});});};sh.appendChild(ad);}}ps();s.appendChild(sh);
  function grab(){d.name=nm.value.trim();d.desc=ds.value.trim();if(lgI.value.trim())d.logo=lgI.value.trim();if(url)d.url=url.value.trim();if(au)d.auth=au.i.checked;if(html)d.html=html.value;
   if(k==='api')d.api={method:mth.value,output:out.value,headers:hdr.value.trim(),body:bdy.value.trim(),path:pth.value.trim(),uiTxt:uij.value.trim()};}
  var lgw=fld('O enlace del logo',lgI);s.insertBefore(lgw,lw.nextSibling);
  nav(c?null:function(){grab();d.step=1;R();},'Siguiente',function(){grab();
   if(!d.name){tt('Ponle un nombre','var(--ylw)');return;}
   if(k==='otro'&&d.desc.length<10){tt('Cuéntanos un poco más qué hiciste','var(--ylw)');return;}
   if((k==='zip'||k==='api')&&!A.secure(d.url)){tt('La dirección debe empezar con https://','var(--ylw)');return;}
   if(k==='html'||k==='mod'){if(!d.html.trim()){tt(k==='mod'?'Pega el JSON de tu mod':'Pega el HTML de tu mini-app','var(--ylw)');return;}
    if(k==='mod'){try{var jm=JSON.parse(d.html);if(!jm||jm.cide_mod!==1)throw 0;}catch(e){tt('Un mod es un JSON que incluye "cide_mod":1','var(--ylw)',5000);return;}}
    if(d.html.length>A.max){tt('El contenido es muy grande (máx. 300 KB)','var(--ylw)');return;}}
   if(k==='api'&&d.api.uiTxt){try{JSON.parse(d.api.uiTxt);}catch(e){tt('El panel de ajustes no es un JSON válido','var(--ylw)',5000);return;}}
   d.step=3;R();},c?function(){if(!confirm('¿Eliminar este conector?'))return;A.remove(c);w.o.remove();tt('Conector eliminado','var(--ylw)');draw();}:null);}
 function S3(){var k=d.type;s.appendChild(h('div','np-h','Así se verá'));
  var it={src:'community',kind:k,name:d.name,desc:d.desc,logo:d.logo,author:(A.user()&&A.user().displayName)||'tú',auth:d.auth,dl:0,raw:{}};var pb=h('div','np-box');pb.appendChild(card(it));pb.firstChild.style.pointerEvents='none';s.appendChild(pb);
  var cb=ck(k==='otro'?'Publicar en la Comunidad para que otros lo vean':'Publicar en la Comunidad',d.pub);cb.style.marginTop='14px';
  if(!A.hasCloud()){cb.i.disabled=true;cb.i.checked=false;}s.appendChild(cb);
  if(!A.hasCloud())s.appendChild(h('small',null,'Publicar estará disponible muy pronto. Se guarda en tu dispositivo.')).style.cssText='display:block;color:var(--t3);margin:-6px 0 12px';
  s.appendChild(h('div','np-h','Cómo lo consiguen los demás'));
  [['free','free','Gratis','Cualquiera lo instala sin costo.',0],['ad','ad','Desbloquear con anuncio','Pronto',1],['paid','tag','Precio fijo','Pronto',1]].forEach(function(o){var b=h('button','np-opt'+(o[0]==='free'?' sel':'')),l=h('div','np-lg');l.style.setProperty('--k','var(--acc)');l.appendChild(ic(o[1]));var t=h('div');t.appendChild(h('b',null,o[2]));t.appendChild(h('em',null,o[3]));b.appendChild(l);b.appendChild(t);b.disabled=!!o[4];s.appendChild(b);});
  nav(function(){d.pub=cb.i.checked;d.step=2;R();},cb.i.checked?'Guardar y publicar':'Guardar',function(){d.pub=cb.i.checked;save();});
  cb.i.onchange=function(){s.querySelector('.np-act .np-b.acc').textContent=cb.i.checked?'Guardar y publicar':'Guardar';};}
 function save(){var k=d.type,list=A.get(),prev=c,u=A.user();
  var data={id:c?c.id:'conn_'+Date.now(),kind:k,name:d.name,desc:d.desc,url:d.url,logo:d.logo,requiresAuth:!!d.auth,communityId:prev?prev.communityId:null};
  if(k==='html'||k==='mod'){data.html=d.html;data.url='';data.requiresAuth=false;if(k==='mod'&&prev&&prev.modId&&prev.html!==d.html){data.modId='';A.mod('remove',prev);}}
  if(k==='otro'){data.url='';data.requiresAuth=false;}
  data.shots=d.shots.slice(0,4);data.authorName=(prev&&prev.authorName)||(u&&u.displayName)||'';data.created=(prev&&prev.created)||Date.now();
  if(prev){data.lastUsed=prev.lastUsed;if(prev.enabled!==undefined)data.enabled=prev.enabled;Object.keys(prev).forEach(function(q){if(!(q in data)&&q!=='api'&&q!=='html')data[q]=prev[q];});if(prev.communityId&&prev.url!==data.url)delete data._consented;}
  if(k==='api'){var ui=[];try{ui=d.api.uiTxt?JSON.parse(d.api.uiTxt):[];}catch(e){}
   data.api=A.sanitize({method:d.api.method,output:d.api.output,headers:d.api.headers,body:d.api.body,path:d.api.path,ui:ui});
   if(d.pub){var lk=A.leak(data);if(lk){tt('No se publicó: parece que pegaste una clave real ('+lk+'). Usa {{apikey}}.','var(--red)',6000);return;}}}
  var ix=prev?list.findIndex(function(q){return q.id===prev.id;}):-1;if(ix>=0)list[ix]=data;else list.push(data);A.save(list);
  function fin(){w.o.remove();draw();}
  if(d.pub&&u&&!A.hasCloud()){tt('Se guardó en tu dispositivo. La nube todavía no está conectada.','var(--ylw)',5000);fin();}
  else if(d.pub&&u){A.publish(data).then(function(pid){if(pid){data.publishedId=pid;var l2=A.get(),j=l2.findIndex(function(q){return q.id===data.id;});if(j>=0){l2[j]=data;A.save(l2);}}tt('Guardado y publicado en la Comunidad','var(--grn)');fin();},function(er){tt('Se guardó en tu dispositivo, pero no se pudo publicar: '+((er&&er.message)||er),'var(--ylw)',5000);fin();});}
  else if(d.pub&&!u){tt('Se guardó. Inicia sesión para publicarlo.','var(--ylw)',5000);fin();}
  else if(!d.pub&&prev&&prev.publishedId&&A.hasCloud()){A.unpublish(prev.publishedId);delete data.publishedId;var l3=A.get(),j3=l3.findIndex(function(q){return q.id===data.id;});if(j3>=0){l3[j3]=data;A.save(l3);}tt('Guardado (quitado de la Comunidad)','var(--grn)');fin();}
  else{tt('Conector guardado','var(--grn)');fin();}}
 R();}
U.panel={open:open,close:close};
})();}catch(e){window.CMODERR=e;}
