// main.js
// Lo básico de la web: decide si hay animación, pone en marcha Lenis,
// controla el menú, los enlaces internos y la barra de progreso.
// Se carga antes que escenas.js y visor.js, que usan sus variables.


// ---------- 1. ¿Animamos o no? ----------

// Si la persona ha pedido "reducir movimiento" en su sistema, no animamos.
const preferenciaReducida = window.matchMedia('(prefers-reduced-motion: reduce)');

// Si no han cargado las librerías (por ejemplo, sin conexión), tampoco.
// SplitText, DrawSVGPlugin y MotionPathPlugin son plugins de GSAP (gratuitos desde la 3.13).
const libreriasCargadas = window.gsap && window.ScrollTrigger && window.Lenis
  && window.SplitText && window.DrawSVGPlugin && window.MotionPathPlugin;

// Añadiendo ?sin-movimiento a la URL se ve la versión estática (sirve para probarla).
const sinMovimientoEnUrl = new URLSearchParams(location.search).has('sin-movimiento');

const hayMovimiento = libreriasCargadas && !preferenciaReducida.matches && !sinMovimientoEnUrl;

// El CSS de las escenas fijadas solo se aplica con esta clase (ver @layer movimiento).
if (hayMovimiento) {
  document.documentElement.classList.add('movimiento');
}

// Si cambia la preferencia con la página abierta, recargamos para cambiar de versión.
preferenciaReducida.addEventListener('change', () => location.reload());


// ---------- 2. Lenis + ScrollTrigger ----------

let lenis = null;

if (hayMovimiento) {
  gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin, MotionPathPlugin);

  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });

  // Cada vez que Lenis mueve la página, avisamos a ScrollTrigger.
  lenis.on('scroll', ScrollTrigger.update);

  // Lenis se actualiza con el mismo reloj que GSAP (GSAP da segundos y Lenis quiere milisegundos).
  gsap.ticker.add((tiempo) => {
    lenis.raf(tiempo * 1000);
  });
  gsap.ticker.lagSmoothing(0);
}


// ---------- 3. Menú desplegable (móvil) ----------

const botonMenu = document.querySelector('.boton-menu');
const textoBotonMenu = document.querySelector('.boton-menu__texto');
const menu = document.getElementById('menu');

function menuAbierto() {
  return menu.classList.contains('abierto');
}

function abrirMenu() {
  menu.classList.add('abierto');
  botonMenu.setAttribute('aria-expanded', 'true');
  textoBotonMenu.textContent = 'Cerrar';
  if (lenis) lenis.stop(); // que la página no se mueva detrás del menú
  menu.querySelector('a').focus(); // el foco pasa al primer enlace
}

function cerrarMenu() {
  if (!menuAbierto()) return;
  menu.classList.remove('abierto');
  botonMenu.setAttribute('aria-expanded', 'false');
  textoBotonMenu.textContent = 'Índice';
  if (lenis) lenis.start();
}

botonMenu.addEventListener('click', () => {
  if (menuAbierto()) {
    cerrarMenu();
  } else {
    abrirMenu();
  }
});

// Con Escape se cierra y el foco vuelve al botón.
document.addEventListener('keydown', (evento) => {
  if (evento.key === 'Escape' && menuAbierto()) {
    cerrarMenu();
    botonMenu.focus();
  }
});

// Clic fuera de la cabecera: se cierra.
document.addEventListener('click', (evento) => {
  if (menuAbierto() && !evento.target.closest('.cabecera')) {
    cerrarMenu();
  }
});

// Al pasar a escritorio (lg = 64rem) el menú ya no es desplegable.
window.matchMedia('(min-width: 64rem)').addEventListener('change', cerrarMenu);


// ---------- 4. Enlaces internos (#gota, #debajo…) ----------

document.addEventListener('click', (evento) => {
  const enlace = evento.target.closest('a[href^="#"]');
  if (!enlace) return;

  const id = enlace.getAttribute('href').slice(1); // "#taller" -> "taller"
  const destino = document.getElementById(id);
  if (!destino) return;

  evento.preventDefault();
  cerrarMenu();

  if (lenis) {
    // Lenis sabe dónde está cada sección aunque por medio haya escenas fijadas,
    // así que el salto termina justo al principio del capítulo.
    // Cuanto más lejos, un poco más de duración (máximo 2,2 s).
    const distancia = Math.abs(destino.getBoundingClientRect().top);
    lenis.scrollTo(destino, {
      duration: Math.min(2.2, 0.8 + distancia / 4000),
      onComplete: () => destino.focus({ preventScroll: true }),
    });
  } else {
    destino.scrollIntoView();
    destino.focus({ preventScroll: true });
  }

  history.replaceState(null, '', '#' + id);
});

// Si se entra con un #capitulo en la URL, saltamos allí cuando todo ha cargado.
window.addEventListener('load', () => {
  const destino = location.hash && document.getElementById(location.hash.slice(1));
  if (destino && lenis) {
    ScrollTrigger.refresh();
    lenis.scrollTo(destino, { immediate: true });
  }
});


// ---------- 5. Barra de progreso y capítulo activo en el menú ----------

const barraProgreso = document.querySelector('.progreso');
const capitulos = document.querySelectorAll('.capitulo');
const enlacesMenu = menu.querySelectorAll('a');

function actualizarProgreso() {
  // Progreso de 0 a 1. El CSS lo usa en transform: scaleX(var(--progreso)).
  const recorridoTotal = document.documentElement.scrollHeight - window.innerHeight;
  const progreso = recorridoTotal > 0 ? window.scrollY / recorridoTotal : 0;
  barraProgreso.style.setProperty('--progreso', progreso.toFixed(4));

  // El capítulo activo es el último cuyo principio ya ha pasado la mitad de la pantalla.
  let activo = capitulos[0];
  capitulos.forEach((capitulo) => {
    if (capitulo.getBoundingClientRect().top <= window.innerHeight / 2) {
      activo = capitulo;
    }
  });

  enlacesMenu.forEach((enlace) => {
    if (enlace.getAttribute('href') === '#' + activo.id) {
      enlace.setAttribute('aria-current', 'true');
    } else {
      enlace.removeAttribute('aria-current');
    }
  });
}

if (lenis) {
  lenis.on('scroll', actualizarProgreso);
} else {
  window.addEventListener('scroll', actualizarProgreso, { passive: true });
}
window.addEventListener('resize', actualizarProgreso);
actualizarProgreso();


// ---------- 6. Modo claro / oscuro ----------
// El script del <head> ya pone data-tema="oscuro" antes de pintar si hace falta.
// Aquí solo se conecta el botón y se guarda la elección en localStorage.

const botonTema = document.querySelector('.boton-tema');
const colorNavegador = document.querySelector('meta[name="theme-color"]');
const sistemaOscuro = window.matchMedia('(prefers-color-scheme: dark)');

function aplicarTema(oscuro) {
  if (oscuro) {
    document.documentElement.dataset.tema = 'oscuro';
  } else {
    delete document.documentElement.dataset.tema;
  }
  botonTema.setAttribute('aria-pressed', oscuro ? 'true' : 'false');
  colorNavegador.setAttribute('content', oscuro ? '#16181E' : '#FFFFFF'); // barra del navegador en el móvil
}

function temaGuardado() {
  try {
    return localStorage.getItem('tema'); // 'claro', 'oscuro' o null si nunca se pulsó
  } catch (error) {
    return null; // navegación privada o almacenamiento bloqueado
  }
}

aplicarTema(document.documentElement.dataset.tema === 'oscuro');

botonTema.addEventListener('click', () => {
  const oscuro = document.documentElement.dataset.tema !== 'oscuro';
  aplicarTema(oscuro);
  try {
    localStorage.setItem('tema', oscuro ? 'oscuro' : 'claro');
  } catch (error) {
    // si no se puede guardar, el cambio vale solo para esta visita
  }
});

// Si la persona no ha elegido con el botón, seguimos el modo de su sistema aunque cambie.
sistemaOscuro.addEventListener('change', (evento) => {
  if (!temaGuardado()) aplicarTema(evento.matches);
});
