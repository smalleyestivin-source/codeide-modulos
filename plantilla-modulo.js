/* ══ PLANTILLA DE MÓDULO NUEVO ══
   Copia este archivo, cámbiale el nombre (ejemplo: traductor.js) y rellénalo.
   Después agrégalo a manifest.json (ver README.md).

   Reglas para que se vea y funcione igual que el resto de la app:
   1) Usa SIEMPRE las variables de color: var(--bg1), var(--t1), var(--acc)…
      Nunca colores fijos, así se adapta a cualquier tema del usuario.
   2) Rellena el contenedor al 100% (width:100%; height:100%). El tamaño lo
      decide CodeIDE.html (pantalla completa, flotante, tablet…).
   3) Todo dentro de esta función, para no ensuciar el resto de la app.
   4) Si necesitas internet, no lo des por hecho: captura el error de fetch
      y muestra "Necesitas internet".

   SEGUNDO PLANO (videos, música, descargas…):
   Lo que debe seguir funcionando cuando el usuario sale de la pantalla NO se
   guarda en el contenedor que recibe montar(). Se crea en
   CodeIDE.anfitrion('nombre'), que nunca se destruye. Así:
     - ocultar()  → solo esconde la pantalla; el video sigue sonando.
     - mostrar()  → vuelve a mostrarla, con el video donde iba.
     - cerrar()   → ahora sí lo detiene y lo quita (cuando el usuario lo cierra).
*/
(function(){
  var raiz=null;

  function montar(contenedor){
    raiz=contenedor;
    raiz.innerHTML=
      '<div style="width:100%;height:100%;background:var(--bg1);color:var(--t1);padding:12px;box-sizing:border-box">'+
        'Hola desde el módulo nuevo'+
      '</div>';
  }

  // Salir de la pantalla: esconder, NO destruir lo que corre en segundo plano.
  function ocultar(){ if(raiz)raiz.style.display='none'; }
  function mostrar(){ if(raiz)raiz.style.display=''; }

  // Cierre definitivo: aquí sí se detiene todo y se limpia.
  function cerrar(){
    if(raiz)raiz.innerHTML='';
    raiz=null;
  }

  // Si calculas colores con JS, vuelve a pintarlos cuando cambie el tema:
  // CodeIDE.alCambiarTema(function(){ /* repintar */ });

  CodeIDE.registrar('nombre-del-modulo',{montar:montar,ocultar:ocultar,mostrar:mostrar,cerrar:cerrar});
})();
