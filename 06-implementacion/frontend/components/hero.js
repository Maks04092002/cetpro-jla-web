'use strict';

/* Carrusel manual de portada: comparte los detalles publicados con el catálogo. */
(() => {
  const iniciar = () => {
    const carrusel = document.getElementById('hero-carrusel');
    if (!carrusel || carrusel.dataset.heroInicializado === 'true') return;

    const diapositivas = Array.from(carrusel.querySelectorAll('[data-hero-slide]'));
    if (!diapositivas.length) return;
    carrusel.dataset.heroInicializado = 'true';

    const anterior = carrusel.querySelector('[data-hero-anterior]');
    const siguiente = carrusel.querySelector('[data-hero-siguiente]');
    const puntos = Array.from(carrusel.querySelectorAll('[data-hero-ir]'));
    const contador = carrusel.querySelector('[data-hero-indice]');
    const estado = carrusel.querySelector('[data-hero-estado]');
    const superficie = carrusel.querySelector('.hero-carrusel__slides');
    const multiples = diapositivas.length > 1;
    let actual = Math.max(0, diapositivas.findIndex(diapositiva => !diapositiva.hidden));

    const mostrar = (destino, anunciar = true) => {
      const nueva = (destino + diapositivas.length) % diapositivas.length;
      const cambia = nueva !== actual;
      const trasladarFoco = cambia && diapositivas[actual].contains(document.activeElement);

      diapositivas.forEach((diapositiva, indice) => {
        diapositiva.hidden = indice !== nueva;
      });
      puntos.forEach(punto => {
        punto.setAttribute('aria-pressed', String(Number(punto.dataset.heroIr) === nueva));
      });
      actual = nueva;

      if (contador) contador.textContent = (actual + 1) + ' / ' + diapositivas.length;
      if (anunciar && cambia && estado) {
        const nombre = diapositivas[actual].querySelector('.hero-carrusel__titulo')?.textContent.trim() || '';
        estado.textContent = 'Programa ' + (actual + 1) + ' de ' + diapositivas.length + ': ' + nombre;
      }
      if (trasladarFoco) {
        const destinoFoco = diapositivas[actual].querySelector('[data-hero-detalle]') || carrusel;
        destinoFoco.focus({ preventScroll: true });
      }
    };

    carrusel.querySelectorAll('.hero-carrusel__controles, .hero-carrusel__puntos').forEach(grupo => {
      grupo.hidden = !multiples;
    });
    [anterior, siguiente].forEach(boton => {
      if (boton) boton.disabled = !multiples;
    });
    carrusel.classList.add('hero-carrusel--activo');
    carrusel.classList.toggle('hero-carrusel--unico', !multiples);
    mostrar(actual, false);

    carrusel.addEventListener('click', evento => {
      const boton = evento.target.closest('button');
      if (!boton || !carrusel.contains(boton)) return;

      if (boton.matches('[data-hero-detalle]')) {
        const uid = boton.dataset.carrera;
        if (uid && typeof ModalCarreras !== 'undefined') ModalCarreras.abrir(uid, boton);
        return;
      }
      if (!multiples) return;
      if (boton === anterior) mostrar(actual - 1);
      else if (boton === siguiente) mostrar(actual + 1);
      else if (boton.matches('[data-hero-ir]')) {
        const destino = Number(boton.dataset.heroIr);
        if (Number.isInteger(destino) && destino >= 0 && destino < diapositivas.length) mostrar(destino);
      }
    });

    carrusel.addEventListener('keydown', evento => {
      if (!multiples || evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
      if (evento.target.closest('input, textarea, select, [contenteditable="true"]')) return;

      let destino;
      if (evento.key === 'ArrowRight') destino = actual + 1;
      else if (evento.key === 'ArrowLeft') destino = actual - 1;
      else if (evento.key === 'Home') destino = 0;
      else if (evento.key === 'End') destino = diapositivas.length - 1;
      else return;

      evento.preventDefault();
      mostrar(destino);
    });

    // El navegador conserva el desplazamiento vertical y el zoom del teléfono.
    let gesto = null;
    if (multiples && superficie) {
      superficie.addEventListener('pointerdown', evento => {
        if (!evento.isPrimary || !['touch', 'pen'].includes(evento.pointerType)) return;
        if (evento.target.closest('button, a, input, textarea, select')) return;
        gesto = { id: evento.pointerId, x: evento.clientX, y: evento.clientY };
      }, { passive: true });
      superficie.addEventListener('pointerup', evento => {
        if (!gesto || evento.pointerId !== gesto.id) return;
        const dx = evento.clientX - gesto.x;
        const dy = evento.clientY - gesto.y;
        gesto = null;
        if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy) * 1.3) {
          mostrar(actual + (dx < 0 ? 1 : -1));
        }
      }, { passive: true });
      ['pointercancel', 'pointerleave'].forEach(nombre => {
        superficie.addEventListener(nombre, () => { gesto = null; }, { passive: true });
      });
    }

    // Si una fotografía falla, siguen disponibles el nombre y los detalles.
    diapositivas.forEach(diapositiva => {
      const imagen = diapositiva.querySelector('img');
      if (!imagen) return;
      const sinImagen = () => {
        imagen.hidden = true;
        diapositiva.classList.add('hero-carrusel__slide--sin-imagen');
      };
      imagen.addEventListener('error', sinImagen, { once: true });
      if (imagen.complete && !imagen.naturalWidth) sinImagen();
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar, { once: true });
  } else iniciar();
})();
