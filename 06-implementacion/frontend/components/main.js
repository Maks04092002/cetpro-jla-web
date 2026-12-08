/**
 * ================================================================
 * CETPRO JOAQUÍN LÓPEZ ANTAY — JavaScript Principal
 * main.js | Versión 2.0 — datos del contrato con el Sistema de Gestión Académica
 * Vanilla JS puro (ES6+) — Sin librerías externas
 * ================================================================
 */

'use strict';

/* ════════════════════════════════════════════════════════════════
   DATOS DEL SITIO
   Los inserta el servidor a partir de las vistas contenido.v_* del
   Sistema de Gestión Académica (contrato con la web institucional).
   Viajan en <script id="datos-sitio" type="application/json">.
   ════════════════════════════════════════════════════════════════ */
const DATOS_SITIO = (() => {
  try { return JSON.parse(document.getElementById('datos-sitio')?.textContent || '{}'); }
  catch { return {}; }
})();
// La galería propia de la web no existe en el contrato: queda vacía y el mural se oculta.
DATOS_SITIO.galeria = Array.isArray(DATOS_SITIO.galeria) ? DATOS_SITIO.galeria : [];

// Enlaces a redes: salen de contenido.v_enlaces (si no hay, el botón se oculta).
const CONFIG = {
  whatsapp: '',      // número para wa.me, deducido de un enlace https://wa.me/...
  facebook: '',
  youtube:  '',
  youtubeVideo: '',  // propio de la web (variable de entorno), no del contrato
  testimonios: [],
};
Object.entries(DATOS_SITIO.config || {}).forEach(([clave, valor]) => {
  if (typeof valor === 'string') CONFIG[clave] = valor;
});

const enlaceWhatsApp = (texto) => CONFIG.whatsapp
  ? `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}` : '';

/* ────────────────────────────────────────────────────────────────
   MÓDULO 1: MENÚ HAMBURGUESA
   Controla la apertura/cierre del menú en dispositivos móviles.
   Gestiona: animación de la X, panel deslizante, overlay y
   accesibilidad (aria-expanded, aria-label, focus trap).
   ──────────────────────────────────────────────────────────────── */
const MenuHamburguesa = (() => {

  // ── Referencias al DOM ──
  const btnHamburguesa = document.getElementById('hamburger-btn');
  const navPrincipal   = document.getElementById('main-nav');
  const overlay        = document.getElementById('nav-overlay');
  const header         = document.getElementById('header');
  const vistaMovil     = window.matchMedia('(max-width: 1023px)');

  // ── Estado ──
  let estaAbierto = false;

  const sincronizarAccesibilidad = () => {
    const oculto = vistaMovil.matches && !estaAbierto;
    navPrincipal.inert = oculto;
    if (oculto) navPrincipal.setAttribute('aria-hidden', 'true');
    else navPrincipal.removeAttribute('aria-hidden');
  };

  /**
   * Abre el menú móvil.
   * - Agrega clases CSS para las animaciones.
   * - Actualiza atributos aria para accesibilidad.
   * - Bloquea el scroll del body.
   */
  const abrirMenu = () => {
    if (!vistaMovil.matches) return;
    document.body.style.setProperty('--menu-top', `${header.getBoundingClientRect().bottom}px`);
    estaAbierto = true;

    // Animaciones CSS
    btnHamburguesa.classList.add('hamburger--open');
    navPrincipal.classList.add('nav--open');

    // Mostrar overlay con pequeño retraso para la transición
    overlay.style.display = 'block';
    // Forzar reflow para que la transición CSS funcione
    overlay.getBoundingClientRect();
    overlay.classList.add('nav-overlay--visible');

    // Accesibilidad
    btnHamburguesa.setAttribute('aria-expanded', 'true');
    btnHamburguesa.setAttribute('aria-label', 'Cerrar menú de navegación');
    sincronizarAccesibilidad();

    // Bloquear scroll del documento mientras el menú está abierto
    document.body.style.overflow = 'hidden';
    navPrincipal.querySelector('a[href]')?.focus();
  };

  /**
   * Cierra el menú móvil.
   * - Elimina clases de animación.
   * - Restaura atributos aria.
   * - Desbloquea el scroll del body.
   */
  const cerrarMenu = () => {
    estaAbierto = false;

    // Revertir animaciones CSS
    btnHamburguesa.classList.remove('hamburger--open');
    navPrincipal.classList.remove('nav--open');

    // Ocultar overlay (esperar a que termine la transición)
    overlay.classList.remove('nav-overlay--visible');
    setTimeout(() => {
      if (!estaAbierto) {
        overlay.style.display = 'none';
      }
    }, 280); // Coincidir con --transition-slow en CSS

    // Accesibilidad
    btnHamburguesa.setAttribute('aria-expanded', 'false');
    btnHamburguesa.setAttribute('aria-label', 'Abrir menú de navegación');
    // Evitar que el foco quede dentro de un panel que pasa a ser inert.
    if (navPrincipal.contains(document.activeElement) && vistaMovil.matches) {
      btnHamburguesa.focus();
    }
    sincronizarAccesibilidad();

    // Restaurar scroll del documento
    document.body.style.overflow = '';
  };

  /**
   * Alterna el estado del menú.
   */
  const toggleMenu = () => {
    if (estaAbierto) {
      cerrarMenu();
    } else {
      abrirMenu();
    }
  };

  /**
   * Inicializa los event listeners del menú hamburguesa.
   */
  const init = () => {
    if (!btnHamburguesa || !navPrincipal || !overlay) return;
    sincronizarAccesibilidad();

    // Click en el botón hamburguesa
    btnHamburguesa.addEventListener('click', toggleMenu);

    // Click en el overlay cierra el menú
    overlay.addEventListener('click', () => {
      cerrarMenu();
      btnHamburguesa.focus();
    });

    // Click en un enlace del menú cierra el panel (móvil)
    const enlacesNav = navPrincipal.querySelectorAll('.nav__link, .btn--cta');
    enlacesNav.forEach(enlace => {
      enlace.addEventListener('click', () => {
        // Solo cerrar si estamos en móvil (menú panel activo)
        if (vistaMovil.matches) {
          cerrarMenu();
        }
      });
    });

    // Tecla ESC cierra el menú
    document.addEventListener('keydown', (evento) => {
      if (evento.key === 'Escape' && estaAbierto) {
        cerrarMenu();
        btnHamburguesa.focus(); // Retornar foco al botón (accesibilidad)
      }
      if (evento.key === 'Tab' && estaAbierto) {
        const controles = Array.from(header.querySelectorAll('a[href], button:not([disabled])'))
          .filter(el => el.getClientRects().length && !el.closest('[inert]'));
        const primero = controles[0];
        const ultimo = controles[controles.length - 1];
        if (evento.shiftKey && (document.activeElement === primero || !header.contains(document.activeElement))) {
          evento.preventDefault();
          ultimo?.focus();
        } else if (!evento.shiftKey && (document.activeElement === ultimo || !header.contains(document.activeElement))) {
          evento.preventDefault();
          primero?.focus();
        }
      }
    });

    // Al redimensionar a desktop: cerrar el menú y limpiar estado
    vistaMovil.addEventListener('change', () => {
      if (!vistaMovil.matches && estaAbierto) cerrarMenu();
      sincronizarAccesibilidad();
    });
    window.addEventListener('resize', () => {
      if (estaAbierto) document.body.style.setProperty('--menu-top', `${header.getBoundingClientRect().bottom}px`);
    });
  };

  // API pública del módulo
  return { init, cerrarMenu, abrirMenu };

})();


/* ────────────────────────────────────────────────────────────────
   MÓDULO 2: HEADER SCROLL EFFECT
   Detecta el scroll de la página y agrega la clase .header--scrolled
   para cambiar el fondo del header a oscuro/translúcido.
   ──────────────────────────────────────────────────────────────── */
const HeaderScroll = (() => {

  const header = document.getElementById('header');
  const SCROLL_UMBRAL = 60; // píxeles de scroll para activar el cambio

  /**
   * Actualiza el estado del header según la posición del scroll.
   * Se llama usando requestAnimationFrame para optimizar performance.
   */
  const actualizarHeader = () => {
    const scrollActual = window.scrollY || window.pageYOffset;

    if (scrollActual > SCROLL_UMBRAL) {
      header.classList.add('header--scrolled');
    } else {
      header.classList.remove('header--scrolled');
    }
  };

  /**
   * Inicializa el observer de scroll con throttling via rAF.
   * requestAnimationFrame garantiza máximo 60fps sin bloquear el hilo.
   */
  const init = () => {
    if (!header) return;

    let rafId = null;

    const onScroll = () => {
      if (rafId) return; // Throttle: ignorar si ya hay un rAF pendiente
      rafId = requestAnimationFrame(() => {
        actualizarHeader();
        rafId = null;
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });

    // Ejecutar al cargar por si ya está en medio de la página (F5)
    actualizarHeader();
  };

  return { init };

})();


/* ────────────────────────────────────────────────────────────────
   MÓDULO 3: NAVEGACIÓN ACTIVA (ScrollSpy)
   Detecta qué sección está en el viewport y marca el enlace
   del menú correspondiente como activo (.nav__link--active).
   ──────────────────────────────────────────────────────────────── */
const ScrollSpy = (() => {

  /**
   * Actualiza el enlace activo según la sección visible.
   */
  const actualizarEnlaceActivo = () => {
    const secciones = document.querySelectorAll('section[id]:not([hidden])');
    const enlacesNav = document.querySelectorAll('.nav__link');

    // Antes de alcanzar la portada (por ejemplo, bajo el aviso local), seguimos en Inicio.
    let seccionActiva = 'inicio';
    const scrollY = window.scrollY + (document.getElementById('header')?.offsetHeight || 72) + 24;

    // Encontrar la sección cuyo top es menor al scroll actual
    secciones.forEach(seccion => {
      const destinoNav = seccion.id === 'convocatoria' ? 'carreras'
        : seccion.id === 'noticias' ? 'redes' : seccion.id;
      if (seccion.offsetTop <= scrollY && Array.from(enlacesNav).some(a => a.hash === `#${destinoNav}`)) {
        seccionActiva = destinoNav;
      }
    });

    // Actualizar clases en los enlaces
    enlacesNav.forEach(enlace => {
      enlace.classList.remove('nav__link--active');
      enlace.removeAttribute('aria-current');

      if (enlace.getAttribute('href') === `#${seccionActiva}`) {
        enlace.classList.add('nav__link--active');
        enlace.setAttribute('aria-current', 'location');
      }
    });
  };

  const init = () => {
    let rafId = null;

    const onScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        actualizarEnlaceActivo();
        rafId = null;
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    actualizarEnlaceActivo(); // Ejecutar al cargar
  };

  return { init };

})();


/* ────────────────────────────────────────────────────────────────
   MÓDULO 4: SCROLL SUAVE PARA ANCLAJES (accesibilidad mejorada)
   Asegura scroll suave en navegadores que no soporten CSS
   scroll-behavior, con compensación del header fijo.
   ──────────────────────────────────────────────────────────────── */
const SmoothScroll = (() => {

  const init = () => {
    // Delegar permite cerrar primero el menú o modal antes de enfocar el destino.
    document.addEventListener('click', (evento) => {
      if (evento.defaultPrevented || evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;
      const enlace = evento.target.closest('a[href^="#"]');
      const href = enlace?.getAttribute('href');
      if (!href || href === '#') return;

      let id;
      try { id = decodeURIComponent(href.slice(1)); }
      catch { return; }
      const destino = document.getElementById(id);
      if (!destino || destino.hidden) return;
      evento.preventDefault();

      const headerHeight = document.getElementById('header')?.offsetHeight || 72;
      const posicionDestino = destino.getBoundingClientRect().top + window.scrollY - headerHeight - 16;
      if (!destino.hasAttribute('tabindex')) {
        destino.setAttribute('tabindex', '-1');
        destino.addEventListener('blur', () => destino.removeAttribute('tabindex'), { once: true });
      }
      destino.focus({ preventScroll: true });
      if (window.location.hash !== href) window.history.pushState(null, '', href);
      window.scrollTo({
        top: posicionDestino,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
      });
    });
  };

  return { init };

})();


/* ════════════════════════════════════════════════════════════════
   INICIALIZACIÓN PRINCIPAL
   DOMContentLoaded garantiza que el DOM está listo antes de
   ejecutar cualquier módulo.
   ════════════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {

  // Inicializar módulos — Paso 1
  MenuHamburguesa.init();
  HeaderScroll.init();
  ScrollSpy.init();
  SmoothScroll.init();

  // Inicializar módulos — Paso 2: Carreras
  TabsFiltros.init();
  ModalCarreras.init();

  // Inicializar módulos — Paso 3: Inscripción y Footer
  AcordeonFAQ.init();

  // Inicializar módulos — Paso 4: Hero, fotos y redes

  FotosCarreras.init();
  Redes.init();

  const anio = document.getElementById('anio');
  if (anio) anio.textContent = new Date().getFullYear();

});


/* ════════════════════════════════════════════════════════════════
   PASO 2: MÓDULOS DE CARRERAS
   ════════════════════════════════════════════════════════════════ */


/* ────────────────────────────────────────────────────────────────
   MÓDULO 6: BASE DE DATOS DE CARRERAS
   Catálogo estático con toda la información de cada programa.
   Se consume desde ModalCarreras para poblar el modal dinámico.
   ──────────────────────────────────────────────────────────────── */
// Viene del módulo Especialidades del panel; el catálogo de abajo es solo respaldo.
// Programas de contenido.v_programas (con turnos y requisitos de sus convocatorias).
const CARRERAS_DATA = DATOS_SITIO.especialidades || {};


/* ────────────────────────────────────────────────────────────────
   MÓDULO 7: TABS / FILTROS DINÁMICOS
   Filtra las tarjetas de carrera según la pestaña seleccionada.
   Gestiona: estado activo de tabs, visibilidad de cards, contador
   de resultados y mensaje de sin resultados.
   ──────────────────────────────────────────────────────────────── */
const TabsFiltros = (() => {

  // ── Referencias al DOM ──
  const tabs       = document.querySelectorAll('.tab[data-filter]');
  const tarjetas   = document.querySelectorAll('.card[data-category]');
  const contVis    = document.getElementById('visible-count');
  const msgVacio   = document.getElementById('carreras-empty');

  /**
   * Aplica el filtro dado al grid de tarjetas.
   * @param {string} filtro - 'todos' | 'auxiliar' | 'tecnico'
   */
  const aplicarFiltro = (filtro) => {
    let visibles = 0;

    tarjetas.forEach(tarjeta => {
      const categoria = tarjeta.getAttribute('data-category');
      const mostrar   = filtro === 'todos' || categoria === filtro;

      if (mostrar) {
        tarjeta.classList.remove('card--hidden');
        visibles++;
      } else {
        tarjeta.classList.add('card--hidden');
      }
    });

    // Actualizar contador
    if (contVis) contVis.textContent = visibles;

    // Mostrar/ocultar mensaje de sin resultados
    if (msgVacio) {
      msgVacio.hidden = visibles > 0;
    }
  };

  /**
   * Actualiza el estado visual (active) de los botones tab.
   * @param {HTMLElement} tabActivo - El botón que fue clickeado.
   */
  const actualizarTabActivo = (tabActivo) => {
    tabs.forEach(tab => {
      const estaActivo = tab === tabActivo;
      tab.classList.toggle('tab--active', estaActivo);
      tab.setAttribute('aria-selected', estaActivo.toString());
      tab.tabIndex = estaActivo ? 0 : -1;
    });
    document.getElementById('carreras-grid')?.setAttribute('aria-labelledby', tabActivo.id);
  };

  /**
   * Manejador de click en un tab.
   * @param {Event} evento
   */
  const manejarClick = (evento) => {
    const tab    = evento.currentTarget;
    const filtro = tab.getAttribute('data-filter');

    actualizarTabActivo(tab);
    aplicarFiltro(filtro);
  };

  /**
   * Permite navegar entre tabs con las teclas ← y → (accesibilidad ARIA).
   * @param {KeyboardEvent} evento
   */
  const manejarTeclado = (evento) => {
    const listaTabsArr = Array.from(tabs);
    const indiceActual = listaTabsArr.indexOf(document.activeElement);

    let indiceSiguiente = indiceActual;

    if (evento.key === 'ArrowRight') {
      indiceSiguiente = (indiceActual + 1) % listaTabsArr.length;
    } else if (evento.key === 'ArrowLeft') {
      indiceSiguiente = (indiceActual - 1 + listaTabsArr.length) % listaTabsArr.length;
    } else if (evento.key === 'Home') {
      indiceSiguiente = 0;
    } else if (evento.key === 'End') {
      indiceSiguiente = listaTabsArr.length - 1;
    } else {
      return; // Ignorar otras teclas
    }

    evento.preventDefault();
    listaTabsArr[indiceSiguiente].focus();
    listaTabsArr[indiceSiguiente].click();
  };

  const init = () => {
    if (!tabs.length) return;

    tabs.forEach(tab => {
      tab.addEventListener('click', manejarClick);
      tab.addEventListener('keydown', manejarTeclado);
    });

    // Estado inicial: mostrar todos
    actualizarTabActivo(tabs[0]);
    aplicarFiltro('todos');
  };

  return { init };

})();


/* ────────────────────────────────────────────────────────────────
   MÓDULO 8: MODAL DE CARRERA
   Abre una ventana emergente con los detalles de la carrera
   seleccionada. Puebla el contenido dinámicamente desde
   CARRERAS_DATA. Gestiona: apertura, cierre, ESC, click fuera,
   trap de foco y actualización de colores dinámicos.
   ──────────────────────────────────────────────────────────────── */
const ModalCarreras = (() => {

  // ── Referencias al DOM ──
  const overlay      = document.getElementById('modal-overlay');
  const modal        = document.getElementById('modal');
  const btnCerrar    = document.getElementById('modal-close-btn');
  const btnCerrarGh  = document.getElementById('modal-cerrar-ghost-btn');
  const btnCta       = document.getElementById('modal-cta-btn');

  // Elementos de contenido del modal
  const elColorBar   = document.getElementById('modal-color-bar');
  const elCicloBadge = document.getElementById('modal-ciclo-badge');
  const elTitulo     = document.getElementById('modal-carrera-titulo');
  const elDuracion   = document.getElementById('modal-duracion');
  const elDesc       = document.getElementById('modal-descripcion');
  const elRequisitos = document.getElementById('modal-requisitos');
  const elTurnos     = document.getElementById('modal-turnos');

  // Estado
  let estaAbierto = false;
  let carreraActual = null;
  let ultimoEnfocado = null; // Para restaurar el foco al cerrar
  const fondoInert = new Map();

  // Aislar el diálogo sin volver inert a su contenedor principal.
  const aislarModal = () => {
    let rama = overlay;
    while (rama.parentElement && rama !== document.body) {
      Array.from(rama.parentElement.children).forEach(elemento => {
        if (elemento !== rama && !fondoInert.has(elemento)) {
          fondoInert.set(elemento, elemento.inert);
          elemento.inert = true;
        }
      });
      rama = rama.parentElement;
    }
  };

  /**
   * Puebla el modal con los datos de la carrera.
   * @param {string} idCarrera - Clave en CARRERAS_DATA
   */
  const poblarModal = (idCarrera) => {
    const datos = CARRERAS_DATA[idCarrera];
    if (!datos) return false;

    // ── Barra de color dinámica ──
    if (elColorBar) {
      elColorBar.style.background = 'var(--color-accent)';
    }

    // ── Badge de ciclo ──
    if (elCicloBadge) {
      elCicloBadge.textContent = datos.ciclo;
      const esTecnico = datos.ciclo.includes('Técnico') && !datos.ciclo.includes('Auxiliar');
      elCicloBadge.style.background = esTecnico ? 'var(--color-primary-light)' : 'var(--color-neutral)';
      elCicloBadge.style.color = 'var(--color-primary-dark)';
    }

    // ── Título, duración, descripción ──
    if (elTitulo)   elTitulo.textContent   = datos.nombre;
    if (elDuracion) elDuracion.textContent  = datos.duracion;
    if (elDesc)     elDesc.textContent      = datos.descripcion;

    // ── Lista de requisitos ──
    // (textContent: los textos vienen del panel y nunca se interpretan como HTML)
    if (elRequisitos) {
      elRequisitos.closest('.modal__section').hidden = !datos.requisitos.length;
      elRequisitos.replaceChildren(...datos.requisitos.map(req => {
        const li = document.createElement('li');
        li.textContent = req;
        return li;
      }));
    }

    // ── Chips de turnos ──
    if (elTurnos) {
      elTurnos.closest('.modal__section').hidden = !datos.turnos.length;
      elTurnos.replaceChildren(...datos.turnos.map(turno => {
        const chip = document.createElement('span');
        chip.className = 'turno-chip';
        chip.textContent = turno;
        return chip;
      }));
    }

    carreraActual = idCarrera;
    return true;
  };

  /**
   * Abre el modal para una carrera específica.
   * @param {string} idCarrera
   * @param {HTMLElement} elementoOrigen - Botón que disparó la apertura
   */
  const abrir = (idCarrera, elementoOrigen) => {
    if (!overlay || !modal) return;

    const exito = poblarModal(idCarrera);
    if (!exito) return;

    ultimoEnfocado = elementoOrigen;
    estaAbierto    = true;

    // Mostrar overlay
    overlay.inert = false;
    overlay.removeAttribute('aria-hidden');
    overlay.classList.add('modal-overlay--visible');
    overlay.scrollTop = 0;
    modal.scrollTop = 0;

    // Bloquear scroll del fondo
    document.body.style.overflow = 'hidden';

    // El foco no depende de la duración de una animación.
    btnCerrar?.focus({ preventScroll: true });
    aislarModal();
  };

  /**
   * Cierra el modal.
   */
  const cerrar = () => {
    if (!overlay) return;
    estaAbierto = false;

    // Restaurar scroll
    document.body.style.overflow = '';
    fondoInert.forEach((previo, elemento) => { elemento.inert = previo; });
    fondoInert.clear();

    // Restaurar foco al elemento que abrió el modal
    if (ultimoEnfocado) {
      ultimoEnfocado.focus({ preventScroll: true });
      ultimoEnfocado = null;
    }
    overlay.setAttribute('aria-hidden', 'true');
    overlay.inert = true;
    overlay.classList.remove('modal-overlay--visible');
  };

  /**
   * Trap de foco: mantiene el foco dentro del modal mientras está abierto.
   * @param {KeyboardEvent} evento
   */
  const trampaFoco = (evento) => {
    if (!estaAbierto || evento.key !== 'Tab') return;

    const focusables = modal.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const primero = focusables[0];
    const ultimo  = focusables[focusables.length - 1];

    if (evento.shiftKey) {
      // Shift+Tab: si el foco está en el primero, ir al último
      if (document.activeElement === primero) {
        evento.preventDefault();
        ultimo.focus();
      }
    } else {
      // Tab: si el foco está en el último, volver al primero
      if (document.activeElement === ultimo) {
        evento.preventDefault();
        primero.focus();
      }
    }
  };

  /**
   * Inicializa todos los event listeners del modal.
   */
  const init = () => {
    if (!overlay || !modal) return;
    overlay.inert = true;

    // Botones de cerrar (X y "Cerrar")
    [btnCerrar, btnCerrarGh].forEach(btn => {
      if (btn) btn.addEventListener('click', cerrar);
    });

    // Click en el CTA: lleva al formulario de solicitud de información
    // con el programa ya elegido (no hay preinscripción en línea).
    if (btnCta) {
      btnCta.addEventListener('click', () => {
        const select = document.getElementById('f-programa');
        if (select && carreraActual) select.value = carreraActual;
        cerrar();
      });
    }

    // Click en el overlay (fuera del panel) cierra el modal
    overlay.addEventListener('click', (evento) => {
      if (evento.target === overlay) cerrar();
    });

    // ESC cierra el modal
    document.addEventListener('keydown', (evento) => {
      if (evento.key === 'Escape' && estaAbierto) cerrar();
    });

    // Trap de foco dentro del modal
    document.addEventListener('keydown', trampaFoco);

    // ── Delegación de eventos: botones "Ver Detalles" en las tarjetas ──
    // Un solo listener en el grid captura todos los clicks (más eficiente)
    const grid = document.getElementById('carreras-grid');
    if (grid) {
      grid.addEventListener('click', (evento) => {
        const btn = evento.target.closest('.card__btn-detalle');
        if (!btn) return;

        const idCarrera = btn.getAttribute('data-carrera');
        if (idCarrera) abrir(idCarrera, btn);
      });
    }
  };

  // API pública
  return { init, abrir, cerrar };

})();



/* ════════════════════════════════════════════════════════════════
   PASO 3: MÓDULOS ACORDEÓN Y FORMULARIO
   ════════════════════════════════════════════════════════════════ */

/* ─── MÓDULO 9: ACORDEÓN FAQ ─────────────────────────────────── */
const AcordeonFAQ = (() => {

  const triggers = document.querySelectorAll('.accordion__trigger');

  /**
   * Abre o cierra un item del acordeón.
   * Usa max-height para una animación CSS fluida.
   */
  const toggleItem = (trigger) => {
    const panel   = document.getElementById(trigger.getAttribute('aria-controls'));
    const abierto = trigger.getAttribute('aria-expanded') === 'true';

    // Cerrar todos los demás (one-open)
    triggers.forEach(t => {
      if (t !== trigger) {
        t.setAttribute('aria-expanded', 'false');
        const p = document.getElementById(t.getAttribute('aria-controls'));
        if (p) { p.style.maxHeight = '0'; p.hidden = false; }
      }
    });

    // Alternar el actual
    if (abierto) {
      trigger.setAttribute('aria-expanded', 'false');
      panel.style.maxHeight = '0';
    } else {
      trigger.setAttribute('aria-expanded', 'true');
      panel.hidden = false;
      // Forzar reflow para que la animación funcione desde 0
      panel.style.maxHeight = panel.scrollHeight + 'px';
    }
  };

  const init = () => {
    if (!triggers.length) return;

    triggers.forEach(trigger => {
      // Quitar el atributo `hidden` de todos los paneles y fijar max-height en 0
      const panel = document.getElementById(trigger.getAttribute('aria-controls'));
      if (panel) {
        panel.removeAttribute('hidden');
        panel.style.maxHeight = '0';
      }

      trigger.addEventListener('click', () => toggleItem(trigger));

      // Teclado: Enter y Espacio
      trigger.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleItem(trigger);
        }
      });
    });
  };

  return { init };

})();


/* ════════════════════════════════════════════════════════════════
   PASO 4: HERO, FOTOS DE CARRERAS Y REDES SOCIALES
   ════════════════════════════════════════════════════════════════ */

/* ─── MÓDULO 12: FOTOS DE LAS CARRERAS ───────────────────────── */
// Las fotos salen del panel: la imagen de cada especialidad y las fotos
// de la Galería asociadas a esa carrera. La tarjeta ya llega con su foto
// desde el servidor. Si una imagen falla, su contenedor desaparece.
const FotosCarreras = (() => {

  const crearFoto = (src, alt, clase) => {
    const fig = document.createElement('figure');
    fig.className = `foto ${clase}`;
    fig.hidden = true;
    const img = document.createElement('img');
    img.alt = alt;
    // eager: una imagen lazy dentro de un contenedor oculto nunca carga
    img.loading = 'eager';
    img.decoding = 'async';
    img.addEventListener('load', () => {
      fig.hidden = false;
      const section = fig.closest('section[hidden]');
      if (section) section.hidden = false;
    });
    img.addEventListener('error', () => fig.remove());
    img.src = src;
    fig.append(img);
    return fig;
  };

  /** Mural "Así se vive en nuestros talleres": últimas fotos de la galería. */
  const mural = (contenedor) => {
    DATOS_SITIO.galeria.slice(0, 9).forEach(g => {
      const nombre = CARRERAS_DATA[g.carrera]?.nombre || '';
      const fig = crearFoto(g.src, g.titulo || `Taller de ${nombre}`.trim(), 'foto--mural');
      const pie = g.titulo || nombre;
      if (pie) {
        const caption = document.createElement('figcaption');
        caption.textContent = pie;
        fig.append(caption);
      }
      contenedor.append(fig);
    });
  };

  const init = () => {};

  return { init, mural };

})();


/* ─── MÓDULO 13: REDES SOCIALES ──────────────────────────────── */
// Aplica los enlaces de CONFIG a todo elemento con [data-red] y carga
// el video de YouTube al acercarse a la sección.
const Redes = (() => {

  const enlaces = {
    whatsapp: enlaceWhatsApp('Hola, quiero información sobre las carreras del CETPRO Joaquín López Antay.'),
    facebook: CONFIG.facebook,
    youtube:  CONFIG.youtube,
  };

  // La sección de reels tiene un enlace propio.
  const enlaceReels = (direccion) => {
    try {
      const url = new URL(direccion);
      if (url.protocol !== 'https:' || !/(^|\.)facebook\.com$/i.test(url.hostname)) return '';
      url.pathname = url.pathname.replace(/\/+$/, '').replace(/\/reels$/i, '') + '/reels/';
      url.search = '';
      url.hash = '';
      return url.toString();
    } catch { return ''; }
  };
  enlaces['facebook-reels'] = enlaceReels(CONFIG.facebook);
  enlaces['youtube-videos'] = CONFIG.youtube && /UCECSHifrlczh9HVelccs7hQ|@CETPROJOAQUINLOPEZANTAY/i.test(CONFIG.youtube)
    ? 'https://www.youtube.com/@CETPROJOAQUINLOPEZANTAY/videos' : CONFIG.youtube;

  const cargarYouTube = async () => {
    const cont = document.getElementById('yt-embed');
    if (!cont || !CONFIG.youtube) return;
    try {
      const respuesta = await fetch('/api/youtube/ultimo', { signal: AbortSignal.timeout(10000) });
      if (!respuesta.ok) throw new Error('Video no disponible');
      const { video } = await respuesta.json();
      if (!video || !/^[A-Za-z0-9_-]{11}$/.test(video.id) || !video.titulo || Number.isNaN(Date.parse(video.fecha))) throw new Error('Sin video');
      const enlace = document.createElement('a');
      enlace.className = 'video-reciente';
      enlace.href = `https://www.youtube.com/watch?v=${video.id}`;
      enlace.target = '_blank';
      enlace.rel = 'noopener noreferrer';
      const imagen = document.createElement('img');
      imagen.src = `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`;
      imagen.alt = '';
      imagen.loading = 'lazy';
      imagen.width = 480;
      imagen.height = 360;
      const portada = document.createElement('span');
      portada.className = 'video-reciente__portada';
      const play = document.createElement('span');
      play.className = 'video-reciente__play';
      play.setAttribute('aria-hidden', 'true');
      portada.append(imagen, play);
      const contenido = document.createElement('span');
      contenido.className = 'video-reciente__contenido';
      const titulo = document.createElement('strong');
      titulo.textContent = video.titulo;
      const fecha = document.createElement('time');
      fecha.dateTime = video.fecha;
      fecha.textContent = new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeZone: 'America/Lima' }).format(new Date(video.fecha));
      contenido.append(titulo, fecha);
      enlace.append(portada, contenido);
      cont.replaceChildren(enlace);
    } catch {
      cont.querySelector('.red-card__estado').textContent = 'No pudimos cargar el último video. Visita nuestro canal para ver las novedades.';
    }
  };

  const init = () => {
    document.querySelectorAll('[data-red]').forEach(a => {
      const url = enlaces[a.getAttribute('data-red')];
      if (url) a.href = url;
      else (a.closest('[data-red-contenedor]') || a).hidden = true;
    });

    const seccion = document.getElementById('redes');
    if (!seccion) return;
    const cargar = () => { cargarYouTube(); };

    // Cargar los contenidos externos solo cuando el visitante se acerca
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entradas) => {
        if (entradas.some(e => e.isIntersecting)) { io.disconnect(); cargar(); }
      }, { rootMargin: '400px' });
      io.observe(seccion);
    } else {
      cargar();
    }
  };

  return { init };

})();


// Contenido complementario real, sin animar los datos institucionales.
document.addEventListener('DOMContentLoaded', () => {
  const grid = document.getElementById('talleres-grid');
  if (grid) FotosCarreras.mural(grid);

  const testimonios = document.getElementById('testimonios-grid');
  if (testimonios) CONFIG.testimonios.forEach(item => {
    if (!item.nombre || !item.texto || !item.foto || !item.carrera) return;
    const card = document.createElement('figure');
    card.className = 'testimonio';
    card.hidden = true;
    const photo = document.createElement('img');
    photo.alt = item.nombre;
    photo.loading = 'eager';
    photo.width = 64;
    photo.height = 64;
    photo.addEventListener('load', () => {
      card.hidden = false;
      document.getElementById('egresados').hidden = false;
    });
    photo.addEventListener('error', () => card.remove());
    photo.src = item.foto;
    const quote = document.createElement('blockquote');
    quote.textContent = item.texto;
    const caption = document.createElement('figcaption');
    const name = document.createElement('strong');
    name.textContent = item.nombre;
    const career = document.createElement('span');
    career.textContent = item.carrera;
    caption.append(name, career);
    card.append(photo, quote, caption);
    testimonios.append(card);
  });
});
