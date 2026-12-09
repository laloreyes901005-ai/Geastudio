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
function norm(s){return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()}
function digits(s){return String(s||"").replace(/\D/g,"")}
function docKey(s){return norm(s).replace(/[^a-z0-9]/g,"")}
function waLink(t){var n=digits(t);if(n.length<8)return"";if(String(t).trim().charAt(0)!=="+"&&n.indexOf("54")!==0)n="549"+n.replace(/^0/,"");return"https://wa.me/"+n}
var editing=null,send=document.getElementById("send"),cancel=document.getElementById("cancel");
function endEdit(){editing=null;f.reset();err.textContent="";send.textContent="Registrar matrícula";cancel.hidden=true}
cancel.onclick=endEdit;
function startEdit(r){
 f.reset();editing=r.id;err.textContent="";
 ["nombre","doc","nac","tel","mail","curso","hor","obs"].forEach(function(k){
  var el=f.elements[k],v=r[k]||"";
  if(el.tagName==="SELECT"&&v&&![].some.call(el.options,function(o){return o.value===v})){var o=document.createElement("option");o.textContent=v;el.append(o)}
  el.value=v});
 send.textContent="Guardar cambios";cancel.hidden=false;f.scrollIntoView({behavior:"smooth"});
}
function render(){
 var t=norm(q.value.trim()),tb=document.getElementById("rows");tb.textContent="";
 var list=data.filter(function(r){return !t||norm([r.nombre,r.doc,r.curso].join(" ")).indexOf(t)>-1});
 list.slice().reverse().forEach(function(r){
  var tr=document.createElement("tr");
  ["Fecha","Nombre","Documento","Curso","Horario","Teléfono"].forEach(function(label,i){
   var key=["fecha","nombre","doc","curso","hor","tel"][i],td=document.createElement("td"),w=key==="tel"&&waLink(r.tel);
   td.dataset.l=label;
   if(w){var a=document.createElement("a");a.href=w;a.target="_blank";a.rel="noopener";a.textContent=r.tel;a.title="Abrir WhatsApp";td.append(a)}else td.textContent=r[key]||"";
   tr.append(td)});
  var tp=document.createElement("td");tp.dataset.l="DNI";
  if(r.foto){var v=document.createElement("button");v.type="button";v.className="del";v.textContent="Ver";v.onclick=function(){showPhoto(r)};tp.append(v)}else tp.textContent="—";
  tr.append(tp);
  var td=document.createElement("td"),b=document.createElement("button");
  b.className="del";b.type="button";b.textContent="Eliminar";
  b.onclick=function(){
   if(b.dataset.ok){data=data.filter(function(x){return x.id!==r.id});save(data);if(r.foto)delPhoto(r.id);if(editing===r.id)endEdit();render()}
   else{b.dataset.ok=1;b.textContent="¿Seguro?";setTimeout(function(){b.textContent="Eliminar";delete b.dataset.ok},3000)}
  };
  var ed=document.createElement("button");ed.type="button";ed.className="del";ed.textContent="Editar";ed.onclick=function(){startEdit(r)};
  td.className="rowacts";td.append(ed,b);tr.append(td);tb.append(tr);
 });
 document.getElementById("cnt").textContent="("+data.length+")";
 document.getElementById("empty").style.display=list.length?"none":"block";
}
f.onsubmit=async function(ev){
 ev.preventDefault();
 var d=new FormData(f),v={};
 ["nombre","doc","nac","tel","mail","curso","hor","obs"].forEach(function(k){v[k]=(d.get(k)||"").trim()});
 if(!v.nombre||!v.doc||!v.tel||!v.curso){err.textContent="Completa nombre, documento, teléfono y curso.";return}
 if(!f.checkValidity()){err.textContent="Revisa el correo y la fecha.";return}
 var id=editing,old=data.find(function(x){return x.id===id});
 if(data.some(function(x){return x.id!==id&&docKey(x.doc)===docKey(v.doc)&&x.curso===v.curso})&&!confirm("Ese documento ya está registrado en "+v.curso+". ¿Guardar igual?"))return;
 err.textContent="";send.disabled=true;cancel.disabled=true;
 var r=Object.assign({},old||{id:Date.now(),fecha:new Date().toLocaleDateString("es-AR")},v),warn="";
 var fr=document.getElementById("dnif").files[0],dv=document.getElementById("dnid").files[0];
 if(fr||dv){try{var p=(old&&old.foto&&await getPhoto(r.id))||{};if(fr)p.frente=await shrink(fr);if(dv)p.dorso=await shrink(dv);await putPhoto(r.id,p);r.foto=1}catch(e){warn=" (las fotos no se pudieron guardar)"}}
 var next=old?data.map(function(x){return x.id===r.id?r:x}):data.concat(r);
 send.disabled=false;cancel.disabled=false;
 if(!save(next)){err.textContent="No se pudo guardar en este navegador. Guarda una copia completa ahora.";return}
 data=next;endEdit();render();
 if(!old)celebrate();
 notice(old?"Cambios guardados."+warn:"🌹 "+CONFIRMA.replace("{nombre}",r.nombre).replace("{curso}",r.curso)+warn);
};
function notice(text){
 var ob=document.getElementById("okban");ob.textContent=text;ob.hidden=false;ob.scrollIntoView({behavior:"smooth",block:"center"});
 clearTimeout(window.obT);window.obT=setTimeout(function(){ob.hidden=true},9000);
}
// Copia completa (datos y fotos) y restauración
function download(blob,name){var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove()}
function toURL(b){return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(r.result)};r.onerror=no;r.readAsDataURL(b)})}
document.getElementById("bk").onclick=async function(){
 var fotos={},fail=0;
 for(var r of data){if(!r.foto)continue;try{var p=await getPhoto(r.id),o={};for(var k of ["frente","dorso"])if(p&&p[k])o[k]=await toURL(p[k]);fotos[r.id]=o}catch(e){fail++}}
 download(new Blob([JSON.stringify({app:"gea",data:data,fotos:fotos})],{type:"application/json"}),"copia-gea-studio-"+new Date().toISOString().slice(0,10)+".json");
 if(fail)alert("La copia se guardó, pero faltan las fotos de "+fail+" registro(s).");
};
var rsf=document.getElementById("rsf");
document.getElementById("rs").onclick=function(){rsf.click()};
rsf.onchange=async function(){
 var file=rsf.files[0];if(!file)return;
 try{
  var j=JSON.parse(await file.text());
  if(j.app!=="gea"||!Array.isArray(j.data))throw 0;
  var have=new Set(data.map(function(x){return x.id})),add=j.data.filter(function(x){return x&&typeof x.id==="number"&&typeof x.nombre==="string"&&!have.has(x.id)}),lost=0;
  for(var r of add){
   if(!r.foto)continue;
   try{var src=(j.fotos||{})[r.id]||{},p={};for(var k of ["frente","dorso"])if(String(src[k]||"").indexOf("data:image/")===0)p[k]=await(await fetch(src[k])).blob();if(!p.frente&&!p.dorso)throw 0;await putPhoto(r.id,p)}catch(e){delete r.foto;lost++}
  }
  var next=data.concat(add).sort(function(a,b){return a.id-b.id});
  if(!save(next))throw 0;
  data=next;render();notice("Se restauraron "+add.length+" matrícula(s)."+(lost?" Faltan fotos en "+lost+".":""));
 }catch(e){alert("No se pudo restaurar. Elige un archivo de copia de Gea Studio.")}
 rsf.value="";
};
q.oninput=render;
document.getElementById("csv").onclick=function(){
 var h=["Fecha","Nombre","Documento","Nacimiento","Teléfono","Correo","Curso","Horario","Observaciones"],k=["fecha","nombre","doc","nac","tel","mail","curso","hor","obs"];
 function e(v){return '"'+String(v||"").replace(/"/g,'""')+'"'}
 var s="\ufeff"+h.join(";")+"\n"+data.map(function(r){return k.map(function(x){return e(r[x])}).join(";")}).join("\n");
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

/* ===== ANIMACIONES ===== */
var calm=!window.matchMedia||matchMedia("(prefers-reduced-motion: reduce)").matches;
function celebrate(){
 if(calm||!document.body.animate)return;
 for(var i=0;i<36;i++){(function(){
  var p=document.createElement("i"),x=(Math.random()-.5)*innerWidth*.9,y=(Math.random()-.7)*innerHeight*.7;
  p.className="burst";p.style.left="50%";p.style.top="55%";document.body.append(p);
  p.animate([{transform:"translate(0,0) rotate(0)",opacity:1},{transform:"translate("+x+"px,"+y+"px) rotate("+(Math.random()*720)+"deg)",opacity:1,offset:.6},{transform:"translate("+x*1.1+"px,"+(y+180)+"px) rotate(900deg)",opacity:0}],{duration:1400+Math.random()*600,easing:"cubic-bezier(.2,.7,.3,1)"}).onfinish=function(){p.remove()};
 })()}
}
(function(){
 var top=document.querySelector(".top"),bar=document.createElement("i");bar.className="progress";top.append(bar);
 function onScroll(){var m=document.documentElement.scrollHeight-innerHeight;bar.style.transform="scaleX("+(m>0?scrollY/m:0)+")";top.classList.toggle("scrolled",scrollY>10)}
 addEventListener("scroll",onScroll,{passive:true});onScroll();
 document.querySelectorAll(".banner").forEach(function(b){b.addEventListener("pointermove",function(e){var r=b.getBoundingClientRect();b.style.setProperty("--mx",e.clientX-r.left+"px");b.style.setProperty("--my",e.clientY-r.top+"px")})});
 if(calm)return;
 var box=document.getElementById("petals");
 for(var i=0;i<18;i++){var p=document.createElement("i");p.className="petal";p.style.left=Math.random()*100+"%";p.style.animationDuration=6+Math.random()*5+"s";p.style.animationDelay=Math.random()*4+"s";p.style.setProperty("--x",(Math.random()*220-110)+"px");p.style.setProperty("--r",(Math.random()*600-300)+"deg");box.append(p)}
 var hero=document.getElementById("inicio"),medal=document.getElementById("medal");
 hero.addEventListener("pointermove",function(e){if(e.pointerType!=="mouse")return;var x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;medal.style.transform="perspective(900px) rotateY("+x*14+"deg) rotateX("+-y*14+"deg)"});
 hero.addEventListener("pointerleave",function(){medal.style.transform=""});
 if(!window.IntersectionObserver)return;
 var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}})},{threshold:.12});
 document.querySelectorAll("#cursos h2,.banner,#matricula>h2,#f").forEach(function(el,i){el.classList.add("reveal");el.style.transitionDelay=el.classList.contains("banner")?(i%3)*.12+"s":"0s";io.observe(el)});
})();
