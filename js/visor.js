// visor.js
// El modelo 3D del capítulo 5 (<model-viewer>): pantalla de carga propia
// y botones para cambiar el punto de vista.

const visor = document.getElementById('visor');
const cargador = visor.querySelector('[data-cargador]');
const porcentajeCarga = visor.querySelector('[data-cargador-pct]');
const textoCargador = visor.querySelector('.cargador__texto');
const botonesCamara = document.querySelectorAll('[data-camara]');


// ---------- Pantalla de carga ----------

// model-viewer avisa de lo que lleva descargado del .glb (de 0 a 1).
// Lo pasamos al CSS con --carga para rellenar la varilla y lo escribimos en %.
visor.addEventListener('progress', (evento) => {
  const progreso = evento.detail.totalProgress;
  cargador.style.setProperty('--carga', progreso);
  porcentajeCarga.textContent = Math.round(progreso * 100);
});

// Modelo listo: ocultamos la pantalla de carga (la transición de opacidad está en el CSS).
visor.addEventListener('load', () => {
  cargador.classList.add('oculto');
  cargador.setAttribute('aria-hidden', 'true');
});

visor.addEventListener('error', () => {
  cargador.classList.add('error');
  textoCargador.textContent = 'No se ha podido cargar el modelo 3D. Comprueba que abres la web desde un servidor (no con file://).';
});

// Si a los 8 segundos model-viewer ni siquiera ha cargado (sin conexión),
// lo decimos en lugar de dejar la carga dando vueltas para siempre.
setTimeout(() => {
  if (!customElements.get('model-viewer')) {
    cargador.classList.add('error');
    textoCargador.textContent = 'El visor 3D necesita conexión para cargar model-viewer.';
  }
}, 8000);


// ---------- Puntos de vista ----------

// Cada botón guarda su posición de cámara en data-camara, por ejemplo "20deg 150deg 2.35m"
// (giro horizontal, inclinación y distancia).
function cambiarCamara(boton) {
  visor.cameraOrbit = boton.dataset.camara;
  botonesCamara.forEach((otro) => {
    otro.setAttribute('aria-pressed', otro === boton ? 'true' : 'false');
  });
}

botonesCamara.forEach((boton) => {
  boton.addEventListener('click', () => cambiarCamara(boton));
});

// Con animación, al llegar al capítulo el paraguas gira solo hasta la vista de abajo,
// y vuelve a la vista de arriba al salir.
if (hayMovimiento) {
  const vistaArriba = botonesCamara[0];
  const vistaAbajo = botonesCamara[1];

  ScrollTrigger.create({
    trigger: '#apertura',
    start: 'top 35%',
    end: 'bottom 40%',
    onEnter: () => cambiarCamara(vistaAbajo),
    onEnterBack: () => cambiarCamara(vistaAbajo),
    onLeave: () => cambiarCamara(vistaArriba),
    onLeaveBack: () => cambiarCamara(vistaArriba),
  });
}
