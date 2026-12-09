// Áreas y cursos del formulario (edita, agrega o quita nombres)
var AREAS=[
 {a:"Estética y salud",c:["Manicuría","Pedicuría","Podología","Quiropraxia"]},
 {a:"Arte y manualidades",c:["Dibujo y pintura","Velas y jabones"]},
 {a:"Espiritualidad",c:["Runas","Tarot"]}
];
var COURSES=[].concat.apply([],AREAS.map(function(x){return x.c}));

// Banner de la página (edita los textos a tu gusto)
var BANNER={t:"Bienvenidos a Gea Studio",m:"Registra aquí la matrícula de cada alumno. Belleza, bienestar y armonía."};
// Mensaje al registrar una matrícula. Usa {nombre} y {curso}
var CONFIRMA="¡Bienvenido/a a Gea Studio, {nombre}! Tu matrícula en {curso} quedó registrada.";

// Descripción de cada curso (edita los textos a tu gusto; el nombre debe coincidir con el de la lista de arriba)
var DESCR={
 "Manicuría":"Cuidado y embellecimiento de manos y uñas: limado, cutículas, esmaltado e higiene profesional.",
 "Pedicuría":"Técnicas de cuidado y embellecimiento de pies y uñas: limpieza, corte, tratamientos e higiene profesional.",
 "Podología":"Prevención y cuidado de la salud del pie: uñas, durezas y callosidades, con enfoque clínico y buenas prácticas de bioseguridad.",
 "Quiropraxia":"Fundamentos de la quiropraxia y el bienestar de la columna y el cuerpo, con técnicas manuales básicas.",
 "Dibujo y pintura":"Taller creativo para aprender trazo, color y composición, desde cero y a tu ritmo.",
 "Velas y jabones":"Elaboración artesanal de velas y jabones: materiales, aromas, moldes y terminaciones.",
 "Runas":"Introducción al sistema rúnico: significado de cada runa, lectura y uso simbólico.",
 "Tarot":"Aprendé a leer los arcanos: simbología, tiradas y práctica de lectura."
};
