document.getElementById("btn").addEventListener("click",function(){
  console.log("¡Hola desde Code IDE!");
  this.textContent="¡Funcionando!";
  setTimeout(function(){
    document.getElementById("btn").textContent="Haz clic";
  },1500);
});