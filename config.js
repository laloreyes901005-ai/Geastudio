// Áreas y cursos del formulario (edita, agrega o quita nombres)
var AREAS=[
 {a:"Estética y salud",c:["Pedicuría","Podología","Quiropraxia"]},
 {a:"Arte y manualidades",c:["Dibujo y pintura","Velas y jabones"]},
 {a:"Espiritualidad",c:["Runas","Tarot"]}
];
var COURSES=[].concat.apply([],AREAS.map(function(x){return x.c}));

// Banner de la página (edita los textos a tu gusto)
var BANNER={t:"Bienvenidos a Gea Studio",m:"Registra aquí la matrícula de cada alumno. Belleza, bienestar y armonía."};
// Mensaje al registrar una matrícula. Usa {nombre} y {curso}
var CONFIRMA="¡Bienvenido/a a Gea Studio, {nombre}! Tu matrícula en {curso} quedó registrada.";
