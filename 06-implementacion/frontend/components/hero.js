'use strict';

/* Carrusel de portada: comparte los detalles publicados con el catálogo. */
(() => {
  const AUTOPLAY_MS = 4000;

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
    let temporizador = null;
    let cursorDentro = carrusel.matches(':hover');
    let terminarTransicion = null;
    const movimientoReducido = window.matchMedia('(prefers-reduced-motion: reduce)');

    const deslizar = (saliente, entrante, direccion) => {
      if (!superficie || movimientoReducido.matches || typeof entrante.animate !== 'function') return;

      const estiloOriginal = saliente.getAttribute('style');
      const ariaOriginal = saliente.getAttribute('aria-hidden');
      const inertOriginal = saliente.inert;
      const overflowOriginal = superficie.style.overflow;
      superficie.style.overflow = 'hidden';
      saliente.hidden = false;
      saliente.inert = true;
      saliente.setAttribute('aria-hidden', 'true');
      Object.assign(saliente.style, { position: 'absolute', top: '0', left: '0', width: '100%' });

      const opciones = { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };
      const salida = saliente.animate([
        { transform: 'translateX(0)' },
        { transform: `translateX(${-direccion * 100}%)` },
      ], opciones);
      const entrada = entrante.animate([
        { transform: `translateX(${direccion * 100}%)` },
        { transform: 'translateX(0)' },
      ], opciones);

      // Un nuevo clic finaliza el cambio anterior antes de iniciar otro.
      let finalizada = false;
      terminarTransicion = () => {
        if (finalizada) return;
        finalizada = true;
        salida.cancel();
        entrada.cancel();
        saliente.hidden = true;
        saliente.inert = inertOriginal;
        if (ariaOriginal === null) saliente.removeAttribute('aria-hidden');
        else saliente.setAttribute('aria-hidden', ariaOriginal);
        if (estiloOriginal === null) saliente.removeAttribute('style');
        else saliente.setAttribute('style', estiloOriginal);
        superficie.style.overflow = overflowOriginal;
        terminarTransicion = null;
      };
      entrada.onfinish = terminarTransicion;
    };

    const mostrar = (destino, anunciar = true) => {
      terminarTransicion?.();
      const nueva = (destino + diapositivas.length) % diapositivas.length;
      const cambia = nueva !== actual;
      const saliente = diapositivas[actual];
      const direccion = destino >= actual ? 1 : -1;
      const trasladarFoco = cambia && diapositivas[actual].contains(document.activeElement);

      diapositivas.forEach((diapositiva, indice) => {
        diapositiva.hidden = indice !== nueva;
      });
      puntos.forEach(punto => {
        punto.setAttribute('aria-pressed', String(Number(punto.dataset.heroIr) === nueva));
      });
      actual = nueva;

      if (contador) contador.textContent = (actual + 1) + ' / ' + diapositivas.length;
      if (cambia && estado) {
        // El avance automático actualiza el estado sin interrumpir al lector de pantalla.
        estado.setAttribute('aria-live', anunciar ? 'polite' : 'off');
        const nombre = diapositivas[actual].querySelector('.hero-carrusel__titulo')?.textContent.trim() || '';
        estado.textContent = 'Programa ' + (actual + 1) + ' de ' + diapositivas.length + ': ' + nombre;
      }
      if (trasladarFoco) {
        const destinoFoco = diapositivas[actual].querySelector('[data-hero-detalle]') || carrusel;
        destinoFoco.focus({ preventScroll: true });
      }
      if (cambia) deslizar(saliente, diapositivas[actual], direccion);
    };

    const detenerAutoplay = () => {
      window.clearTimeout(temporizador);
      temporizador = null;
    };

    const reiniciarAutoplay = () => {
      detenerAutoplay();
      if (!multiples || cursorDentro || document.hidden) return;
      temporizador = window.setTimeout(() => {
        mostrar(actual + 1, false);
        reiniciarAutoplay();
      }, AUTOPLAY_MS);
    };

    const navegar = destino => {
      mostrar(destino);
      reiniciarAutoplay();
    };

    carrusel.addEventListener('mouseenter', () => {
      cursorDentro = true;
      detenerAutoplay();
    });
    carrusel.addEventListener('mouseleave', () => {
      cursorDentro = false;
      reiniciarAutoplay();
    });
    // Al volver a una pestaña visible, se espera un intervalo completo.
    document.addEventListener('visibilitychange', reiniciarAutoplay);

    carrusel.querySelectorAll('.hero-carrusel__controles, .hero-carrusel__puntos').forEach(grupo => {
      grupo.hidden = !multiples;
    });
    [anterior, siguiente].forEach(boton => {
      if (boton) boton.disabled = !multiples;
    });
    carrusel.classList.add('hero-carrusel--activo');
    carrusel.classList.toggle('hero-carrusel--unico', !multiples);
    mostrar(actual, false);
    reiniciarAutoplay();

    carrusel.addEventListener('click', evento => {
      const boton = evento.target.closest('button');
      if (!boton || !carrusel.contains(boton)) return;

      if (boton.matches('[data-hero-detalle]')) {
        const uid = boton.dataset.carrera;
        if (uid && typeof ModalCarreras !== 'undefined') ModalCarreras.abrir(uid, boton);
        return;
      }
      if (!multiples) return;
      if (boton === anterior) navegar(actual - 1);
      else if (boton === siguiente) navegar(actual + 1);
      else if (boton.matches('[data-hero-ir]')) {
        const destino = Number(boton.dataset.heroIr);
        if (Number.isInteger(destino) && destino >= 0 && destino < diapositivas.length) navegar(destino);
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
      navegar(destino);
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
          navegar(actual + (dx < 0 ? 1 : -1));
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
