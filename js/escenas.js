// escenas.js
// Las animaciones de cada capítulo con GSAP y ScrollTrigger.
//
// Solo se ejecutan si hay movimiento (variable hayMovimiento de main.js).
// Sin animación, el HTML ya enseña cada escena terminada, con todo visible.
//
// Cómo leer las timelines con scrub: la duración total vale 1 y el último número
// de cada tl.to() es el momento en que empieza (0 = principio del scroll de la
// sección, 0.5 = mitad, 1 = final). Así se ve el orden de un vistazo.


// ---------- Datos compartidos ----------

// Dónde está la gota sobre el dibujo del paraguas, medido desde el centro
// y en proporción al ancho del dibujo (0.5 sería el borde).
// Sale de tools/generar-recursos.mjs: la gota está en (0.464, -0.067) del radio,
// sobre el pétalo superior derecho de la flor grande del motivo.
const GOTA = { x: 0.4642 / 2, y: -0.0667 / 2 };

// Punto del borde del paraguas hasta el que resbala la gota en el capítulo 6:
// en la misma dirección que la gota desde el centro, a 0,962 del radio.
const BORDE = { x: 0.9522 / 2, y: -0.1368 / 2 };

const esEscritorio = window.matchMedia('(min-width: 64rem)');

// En el primer plano la gota no puede quedar debajo del título:
// en escritorio la movemos a la derecha y en móvil hacia arriba.
function separacionGota() {
  if (esEscritorio.matches) {
    return { x: window.innerWidth * 0.16, y: 0 };
  }
  return { x: 0, y: -window.innerHeight * 0.2 };
}

// Encuadre inicial de los capítulos 1 y 6: el paraguas ampliado 7 veces
// y desplazado para que la gota quede en pantalla.
// Son funciones porque dependen del tamaño de la ventana
// (con invalidateOnRefresh, GSAP las vuelve a calcular al cambiar el tamaño).
function primerPlanoGota(dibujo) {
  return {
    scale: 7,
    x: () => -7 * GOTA.x * dibujo.offsetWidth + separacionGota().x,
    y: () => -7 * GOTA.y * dibujo.offsetWidth + separacionGota().y,
  };
}

// Los textos de una escena fijada van uno detrás de otro: cada paso entra
// desde abajo y se va hacia arriba antes de que llegue el siguiente.
function encadenarPasos(timeline, pasos) {
  const tramo = 1 / pasos.length; // cuánto scroll le toca a cada texto

  pasos.forEach((paso, i) => {
    const inicio = i * tramo;

    if (i > 0) { // el primero ya está visible al llegar
      timeline.fromTo(paso,
        { autoAlpha: 0, y: 24 },
        { autoAlpha: 1, y: 0, duration: tramo * 0.3, ease: 'power2.out' },
        inicio);
    }
    if (i < pasos.length - 1) { // el último se queda
      timeline.to(paso,
        { autoAlpha: 0, y: -16, duration: tramo * 0.25, ease: 'power1.in' },
        inicio + tramo * 0.75);
    }
  });

  // Al empezar, solo se ve el primer texto.
  gsap.set(pasos.slice(1), { autoAlpha: 0 });
}


// ---------- Títulos con SplitText ----------
// Las letras de cada título suben desde detrás de una máscara (mask: 'chars').
// SplitText pone un aria-label con el título entero y oculta las letras sueltas
// a los lectores de pantalla, así que se sigue leyendo la palabra completa.

function animarTitulos() {
  // Portada: nada más cargar la página.
  const portada = SplitText.create('#titulo', { type: 'words,chars', mask: 'chars' });
  gsap.from(portada.chars, { yPercent: 110, duration: 0.9, stagger: 0.03, ease: 'power3.out', delay: 0.15 });

  // Capítulos 2 a 5: al entrar el capítulo en pantalla. El del 6 va dentro de su timeline.
  document.querySelectorAll('.cabeza__titulo:not(#t-lluvia)').forEach((titulo) => {
    const letras = SplitText.create(titulo, { type: 'words,chars', mask: 'chars' }).chars;
    gsap.from(letras, {
      yPercent: 110, duration: 0.7, stagger: 0.025, ease: 'power3.out',
      scrollTrigger: {
        trigger: titulo.closest('.capitulo'),
        start: 'top 70%',
        toggleActions: 'play none none reverse',
        refreshPriority: -1, // se calcula después de las secciones fijadas que tiene encima
      },
    });
  });
}


// ---------- Capítulo 1 · La gota ----------
// Empezamos muy cerca de una gota y nos alejamos hasta ver el paraguas entero.

function animarGota() {
  const seccion = document.querySelector('#gota');
  const dibujo = seccion.querySelector('[data-zoom]');
  const pasos = seccion.querySelectorAll('.paso');

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: seccion,
      start: 'top top',
      end: '+=160%',                          // dura 1,6 pantallas de scroll
      pin: seccion.querySelector('.escena'),  // fijamos la escena, no la sección (así los enlaces del menú caen justo)
      scrub: 0.6,
      invalidateOnRefresh: true,
    },
  });

  // Zoom de 7 a 1. En escritorio el paraguas acaba a la derecha para dejar sitio al texto.
  tl.fromTo(dibujo,
    primerPlanoGota(dibujo),
    {
      scale: 1,
      x: () => (esEscritorio.matches ? window.innerWidth * 0.14 : 0),
      y: 0,
      duration: 1,
      ease: 'power2.inOut',
    },
    0);

  // Textos (aquí van a mano porque tienen tiempos distintos).
  tl.to(pasos[0], { autoAlpha: 0, y: -30, duration: 0.15 }, 0.06);
  tl.fromTo(pasos[1], { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.12 }, 0.2);
  tl.to(pasos[1], { autoAlpha: 0, duration: 0.1 }, 0.5);
  tl.fromTo(pasos[2], { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.12 }, 0.72);
  gsap.set([pasos[1], pasos[2]], { autoAlpha: 0 });
}


// ---------- Capítulo 2 · Debajo del papel (escena principal) ----------
// El paraguas visto desde abajo. Al bajar se quita el papel y se marcan las piezas;
// al subir, todo vuelve atrás (scrub).

function animarDebajo() {
  const seccion = document.querySelector('#debajo');
  const sectoresPapel = seccion.querySelectorAll('#mascara-cubierta .sector');
  const varillas = seccion.querySelector('.parte--varillas');
  const lineaVarillas = varillas.querySelector('path');
  const tirantes = seccion.querySelector('.parte--tirantes');
  const hilos = seccion.querySelector('.parte--hilos');
  const tuo = seccion.querySelector('.parte--tuo');           // 托, la pieza central
  const varillaRoja = seccion.querySelector('.varilla-guia');
  const sombraFlor = seccion.querySelector('.sombra-motivo');
  const pasos = seccion.querySelectorAll('.paso');

  // DrawSVGPlugin: la varilla roja empieza sin dibujar (0 %) y se traza al final.
  gsap.set(varillaRoja, { drawSVG: '0%' });
  gsap.set([varillas, tirantes, hilos], { opacity: 0.55 });
  gsap.set(tuo, { transformOrigin: '50% 50%' });

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: seccion,
      start: 'top top',
      end: '+=320%',
      pin: seccion.querySelector('.escena'),
      scrub: 0.6,
    },
  });

  // 0 → 0.2: la luz atraviesa el papel y se marca la sombra de la flor.
  tl.fromTo(sombraFlor, { opacity: 0.2 }, { opacity: 0.38, duration: 0.15 }, 0);

  // 0.2 → 0.4: el papel se retira por sectores (stagger) y quedan las varillas.
  tl.to(sectoresPapel, { opacity: 0, duration: 0.05, stagger: 0.022 }, 0.18);
  tl.to(varillas, { opacity: 1, duration: 0.1 }, 0.2);
  tl.to(lineaVarillas, { attr: { 'stroke-width': 5 }, duration: 0.1 }, 0.22);
  tl.to([tirantes, hilos], { opacity: 0.2, duration: 0.1 }, 0.2);
  tl.to(tuo, { opacity: 0.3, duration: 0.1 }, 0.2);

  // 0.4 → 0.6: ahora destacan los tirantes y el hilo.
  tl.to(lineaVarillas, { attr: { 'stroke-width': 3 }, duration: 0.08 }, 0.42);
  tl.to(varillas, { opacity: 0.3, duration: 0.08 }, 0.42);
  tl.to(tirantes, { opacity: 1, duration: 0.08 }, 0.42);
  tl.to(hilos, { opacity: 1, duration: 0.08 }, 0.46);

  // 0.6 → 0.8: el 托 crece un poco para que se vea.
  tl.to([tirantes, hilos], { opacity: 0.3, duration: 0.08 }, 0.62);
  tl.to(tuo, { opacity: 1, scale: 1.7, duration: 0.1, ease: 'power2.out' }, 0.62);

  // 0.8 → 1: todo se apaga y se dibuja una sola varilla en bermellón.
  tl.to(tuo, { scale: 1, opacity: 0.6, duration: 0.08 }, 0.8);
  tl.to([varillas, tirantes, hilos], { opacity: 0.22, duration: 0.08 }, 0.8);
  tl.to(varillaRoja, { drawSVG: '100%', duration: 0.14, ease: 'power2.out' }, 0.82);

  encadenarPasos(tl, [...pasos]);
}


// ---------- Capítulo 3 · El taller ----------
// Escritorio: la mesa se mueve en horizontal mientras bajas.
// Móvil: los pasos van uno debajo de otro y aparecen al entrar en pantalla.

// Trazos de las láminas que se dibujan con DrawSVGPlugin al aparecer cada paso:
// la varilla roja (06), el hilo que se cose (07) y el hilo del borde (08).
const TRAZOS_TALLER = '.varilla-roja, .hilo, .hilo-suelto, .hilo-borde';

// Cada paso: primero entran el número, la lámina y el texto; después se dibujan sus hilos.
function aparecerPaso(paso, disparador, desplazamiento) {
  const tl = gsap.timeline({ scrollTrigger: disparador });
  tl.from(paso.querySelectorAll('.anima'), { autoAlpha: 0, y: desplazamiento, duration: 0.7, stagger: 0.08, ease: 'power2.out' });
  const trazos = paso.querySelectorAll(TRAZOS_TALLER);
  if (trazos.length) {
    tl.from(trazos, { drawSVG: 0, duration: 1.1, stagger: 0.18, ease: 'power1.inOut' }, 0.35);
  }
}

function animarTaller() {
  const seccion = document.querySelector('#taller');
  const mesa = seccion.querySelector('[data-mesa]');
  const pasos = seccion.querySelectorAll('.paso-taller');

  // matchMedia de GSAP: cada bloque solo funciona en su tamaño de pantalla
  // y GSAP deshace sus animaciones al cambiar de uno a otro.
  const medidas = gsap.matchMedia();

  medidas.add('(min-width: 64rem)', () => {
    // Lo que sobra de la mesa por la derecha es lo que hay que desplazarla.
    const sobrante = () => Math.max(0, mesa.scrollWidth - window.innerWidth);

    // Snap: al dejar de hacer scroll, la mesa se recoloca para que un paso quede
    // en el mismo sitio que el primero. Cada parada es el progreso (0 a 1) que lo consigue.
    const paradas = () => [...pasos].map((paso) =>
      gsap.utils.clamp(0, 1, (paso.offsetLeft - pasos[0].offsetLeft) / sobrante()));

    const recorridoHorizontal = gsap.to(mesa, {
      x: () => -sobrante(),
      ease: 'none',
      scrollTrigger: {
        trigger: seccion,
        start: 'top top',
        end: () => '+=' + sobrante(), // tanto scroll vertical como desplazamiento horizontal
        pin: seccion.querySelector('.escena'),
        scrub: 0.6,
        invalidateOnRefresh: true,
        snap: {
          snapTo: (progreso) => gsap.utils.snap(paradas(), progreso),
          duration: { min: 0.25, max: 0.7 },
          delay: 0.15,
          ease: 'power1.inOut',
        },
      },
    });

    // Cada paso aparece cuando entra por la derecha.
    // containerAnimation: el "trigger" se mide dentro del movimiento horizontal.
    pasos.forEach((paso) => {
      aparecerPaso(paso, {
        trigger: paso,
        containerAnimation: recorridoHorizontal,
        start: 'left 78%',
        toggleActions: 'play none none reverse',
      }, 36);
    });
  });

  medidas.add('(max-width: 63.99rem)', () => {
    pasos.forEach((paso) => {
      aparecerPaso(paso, {
        trigger: paso,
        start: 'top 82%',
        toggleActions: 'play none none reverse',
      }, 40);
    });
  });
}


// ---------- Capítulo 4 · La cubierta ----------
// El motivo pintado, el papel que cubre el armazón, el aceite y el secado.

function animarCubierta() {
  const seccion = document.querySelector('#cubierta');
  const sectoresPapel = seccion.querySelectorAll('#mascara-papel .sector');
  const hoja = seccion.querySelector('.hoja');
  const aceite = seccion.querySelector('.aceite');
  const capaAceite = seccion.querySelector('.capa-aceite');
  const bandaAceite = seccion.querySelector('.banda');
  const brillo = seccion.querySelector('.brillo');
  const pasos = seccion.querySelectorAll('.paso');

  // Estado inicial: sin papel y sin aceite.
  gsap.set(sectoresPapel, { opacity: 0 });
  gsap.set(hoja, { autoAlpha: 0, scale: 0.9, transformOrigin: '50% 50%' });
  gsap.set(aceite, { opacity: 0 });
  gsap.set(bandaAceite, { opacity: 1, x: 0 });

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: seccion,
      start: 'top top',
      end: '+=280%',
      pin: seccion.querySelector('.escena'),
      scrub: 0.6,
    },
  });

  // 0 → 0.4: el motivo, pintado en una hoja suelta.
  tl.to(hoja, { autoAlpha: 1, scale: 1, duration: 0.1, ease: 'power2.out' }, 0.02);
  tl.to(hoja, { scale: 1.12, duration: 0.18 }, 0.2);

  // 0.4 → 0.6: la hoja desaparece y el papel cubre el armazón sector a sector.
  tl.to(hoja, { autoAlpha: 0, scale: 0.6, duration: 0.08 }, 0.4);
  tl.to(sectoresPapel, { opacity: 1, duration: 0.04, stagger: 0.018 }, 0.42);

  // 0.6 → 0.8: una banda de aceite cruza la cubierta y deja brillo.
  tl.to(aceite, { opacity: 1, duration: 0.04 }, 0.6);
  tl.fromTo(capaAceite, { opacity: 0 }, { opacity: 0.24, duration: 0.16 }, 0.62);
  tl.fromTo(brillo, { opacity: 0 }, { opacity: 0.5, duration: 0.16 }, 0.62);
  tl.fromTo(bandaAceite, { x: 0 }, { x: 1900, duration: 0.18, ease: 'power1.inOut' }, 0.6);

  // 0.8 → 1: secado, el brillo baja.
  tl.to(brillo, { opacity: 0.28, duration: 0.12 }, 0.84);

  encadenarPasos(tl, [...pasos]);
}


// ---------- Capítulo 5 · La apertura ----------
// Los textos y los dos modelos 3D aparecen al entrar (toggleActions).
// La apertura del paraguas con el scroll (scrub), los puntos de cada pieza
// y las pantallas de carga están en visor.js.

function animarApertura() {
  const seccion = document.querySelector('#apertura');

  gsap.from(seccion.querySelectorAll('.relato--apertura .anima'), {
    autoAlpha: 0, y: 30, duration: 0.8, stagger: 0.09, ease: 'power2.out',
    scrollTrigger: { trigger: seccion, start: 'top 65%', toggleActions: 'play none none reverse' },
  });

  gsap.from('#visor', {
    autoAlpha: 0, scale: 0.94, duration: 1, ease: 'power2.out',
    scrollTrigger: { trigger: seccion, start: 'top 70%', toggleActions: 'play none none reverse' },
  });

  // El 托 de cerca, más abajo: entra cuando llega a la pantalla.
  gsap.from(seccion.querySelectorAll('.detalle-tuo > *'), {
    autoAlpha: 0, y: 40, duration: 0.8, stagger: 0.12, ease: 'power2.out',
    scrollTrigger: { trigger: '.detalle-tuo', start: 'top 80%', toggleActions: 'play none none reverse' },
  });
}


// ---------- Capítulo 6 · La lluvia ----------
// Volvemos al encuadre del principio: la misma gota resbala hasta el borde y cae.

function animarLluvia() {
  const seccion = document.querySelector('#lluvia');
  const primerPlano = seccion.querySelector('.lamina--cerca');
  const dibujo = seccion.querySelector('[data-zoom-lluvia]');
  const gota = seccion.querySelector('[data-gota-lluvia]');
  const escenaNoche = seccion.querySelector('.lamina--noche');
  const relato = seccion.querySelector('.relato--lluvia');
  // Título letra a letra y frase final palabra a palabra (SplitText).
  // En la frase no se cambia el aria: las palabras siguen siendo texto normal y se leen igual.
  const letrasTitulo = SplitText.create('#t-lluvia', { type: 'words,chars', mask: 'chars' }).chars;
  const palabrasFrase = SplitText.create(seccion.querySelector('.frase-final'), { type: 'words', aria: 'none' }).words;

  // Desplazamiento de la gota hasta el borde, en píxeles del dibujo sin ampliar
  // (de 73,21 % / 46,67 % a 97,61 % / 43,16 %, igual que .gota--en-p en el CSS y BORDE).
  const hastaBorde = () => ({
    x: (0.9761 - 0.7321) * dibujo.offsetWidth,
    y: (0.4316 - 0.4667) * dibujo.offsetWidth,
  });

  gsap.set([escenaNoche, relato], { autoAlpha: 0 });

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: seccion,
      start: 'top top',
      end: '+=220%',
      pin: seccion.querySelector('.escena'),
      scrub: 0.6,
      invalidateOnRefresh: true,
    },
  });

  // 0 → 0.45: de la gota al borde, ampliando menos (de 7 a 2,2).
  tl.fromTo(dibujo,
    primerPlanoGota(dibujo),
    {
      scale: 2.2,
      x: () => -2.2 * BORDE.x * dibujo.offsetWidth,
      y: () => -2.2 * BORDE.y * dibujo.offsetWidth,
      duration: 0.45,
      ease: 'power1.inOut',
    },
    0);

  // A la vez, la gota resbala por el papel en línea recta hasta el borde…
  tl.fromTo(gota,
    { x: 0, y: 0 },
    { x: () => hastaBorde().x, y: () => hastaBorde().y, duration: 0.45, ease: 'power1.in' },
    0);

  // …dobla el borde y cae. MotionPathPlugin la lleva por una curva que pasa por estos
  // puntos (curviness la suaviza), en lugar de bajar en vertical.
  tl.to(gota, {
    motionPath: () => {
      const borde = hastaBorde(), ancho = dibujo.offsetWidth;
      return {
        path: [
          { x: borde.x, y: borde.y },
          { x: borde.x + ancho * 0.016, y: borde.y + ancho * 0.01 },
          { x: borde.x + ancho * 0.024, y: borde.y + ancho * 0.09 },
        ],
        curviness: 1.4,
      };
    },
    autoAlpha: 0,
    duration: 0.1,
    ease: 'power2.in',
  }, 0.46);

  // 0.52 → 1: plano general de noche, el título y la frase final.
  tl.to(primerPlano, { autoAlpha: 0, duration: 0.1 }, 0.52);
  tl.to(escenaNoche, { autoAlpha: 1, duration: 0.12 }, 0.52);
  tl.to(relato, { autoAlpha: 1, duration: 0.04 }, 0.68);
  tl.from(letrasTitulo, { yPercent: 110, duration: 0.08, stagger: 0.008, ease: 'power3.out' }, 0.68);
  tl.from(palabrasFrase, { autoAlpha: 0, y: 26, duration: 0.06, stagger: 0.02, ease: 'power2.out' }, 0.76);
}


// ---------- Créditos ----------

function animarCreditos() {
  gsap.from('.creditos section', {
    autoAlpha: 0, y: 24, duration: 0.7, stagger: 0.08, ease: 'power2.out',
    scrollTrigger: { trigger: '.creditos', start: 'top 85%', toggleActions: 'play none none reverse' },
  });
}


// ---------- Arranque ----------

if (hayMovimiento) {
  animarTitulos();
  animarGota();
  animarDebajo();
  animarTaller();
  animarCubierta();
  animarApertura();
  animarLluvia();
  animarCreditos();

  // Cuando cargan las fuentes cambia la altura de los textos: recalculamos.
  document.fonts.ready.then(() => ScrollTrigger.refresh());
}
