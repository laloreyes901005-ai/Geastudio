/* LÓGICA: no tocar si solo cambias el diseño */
var KEY="gea_matriculas";
function load(){try{return JSON.parse(localStorage.getItem(KEY)||"[]")}catch(e){return[]}}
function save(a){try{localStorage.setItem(KEY,JSON.stringify(a));return true}catch(e){return false}}

function shrink(f){return createImageBitmap(f).then(function(b){var s=Math.min(1,1200/Math.max(b.width,b.height)),c=document.createElement("canvas");c.width=Math.round(b.width*s);c.height=Math.round(b.height*s);c.getContext("2d").drawImage(b,0,0,c.width,c.height);return new Promise(function(ok,no){c.toBlob(function(x){x?ok(x):no()},"image/jpeg",.72)})})}
function idb(){return new Promise(function(ok,no){var o=indexedDB.open("gea_dni",1);o.onupgradeneeded=function(){o.result.createObjectStore("f")};o.onsuccess=function(){ok(o.result)};o.onerror=no})}
function tx(m,fn){return idb().then(function(d){return new Promise(function(ok,no){var t=d.transaction("f",m),r=fn(t.objectStore("f"));t.oncomplete=function(){ok(r&&r.result)};t.onerror=no})})}
function putPhoto(id,p){return tx("readwrite",function(s){return s.put(p,id)})}
function getPhoto(id){return tx("readonly",function(s){return s.get(id)})}
function delPhoto(id){return tx("readwrite",function(s){return s.delete(id)}).catch(function(){})}
var dlg=document.getElementById("dlg"),urls=[];
function closeDlg(){urls.forEach(URL.revokeObjectURL);urls=[];document.getElementById("dbody").textContent="";if(dlg.close)dlg.close()}
document.getElementById("dx").onclick=closeDlg;
function showPhoto(r){
 getPhoto(r.id).then(function(p){
  var bd=document.getElementById("dbody");bd.textContent="";
  [["frente","Frente"],["dorso","Dorso"]].forEach(function(k){
   if(!p||!p[k[0]])return;var u=URL.createObjectURL(p[k[0]]);urls.push(u);
   var w=document.createElement("div"),i=document.createElement("img"),a=document.createElement("a");
   i.src=u;i.alt="DNI "+k[1];a.href=u;a.download="dni-"+k[0]+"-"+r.doc+".jpg";a.textContent="Descargar "+k[1].toLowerCase();a.className="btn sm";
   w.append(i,a);bd.append(w);
  });
  if(!bd.firstChild)bd.textContent="No hay fotos guardadas.";
  if(dlg.showModal)dlg.showModal();
 }).catch(function(){alert("No se pudieron abrir las fotos en este navegador.")});
}
var data=load(),f=document.getElementById("f"),sel=document.getElementById("sel"),err=document.getElementById("err"),q=document.getElementById("q");
COURSES.forEach(function(c){var o=document.createElement("option");o.textContent=c;sel.append(o)});
function render(){
 var t=q.value.trim().toLowerCase(),tb=document.getElementById("rows");tb.textContent="";
 var list=data.filter(function(r){return !t||[r.nombre,r.doc,r.curso].join(" ").toLowerCase().indexOf(t)>-1});
 list.slice().reverse().forEach(function(r){
  var tr=document.createElement("tr");
  [r.fecha,r.nombre,r.doc,r.curso,r.hor,r.tel].forEach(function(v){var td=document.createElement("td");td.textContent=v||"";tr.append(td)});
  var tp=document.createElement("td");
  if(r.foto){var v=document.createElement("button");v.type="button";v.className="del";v.textContent="Ver";v.onclick=function(){showPhoto(r)};tp.append(v)}else tp.textContent="—";
  tr.append(tp);
  var td=document.createElement("td"),b=document.createElement("button");
  b.className="del";b.type="button";b.textContent="Eliminar";
  b.onclick=function(){
   if(b.dataset.ok){data=data.filter(function(x){return x.id!==r.id});save(data);if(r.foto)delPhoto(r.id);render()}
   else{b.dataset.ok=1;b.textContent="¿Seguro?";setTimeout(function(){b.textContent="Eliminar";delete b.dataset.ok},3000)}
  };
  td.append(b);tr.append(td);tb.append(tr);
 });
 document.getElementById("cnt").textContent="("+data.length+")";
 document.getElementById("empty").style.display=list.length?"none":"block";
}
f.onsubmit=async function(ev){
 ev.preventDefault();
 if(!f.checkValidity()){err.textContent="Completa nombre, documento, teléfono y curso.";return}
 var d=new FormData(f),r={id:Date.now(),fecha:new Date().toLocaleDateString("es-AR")},warn="";
 ["nombre","doc","nac","tel","mail","curso","hor","obs"].forEach(function(k){r[k]=(d.get(k)||"").trim()});
 var fr=document.getElementById("dnif").files[0],dv=document.getElementById("dnid").files[0];
 if(fr||dv){try{var p={};if(fr)p.frente=await shrink(fr);if(dv)p.dorso=await shrink(dv);await putPhoto(r.id,p);r.foto=1}catch(e){warn=" (las fotos no se pudieron guardar)"}}
 data.push(r);
 if(!save(data)){err.textContent="No se pudo guardar en este navegador. Descarga el CSV ahora.";render();return}
 f.reset();render();
 var ob=document.getElementById("okban");
 ob.textContent="🌹 "+CONFIRMA.replace("{nombre}",r.nombre).replace("{curso}",r.curso)+warn;
 ob.hidden=false;ob.scrollIntoView({behavior:"smooth",block:"center"});
 clearTimeout(window.obT);window.obT=setTimeout(function(){ob.hidden=true},9000);
};
q.oninput=render;
document.getElementById("csv").onclick=function(){
 var h=["Fecha","Nombre","Documento","Nacimiento","Teléfono","Correo","Curso","Horario","Observaciones"],k=["fecha","nombre","doc","nac","tel","mail","curso","hor","obs"];
 function e(v){return '"'+String(v||"").replace(/"/g,'""')+'"'}
 var s="\ufeff"+h.join(",")+"\n"+data.map(function(r){return k.map(function(x){return e(r[x])}).join(",")}).join("\n");
 var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([s],{type:"text/csv;charset=utf-8"}));
 a.download="matriculas-gea-studio.csv";document.body.append(a);a.click();a.remove();
};
render();

var ar=document.getElementById("areas");
AREAS.forEach(function(x){
 var b=document.createElement("div");b.className="banner";
 var h=document.createElement("h3");h.textContent=x.a;b.append(h);
 var w=document.createElement("div");w.className="chips";
 x.c.forEach(function(n){var it=document.createElement("div");it.className="citem";
  var c=document.createElement("button");c.type="button";c.className="chip";c.textContent=n;
  c.onclick=function(){sel.value=n;location.hash="matricula"};it.append(c);
  if(typeof DESCR!=="undefined"&&DESCR[n]){var p=document.createElement("p");p.textContent=DESCR[n];it.append(p)}
  w.append(it)});
 b.append(w);ar.append(b);
});
document.getElementById("qcsv").addEventListener("click",function(){document.getElementById("csv").click()});
var bg=document.getElementById("bg"),mn=document.getElementById("menu");
bg.onclick=function(){var o=mn.classList.toggle("open");bg.setAttribute("aria-expanded",o)};
mn.onclick=function(e){if(e.target.tagName==="A"){mn.classList.remove("open");bg.setAttribute("aria-expanded",false)}};

document.getElementById("bt").textContent=BANNER.t;
document.getElementById("bm").textContent=BANNER.m;
