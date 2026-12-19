// visor.js
// Los dos modelos 3D del capítulo 5 (<model-viewer>):
//   #visor      el paraguas entero: se abre con el scroll, puntos de vista y puntos en cada pieza
//   #visor-tuo  el 托 de cerca: gira solo
// Los dos llevan la misma pantalla de carga propia.

const visor = document.getElementById('visor');
const visorTuo = document.getElementById('visor-tuo');
const botonesCamara = document.querySelectorAll('[data-camara]');
const puntos = visor.querySelectorAll('.punto');
const detallePieza = document.querySelector('[data-detalle]');


// ---------- Pantalla de carga (para cada visor) ----------

function prepararCargador(modelo) {
  const cargador = modelo.querySelector('[data-cargador]');
  const porcentaje = modelo.querySelector('[data-cargador-pct]');
  const texto = modelo.querySelector('.cargador__texto');

  // model-viewer avisa de lo que lleva descargado del .glb (de 0 a 1).
  // Lo pasamos al CSS con --carga para rellenar la varilla y lo escribimos en %.
  modelo.addEventListener('progress', (evento) => {
    const progreso = evento.detail.totalProgress;
    cargador.style.setProperty('--carga', progreso);
    porcentaje.textContent = Math.round(progreso * 100);
  });

  // Modelo listo: ocultamos la pantalla de carga (la transición de opacidad está en el CSS).
  modelo.addEventListener('load', () => {
    cargador.classList.add('oculto');
    cargador.setAttribute('aria-hidden', 'true');
  });

  modelo.addEventListener('error', () => {
    cargador.classList.add('error');
    texto.textContent = 'No se ha podido cargar el modelo 3D. Comprueba que abres la web desde un servidor (no con file://).';
  });

  // Si a los 8 segundos model-viewer ni siquiera ha cargado (sin conexión),
  // lo decimos en lugar de dejar la carga dando vueltas para siempre.
  setTimeout(() => {
    if (!customElements.get('model-viewer')) {
      cargador.classList.add('error');
      texto.textContent = 'El visor 3D necesita conexión para cargar model-viewer.';
    }
  }, 8000);
}

prepararCargador(visor);
prepararCargador(visorTuo);


// ---------- Puntos de vista ----------

// Cada botón guarda su posición de cámara en data-camara, por ejemplo "20deg 150deg 2.35m"
// (giro horizontal, inclinación y distancia).
function cambiarCamara(boton) {
  visor.cameraTarget = 'auto auto auto'; // vuelve a mirar al centro del paraguas
  visor.cameraOrbit = boton.dataset.camara;
  botonesCamara.forEach((otro) => {
    otro.setAttribute('aria-pressed', otro === boton ? 'true' : 'false');
  });
  puntos.forEach((punto) => punto.setAttribute('aria-pressed', 'false'));
}

botonesCamara.forEach((boton) => {
  boton.addEventListener('click', () => cambiarCamara(boton));
});


// ---------- Puntos sobre cada pieza (hotspots) ----------
// Al pulsar un número, la cámara se acerca a esa pieza y su explicación
// aparece debajo de los botones (aria-live: los lectores de pantalla la leen).

puntos.forEach((punto) => {
  punto.addEventListener('click', () => {
    const orbita = visor.getCameraOrbit(); // mantenemos el ángulo y solo nos acercamos
    visor.cameraTarget = punto.dataset.position; // "x y z" en metros, el centro de la pieza
    visor.cameraOrbit = `${orbita.theta}rad ${orbita.phi}rad 1.3m`;

    puntos.forEach((otro) => otro.setAttribute('aria-pressed', otro === punto ? 'true' : 'false'));
    botonesCamara.forEach((boton) => boton.setAttribute('aria-pressed', 'false'));
    detallePieza.textContent = punto.dataset.texto;
  });
});


// ---------- El paraguas se abre con el scroll ----------
// El .glb trae una animación "abrir" (de cerrado a abierto, hecha con morph targets
// en tools/generar-recursos.mjs). Con scrub, el scroll decide en qué segundo está:
// al bajar se abre y al subir se vuelve a cerrar.
// Sin movimiento no se toca: el modelo se queda abierto, que es su forma de partida.

if (hayMovimiento) {
  visor.addEventListener('load', async () => {
    visor.animationName = 'abrir';
    await visor.updateComplete;   // model-viewer prepara la animación
    visor.pause();
    visor.currentTime = 0;        // empieza cerrado

    // Un poco antes del final: en el segundo exacto la animación vuelve a empezar (se cerraría)
    const final = visor.duration - 0.001;
    const estado = { segundo: 0 };
    gsap.to(estado, {
      segundo: final,
      ease: 'none',
      scrollTrigger: {
        trigger: '#apertura',
        start: 'top 85%',
        end: 'top 15%',
        scrub: 0.6,
      },
      onUpdate: () => {
        visor.currentTime = estado.segundo;
        // Los puntos solo tienen sentido con el paraguas abierto
        visor.classList.toggle('abierto', estado.segundo > final * 0.97);
      },
    });
  }, { once: true });

  // Ya abierto, el paraguas gira solo hasta la vista de abajo,
  // y vuelve a la vista de arriba al salir.
  const vistaArriba = botonesCamara[0];
  const vistaAbajo = botonesCamara[1];

  ScrollTrigger.create({
    trigger: '#apertura',
    start: 'top 15%',
    end: 'bottom 40%',
    onEnter: () => cambiarCamara(vistaAbajo),
    onEnterBack: () => cambiarCamara(vistaAbajo),
    onLeave: () => cambiarCamara(vistaArriba),
    onLeaveBack: () => cambiarCamara(vistaArriba),
  });

  // El 托 de cerca gira despacio (solo con movimiento).
  visorTuo.autoRotate = true;
  // En cuanto la persona lo gira (ratón, dedo o teclado), deja de girar solo:
  // así puede pararlo y mirarlo con calma (WCAG 2.2.2, pausar lo que se mueve).
  visorTuo.addEventListener('camera-change', (evento) => {
    if (evento.detail.source === 'user-interaction') visorTuo.autoRotate = false;
  });
} else {
  visor.classList.add('abierto');
}
