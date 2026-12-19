// interacciones.js
// Lo que responde a la persona, además del scroll:
//   1. Capítulo 2: la luz que atraviesa el papel sigue al ratón (y la sombra de la flor se aparta).
//   2. Capítulo 3: cada lámina del taller se amplía en un <dialog>, con anterior / siguiente.
//   3. Capítulo 6: al final llueve y la persona sujeta el paraguas (ratón, dedo o flechas).
// Usa hayMovimiento y lenis de main.js, que se carga antes.


// ---------- 1. Capítulo 2 · La luz sigue al puntero ----------
// El degradado #luz (el sol detrás del papel) se coloca donde está el ratón.
// La sombra de la flor se desplaza un poco hacia el lado contrario, como pasaría con una luz real.
// Solo con ratón (en pantallas táctiles no hay "pasar por encima") y con movimiento.

function seguirLuz() {
  const conRaton = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!hayMovimiento || !conRaton) return;

  const escena = document.querySelector('.escena--debajo');
  const dibujo = escena.querySelector('.vista-inferior');
  const luz = document.getElementById('luz');
  const flor = escena.querySelector('.sombra-motivo use');

  // Un objeto intermedio: GSAP mueve sus x / y con suavidad y aquí se pasan al SVG.
  const foco = { x: 0, y: 0 };
  const pintar = () => {
    luz.setAttribute('cx', foco.x.toFixed(1));
    luz.setAttribute('cy', foco.y.toFixed(1));
    // El grupo de la sombra está volteado (scale(-1 1)): por eso la x no lleva signo menos.
    flor.setAttribute('transform', `translate(${(foco.x * 0.05).toFixed(1)} ${(-foco.y * 0.05).toFixed(1)})`);
  };
  const moverX = gsap.quickTo(foco, 'x', { duration: 0.7, ease: 'power3', onUpdate: pintar });
  const moverY = gsap.quickTo(foco, 'y', { duration: 0.7, ease: 'power3', onUpdate: pintar });

  escena.addEventListener('pointermove', (evento) => {
    // Del píxel de la pantalla a las coordenadas del dibujo (de -500 a 500, centro en 0).
    const punto = new DOMPoint(evento.clientX, evento.clientY).matrixTransform(dibujo.getScreenCTM().inverse());
    // La luz no sale de la cubierta: como mucho, a 320 unidades del centro.
    const distancia = Math.hypot(punto.x, punto.y);
    const limite = distancia > 320 ? 320 / distancia : 1;
    moverX(punto.x * limite);
    moverY(punto.y * limite);
  });

  // Al salir, la luz vuelve al centro.
  escena.addEventListener('pointerleave', () => {
    moverX(0);
    moverY(0);
  });
}


// ---------- 2. Capítulo 3 · Ampliar las láminas ----------
// A cada lámina se le añade un botón que la abre en grande en el <dialog id="visor-lamina">.
// Dentro: anterior / siguiente (también con las flechas del teclado) y cerrar (o Escape).

function ampliarLaminas() {
  const dialogo = document.getElementById('visor-lamina');
  if (!dialogo || typeof dialogo.showModal !== 'function') return;

  const pasos = [...document.querySelectorAll('.paso-taller')];
  const hueco = dialogo.querySelector('[data-lamina-imagen]');
  const numero = dialogo.querySelector('[data-lamina-num]');
  const titulo = dialogo.querySelector('[data-lamina-titulo]');
  const texto = dialogo.querySelector('[data-lamina-texto]');
  let actual = 0;
  let botonQueAbrio = null;

  // El título sin la parte en chino, para el nombre del botón ("01, Bambú moso").
  function nombreDelPaso(paso) {
    const copia = paso.querySelector('.paso-taller__titulo').cloneNode(true);
    copia.querySelectorAll('[lang]').forEach((han) => han.remove());
    return copia.textContent.trim();
  }

  function mostrar(indice) {
    actual = (indice + pasos.length) % pasos.length; // del último se pasa al primero y al revés
    const paso = pasos[actual];

    // Copia de la ilustración y de sus trazos SVG. Se quitan los estilos que GSAP dejó
    // en los trazos (DrawSVG), para que en grande se vean dibujados del todo.
    const imagen = paso.querySelector('.lamina-taller img').cloneNode();
    imagen.loading = 'eager';
    const trazos = paso.querySelector('.lamina-taller__trazos');
    hueco.replaceChildren(imagen);
    if (trazos) {
      const copiaTrazos = trazos.cloneNode(true);
      copiaTrazos.querySelectorAll('[style]').forEach((el) => el.removeAttribute('style'));
      hueco.append(copiaTrazos);
    }

    numero.textContent = paso.querySelector('.paso-taller__num').textContent;
    titulo.innerHTML = paso.querySelector('.paso-taller__titulo').innerHTML;
    texto.textContent = paso.querySelector('.paso-taller__texto').textContent;

    if (hayMovimiento) {
      gsap.fromTo(hueco, { autoAlpha: 0, x: 16 }, { autoAlpha: 1, x: 0, duration: 0.35, ease: 'power2.out' });
    }
  }

  function abrir(indice, boton) {
    botonQueAbrio = boton;
    mostrar(indice);
    if (lenis) lenis.stop(); // la página no se mueve detrás del diálogo
    dialogo.showModal();
  }

  pasos.forEach((paso, i) => {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'ampliar';
    boton.setAttribute('aria-label', `Ampliar la lámina ${paso.querySelector('.paso-taller__num').textContent}: ${nombreDelPaso(paso)}`);
    boton.innerHTML = '<span class="ampliar__icono" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M10.5 7.5v6M7.5 10.5h6"/></svg></span>';
    boton.addEventListener('click', () => abrir(i, boton));
    paso.querySelector('.lamina-taller').append(boton);
  });

  dialogo.querySelector('[data-anterior]').addEventListener('click', () => mostrar(actual - 1));
  dialogo.querySelector('[data-siguiente]').addEventListener('click', () => mostrar(actual + 1));
  dialogo.querySelector('[data-cerrar]').addEventListener('click', () => dialogo.close());

  dialogo.addEventListener('keydown', (evento) => {
    if (evento.key === 'ArrowLeft') mostrar(actual - 1);
    if (evento.key === 'ArrowRight') mostrar(actual + 1);
  });

  // Clic en el fondo oscuro (fuera del marco): se cierra.
  dialogo.addEventListener('click', (evento) => {
    if (evento.target === dialogo) dialogo.close();
  });

  dialogo.addEventListener('close', () => {
    if (lenis) lenis.start();
    if (botonQueAbrio) botonQueAbrio.focus({ preventScroll: true });
  });
}


// ---------- 3. Capítulo 6 · Sujeta el paraguas ----------
// Lluvia dibujada en un <canvas>. El paraguas (un SVG) sigue al ratón o al dedo en horizontal,
// y es un control deslizante para el teclado (flechas, Inicio, Fin).
// Las gotas que caen sobre la cubierta salpican hacia los lados y se cuentan.
// Sin movimiento, la lluvia es una imagen fija: el paraguas se puede mover igual
// y debajo de él no hay gotas.

function sujetarParaguas() {
  const bloque = document.querySelector('[data-refugio]');
  if (!bloque) return;

  const lienzo = bloque.querySelector('canvas');
  const ctx = lienzo.getContext('2d');
  const paraguas = bloque.querySelector('[data-paraguas]');
  const cuenta = bloque.querySelector('[data-cuenta]');

  // Medidas del paraguas dentro de su SVG (viewBox 0 0 400 260): la cubierta es media elipse
  // con centro en (200, 120), 190 de radio horizontal y 100 de alto.
  const SVG = { ancho: 400, alto: 260, cx: 200, base: 120, rx: 190, ry: 100 };

  let ancho = 0, alto = 0;
  let posicion = 0.5;       // dónde está el paraguas, de 0 (izquierda) a 1 (derecha)
  let objetivo = 0.5;       // a dónde va (sigue al puntero con suavidad)
  let gotas = [], salpicaduras = [], ondas = [];
  let paradas = 0;

  // ---- Geometría de la cubierta en píxeles del bloque ----
  function cubierta() {
    const caja = paraguas.getBoundingClientRect();
    const marco = bloque.getBoundingClientRect();
    const escala = caja.width / SVG.ancho;
    return {
      cx: caja.left - marco.left + SVG.cx * escala,
      base: caja.top - marco.top + SVG.base * escala,
      rx: SVG.rx * escala,
      ry: SVG.ry * escala,
    };
  }
  // Altura de la cubierta en un punto (null si el punto queda fuera del paraguas).
  function superficie(c, x) {
    const dx = (x - c.cx) / c.rx;
    if (Math.abs(dx) >= 1) return null;
    return c.base - c.ry * Math.sqrt(1 - dx * dx);
  }

  // ---- Gotas ----
  const VIENTO = 0.12; // inclinación de la lluvia (px en horizontal por px en vertical)

  function nuevaGota(enCualquierAltura) {
    return {
      x: Math.random() * (ancho + 80) - 60,
      y: enCualquierAltura ? Math.random() * alto : -Math.random() * 120 - 20,
      largo: 10 + Math.random() * 14,
      velocidad: 650 + Math.random() * 450,  // px por segundo
      opacidad: 0.25 + Math.random() * 0.45,
    };
  }

  function preparar() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ancho = bloque.clientWidth;
    alto = bloque.clientHeight;
    lienzo.width = Math.round(ancho * dpr);
    lienzo.height = Math.round(alto * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cantidad = Math.min(260, Math.max(90, Math.round((ancho * alto) / 4500))); // según el tamaño
    gotas = Array.from({ length: cantidad }, () => nuevaGota(true));
    colocarParaguas(posicion);
    if (!hayMovimiento) dibujar(cubierta());
  }

  // ---- El paraguas como control ----
  // Se deja un margen a cada lado para que el contorno del foco no quede cortado.
  const MARGEN = 14;
  function colocarParaguas(valor) {
    posicion = valor;
    const recorrido = ancho - paraguas.offsetWidth - 2 * MARGEN;
    paraguas.style.transform = `translateX(${(MARGEN + posicion * recorrido).toFixed(1)}px)`;
  }

  function cambiarObjetivo(valor) {
    objetivo = Math.min(1, Math.max(0, valor));
    const porcentaje = Math.round(objetivo * 100);
    paraguas.setAttribute('aria-valuenow', porcentaje);
    paraguas.setAttribute('aria-valuetext',
      porcentaje < 34 ? 'A la izquierda' : porcentaje > 66 ? 'A la derecha' : 'En el centro');
    if (!hayMovimiento) { // sin animación, el paraguas va directo y se redibuja la lluvia fija
      colocarParaguas(objetivo);
      dibujar(cubierta());
    }
  }

  // Ratón o dedo: el centro del paraguas va hacia el puntero.
  // touch-action: pan-y (en el CSS) deja hacer scroll en vertical con el dedo.
  function seguirPuntero(evento) {
    const marco = bloque.getBoundingClientRect();
    const mitad = paraguas.offsetWidth / 2;
    cambiarObjetivo((evento.clientX - marco.left - MARGEN - mitad) / (ancho - 2 * (mitad + MARGEN)));
  }
  bloque.addEventListener('pointermove', seguirPuntero);
  bloque.addEventListener('pointerdown', seguirPuntero);

  paraguas.addEventListener('keydown', (evento) => {
    const pasos = { ArrowLeft: -0.05, ArrowDown: -0.05, ArrowRight: 0.05, ArrowUp: 0.05, PageDown: -0.2, PageUp: 0.2 };
    if (evento.key in pasos) cambiarObjetivo(objetivo + pasos[evento.key]);
    else if (evento.key === 'Home') cambiarObjetivo(0);
    else if (evento.key === 'End') cambiarObjetivo(1);
    else return;
    evento.preventDefault(); // que las flechas no muevan la página
  });

  // ---- Dibujo ----
  function dibujar(c) {
    ctx.clearRect(0, 0, ancho, alto);

    // Luz cálida bajo el paraguas (como en la escena nocturna).
    const luz = ctx.createRadialGradient(c.cx, c.base + c.ry, 0, c.cx, c.base + c.ry, c.rx * 1.6);
    luz.addColorStop(0, 'rgba(226, 166, 50, 0.22)');
    luz.addColorStop(1, 'rgba(226, 166, 50, 0)');
    ctx.fillStyle = luz;
    ctx.fillRect(0, 0, ancho, alto);

    // Gotas: trazos finos inclinados con el viento.
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.3;
    gotas.forEach((gota) => {
      // Sin movimiento, las gotas que quedarían bajo la cubierta no se pintan.
      if (!hayMovimiento) {
        const s = superficie(c, gota.x);
        if (s !== null && gota.y > s) return;
      }
      ctx.strokeStyle = `rgba(243, 235, 221, ${gota.opacidad})`;
      ctx.beginPath();
      ctx.moveTo(gota.x - gota.largo * VIENTO, gota.y - gota.largo);
      ctx.lineTo(gota.x, gota.y);
      ctx.stroke();
    });

    // Salpicaduras sobre la cubierta.
    ctx.fillStyle = 'rgba(243, 235, 221, 0.85)';
    salpicaduras.forEach((s) => {
      ctx.globalAlpha = Math.max(0, s.vida / 0.5);
      ctx.beginPath();
      ctx.arc(s.x, s.y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    });

    // Ondas en el suelo mojado.
    ctx.strokeStyle = 'rgba(243, 235, 221, 0.5)';
    ctx.lineWidth = 1;
    ondas.forEach((o) => {
      ctx.globalAlpha = Math.max(0, o.vida / 0.45);
      ctx.beginPath();
      ctx.ellipse(o.x, o.y, (0.45 - o.vida) * 30 + 2, (0.45 - o.vida) * 6 + 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }

  // ---- Movimiento (un fotograma) ----
  function avanzar(dt) {
    posicion += (objetivo - posicion) * Math.min(1, dt * 9);
    colocarParaguas(posicion);
    const c = cubierta();
    const suelo = alto - 18;

    gotas.forEach((gota, i) => {
      const antes = gota.y;
      gota.y += gota.velocidad * dt;
      gota.x += gota.velocidad * VIENTO * dt;

      // ¿Ha cruzado la cubierta en este fotograma? Salpica y se cuenta.
      const s = superficie(c, gota.x);
      if (s !== null && antes < s && gota.y >= s) {
        const lado = gota.x < c.cx ? -1 : 1; // resbala hacia el lado por el que ha caído
        for (let n = 0; n < 3; n++) {
          salpicaduras.push({
            x: gota.x, y: s,
            vx: lado * (40 + Math.random() * 120), vy: -(60 + Math.random() * 120),
            vida: 0.5,
          });
        }
        paradas += 1;
        gotas[i] = nuevaGota(false);
      } else if (gota.y > suelo) {
        ondas.push({ x: gota.x, y: suelo + Math.random() * 12, vida: 0.45 });
        gotas[i] = nuevaGota(false);
      }
    });

    salpicaduras.forEach((s) => {
      s.vy += 1400 * dt; // gravedad
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vida -= dt;
    });
    salpicaduras = salpicaduras.filter((s) => s.vida > 0);
    ondas.forEach((o) => { o.vida -= dt; });
    ondas = ondas.filter((o) => o.vida > 0);

    cuenta.textContent = paradas.toLocaleString('es-ES');
    dibujar(c);
  }

  new ResizeObserver(preparar).observe(bloque);

  if (!hayMovimiento) return;

  // Solo se anima mientras el bloque está en pantalla.
  let enPantalla = false;
  let ultimo = 0;
  function fotograma(tiempo) {
    if (!enPantalla) return;
    const dt = Math.min(0.05, (tiempo - ultimo) / 1000 || 0); // si la pestaña estuvo parada, sin saltos
    ultimo = tiempo;
    avanzar(dt);
    requestAnimationFrame(fotograma);
  }
  new IntersectionObserver(([entrada]) => {
    const antes = enPantalla;
    enPantalla = entrada.isIntersecting;
    if (enPantalla && !antes) {
      ultimo = performance.now();
      requestAnimationFrame(fotograma);
    }
  }).observe(bloque);
}


// ---------- Arranque ----------

seguirLuz();
ampliarLaminas();
sujetarParaguas();
