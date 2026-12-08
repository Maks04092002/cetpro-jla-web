/**
 * ================================================================
 * RENDER DEL SITIO PÚBLICO
 * Arma en el servidor los bloques HTML a partir de las vistas
 * contenido.v_* (contrato con el Sistema de Gestión Académica).
 *
 * Reglas del contrato que se aplican aquí:
 *  - Todo texto se muestra COMO TEXTO (esc), salvo el cuerpo de la
 *    noticia, que además se vuelve a sanear con una lista blanca.
 *  - Los contactos son texto: no se convierten en enlaces tel:/mailto:.
 *  - El cupo de una convocatoria es solo referencial: nunca «vacantes».
 *  - Las imágenes se arman como dirección base + clave.
 * ================================================================
 */
'use strict';

const fs     = require('fs');
const path   = require('path');
const config = require('./config');

const RUTA_PAGINAS = path.join(config.rutaFrontend, 'pages');

/* ── Utilidades ──────────────────────────────────────────────── */
const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const suave = (hex, a = 0.10) => {
  const n = parseInt(String(hex).slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

const MESES = ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'set.', 'oct.', 'nov.', 'dic.'];
/** Fecha civil AAAA-MM-DD → «1 mar. 2027». */
const fechaCivil = (iso) => {
  if (!iso) return '';
  const [a, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  return `${d} ${MESES[m - 1]} ${a}`;
};
/** timestamptz (UTC) → fecha civil en hora de Lima. */
const fechaLima = (instante) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date(instante));

const leerPagina = (nombre) => fs.readFileSync(path.join(RUTA_PAGINAS, nombre), 'utf8');

/** Reemplaza {{clave}} (texto escapado) y {{{clave}}} (HTML ya armado). */
function plantilla(html, vars) {
  return html.replace(/\{\{\{\s*([\w.]+)\s*\}\}\}|\{\{\s*([\w.]+)\s*\}\}/g, (_, crudo, normal) =>
    crudo ? String(vars[crudo] ?? '') : esc(vars[normal]));
}

/** Dirección pública de una imagen: base + clave (contrato, sección 6). */
function imagenUrl(clave) {
  if (!clave || !config.imagenesUrlBase) return '';
  const c = String(clave);
  if (c.startsWith('/') || c.includes('..') || !/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(c)) return '';
  return `${config.imagenesUrlBase}/${c.split('/').map(encodeURIComponent).join('/')}`;
}

/** En modo demo local permite además imágenes subidas en /uploads/<carpeta>/<archivo>. */
function resolverImagen(clave, modo) {
  if (modo === 'demo' && typeof clave === 'string' && /^\/uploads\/[a-z]+\/[a-z0-9._-]+$/i.test(clave)) {
    return clave;
  }
  return imagenUrl(clave);
}

/**
 * Vuelve a sanear el cuerpo de la noticia (DL-CWB-26): el sistema ya lo
 * genera escapado, pero la web aplica su propia lista blanca. Solo pasan
 * <p>, <strong>, <em>, <ul>, <li> y <a href="https://..." rel="noopener noreferrer">
 * exactamente así; cualquier otra etiqueta se muestra como texto.
 */
function sanearCuerpo(html) {
  const SIMPLES = /^<\/?(p|strong|em|ul|li)>$|^<\/a>$/;
  const ENLACE = /^<a href="(https:\/\/[^"<>\s]+)"(?: rel="noopener noreferrer")?>$/;
  return String(html ?? '').replace(/<[^>]*>?/g, (etiqueta) => {
    if (SIMPLES.test(etiqueta)) return etiqueta;
    const m = etiqueta.match(ENLACE);
    if (m) return `<a href="${m[1]}" rel="noopener noreferrer" target="_blank">`;
    return esc(etiqueta);
  });
}

/* ── Programas de estudio (contenido.v_programas) ────────────── */
const PALETA = ['#0A6C9E', '#B84E0C', '#1A7F26', '#9A6A00', '#C0262D', '#0A5F8C'];

// Imágenes generadas de referencia; las fotografías publicadas tienen prioridad.
const IMAGENES_REFERENCIALES = Object.freeze({
  'servicio basico gastronomico': 'gastronomia.webp',
  'panaderia': 'panaderia.webp',
  'cuidado del adulto mayor': 'adulto-mayor.webp',
  'mantenimiento de casas': 'mantenimiento-casas.webp',
  'estilismo': 'estilismo.webp',
  'mantenimiento electronico': 'electronica.webp',
  'confeccion de prendas': 'confeccion.webp',
  'soporte tecnico': 'soporte-tecnico.webp',
  'apoyo administrativo': 'administracion.webp',
});

function imagenReferencial(nombre) {
  const clave = String(nombre ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLowerCase();
  const archivo = Object.hasOwn(IMAGENES_REFERENCIALES, clave) ? IMAGENES_REFERENCIALES[clave] : null;
  return archivo ? `/img/programas/${archivo}` : '';
}

/** Enriquece cada programa con lo que la web necesita para mostrarlo. */
function prepararProgramas(programas, convocatorias, modo) {
  return programas.map((p, i) => {
    const suyas = convocatorias.filter(c => c.uid_programa === p.uid);
    const unicos = (lista) => [...new Set(lista.filter(Boolean))];
    const turnosConv = unicos(suyas.map(c => c.turno));
    const reqsConv = unicos(suyas.map(c => c.requisitos));
    const imagenPublicada = resolverImagen(p.imagen_clave, modo);
    const imagenDeReferencia = imagenPublicada ? '' : imagenReferencial(p.nombre);
    return {
      ...p,
      tecnico: Number(p.duracion_anios) === 2,
      color: p.color || PALETA[i % PALETA.length],
      imagen: imagenPublicada || imagenDeReferencia,
      imagenReferencial: Boolean(imagenDeReferencia),
      turnos: turnosConv.length ? turnosConv : (p.turnos_propios || []),
      requisitos: reqsConv.length ? reqsConv : (p.requisitos_propios || []),
    };
  });
}

function tarjetaPrograma(p) {
  const anios = `${p.duracion_anios} ${Number(p.duracion_anios) === 1 ? 'año' : 'años'}`;
  const foto = p.imagen
    ? `<figure class="foto card__foto"><img src="${esc(p.imagen)}" alt="" loading="lazy" decoding="async"></figure>`
    : '';
  return `
          <article class="card" data-category="${p.tecnico ? 'tecnico' : 'auxiliar'}" data-carrera="${esc(p.uid)}"
            aria-label="Programa: ${esc(p.nombre)}">${foto}
            <div class="card__header">
              <div class="card__badges">
                <span class="card__ciclo-tag">${p.tecnico ? 'Técnico' : 'Auxiliar técnico'}</span>
                <span class="card__duracion">${anios}</span>
              </div>
            </div>
            <div class="card__body">
              <h3 class="card__title">${esc(p.nombre)}</h3>
              <p class="card__desc">${esc(p.descripcion_corta)}</p>
            </div>
            <div class="card__footer">
              <button class="btn card__btn-detalle" data-carrera="${esc(p.uid)}"
                aria-label="Ver detalles de ${esc(p.nombre)}" type="button">
                Ver detalles <span aria-hidden="true">→</span>
              </button>
            </div>
          </article>`;
}

/** Título administrable con un único énfasis visual, siempre escapado. */
function tituloHero(inicio) {
  const titulo = `${inicio?.titulo || 'Aprende un oficio y'} ${inicio?.titulo_destacado || 'construye tu futuro'}`
    .replace(/\s+/g, ' ').trim();
  const enfasis = /oficio\s+y\s+construye\s+tu/i.exec(titulo);
  if (!enfasis) return esc(titulo);
  return `${esc(titulo.slice(0, enfasis.index))}<span class="hero__title-highlight">${esc(enfasis[0])}</span>${esc(titulo.slice(enfasis.index + enfasis[0].length))}`;
}

/** La portada y el catálogo utilizan las mismas imágenes y los mismos UID. */
function carruselProgramas(programas) {
  const visibles = programas.filter(p => p.imagen);
  if (!visibles.length) return '';
  const total = visibles.length;
  const diapositivas = visibles.map((p, i) => `
          <figure class="hero-carrusel__slide" data-hero-slide data-programa="${esc(p.uid)}"
            role="group" aria-roledescription="diapositiva" aria-label="${i + 1} de ${total}: ${esc(p.nombre)}"${i ? ' hidden' : ''}>
            <img class="hero-carrusel__imagen" src="${esc(p.imagen)}" alt="" width="960" height="600"
              loading="${i ? 'lazy' : 'eager'}"${i ? '' : ' fetchpriority="high"'} decoding="async">
            <figcaption class="hero-carrusel__panel">
              <div class="hero-carrusel__contenido">
                <h2 class="hero-carrusel__titulo">${esc(p.nombre)}</h2>
                <p class="hero-carrusel__descripcion">${esc(p.descripcion_corta || p.descripcion)}</p>
              </div>
              <button type="button" class="btn hero-carrusel__detalle" data-hero-detalle data-carrera="${esc(p.uid)}"
                aria-label="Conocer especialidad: ${esc(p.nombre)}">
                Conocer especialidad
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>
            </figcaption>
          </figure>`).join('');
  const controles = total > 1 ? `
        <div class="hero-carrusel__controles" hidden>
          <button type="button" class="hero-carrusel__control hero-carrusel__control--anterior" data-hero-anterior
            aria-label="Programa anterior" aria-controls="hero-carrusel-slides">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m15 5-7 7 7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <button type="button" class="hero-carrusel__control hero-carrusel__control--siguiente" data-hero-siguiente
            aria-label="Programa siguiente" aria-controls="hero-carrusel-slides">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m9 5 7 7-7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
        </div>` : '';
  const puntos = total > 1 ? `
          <div class="hero-carrusel__puntos" role="group" aria-label="Elegir programa" hidden>
            ${visibles.map((p, i) => `<button type="button" class="hero-carrusel__punto" data-hero-ir="${i}" aria-pressed="${i === 0}" aria-controls="hero-carrusel-slides" aria-label="Ver ${esc(p.nombre)} (${i + 1} de ${total})"><span aria-hidden="true"></span></button>`).join('\n            ')}
          </div>` : '';
  return `
      <div id="hero-carrusel" class="hero-carrusel" role="region" aria-roledescription="carrusel"
        aria-label="Programas de estudio destacados" tabindex="0">
        <div id="hero-carrusel-slides" class="hero-carrusel__slides">${diapositivas}
        </div>${controles}
        <div class="hero-carrusel__pie">${puntos}
          <span class="hero-carrusel__indice" data-hero-indice aria-hidden="true">1 / ${total}</span>
        </div>
        <p class="hero-carrusel__estado" data-hero-estado aria-live="polite" aria-atomic="true">Programa 1 de ${total}: ${esc(visibles[0].nombre)}</p>
      </div>`;
}

/* ── Convocatorias confirmadas (contenido.v_convocatorias) ───── */
function seccionConvocatorias(lista) {
  if (!lista.length) return '';
  const filas = lista.map(c => `
            <li class="convocatoria-item">
              <div class="convocatoria-item__cabecera">
                <strong>${esc(String(c.programa ?? '').replace(/\s+[—–]\s+/g, ': '))}</strong>
                <span class="convocatoria-item__chips">
                  <span class="turno-chip">Periodo ${esc(c.periodo)}</span>
                  <span class="turno-chip">Turno ${esc(c.turno)}</span>
                </span>
              </div>
              <p class="convocatoria-item__fechas">Del <time datetime="${esc(c.fecha_inicio)}">${esc(fechaCivil(c.fecha_inicio))}</time>
                al <time datetime="${esc(c.fecha_fin)}">${esc(fechaCivil(c.fecha_fin))}</time></p>
              ${c.requisitos ? `<p class="convocatoria-item__req"><span>Requisitos:</span> ${esc(c.requisitos)}</p>` : ''}
              ${c.cupo_referencial != null ? `<p class="convocatoria-item__cupo">Cupo referencial: ${esc(c.cupo_referencial)} <small>(es una referencia, no indica vacantes disponibles)</small></p>` : ''}
            </li>`).join('');
  return `
    <section id="convocatoria" class="convocatoria" aria-labelledby="convocatoria-titulo">
      <div class="section__container">
        <details class="convocatoria__caja" open>
          <summary>
            <span class="convocatoria__texto">
              <strong id="convocatoria-titulo">Convocatorias de matrícula vigentes</strong>
              <ul class="convocatoria__datos"><li>${lista.length} ${lista.length === 1 ? 'convocatoria confirmada' : 'convocatorias confirmadas'} por la Dirección</li></ul>
            </span>
            <span class="convocatoria__boton">Ver detalle <span aria-hidden="true">→</span></span>
          </summary>
          <div class="convocatoria__detalle">
            <ul class="convocatoria-lista">${filas}
            </ul>
            <p class="convocatoria__nota">La matrícula es presencial en Secretaría. ¿Dudas? Déjanos una solicitud de información.</p>
            <a class="btn btn--cta" href="#consulta">Solicitar información</a>
          </div>
        </details>
      </div>
    </section>`;
}

/* ── Noticias (contenido.v_noticias) ─────────────────────────── */
function seccionNoticias(lista, modo) {
  if (!lista.length) return '';
  const tarjetas = lista.slice(0, 3).map(n => {
    const img = resolverImagen(n.imagen_clave, modo);
    const dia = fechaLima(n.publicada_en);
    return `
          <article class="noticia-card">
            <a href="/noticias/${esc(n.uid)}" class="noticia-card__enlace">
              ${img ? `<figure class="foto noticia-card__foto"><img src="${esc(img)}" alt="${esc(n.imagen_texto_alternativo)}" loading="lazy" decoding="async"></figure>` : ''}
              <div class="noticia-card__cuerpo">
                <time datetime="${esc(dia)}">${esc(fechaCivil(dia))}</time>
                <h3>${esc(n.titulo)}</h3>
                ${n.resumen ? `<p>${esc(n.resumen)}</p>` : ''}
                <span class="noticia-card__mas">Leer más <span aria-hidden="true">→</span></span>
              </div>
            </a>
          </article>`;
  }).join('');
  return `
    <section id="noticias" class="section noticias-section" aria-labelledby="noticias-title">
      <div class="section__container">
        <div class="section__header">
          <h2 id="noticias-title" class="section__title">Noticias y actividades</h2>
        </div>
        <div class="noticias-grid">${tarjetas}
        </div>
      </div>
    </section>`;
}

/* ── Imágenes de inicio (contenido.v_imagenes_inicio) ────────── */
function carruselInicio(imagenes, modo) {
  const conUrl = imagenes.map(i => ({ ...i, url: resolverImagen(i.imagen_clave, modo) })).filter(i => i.url);
  if (!conUrl.length) return '';
  return `
    <section class="section carrusel-section" aria-label="Imágenes del CETPRO"><div class="section__container">
        <div class="carrusel-inicio" tabindex="0">
          ${conUrl.map((i, n) => `<figure class="carrusel-inicio__item"><img src="${esc(i.url)}" alt="${esc(i.texto_alternativo)}" ${n ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async"></figure>`).join('')}
        </div>
    </div></section>`;
}

/* ── Contactos (contenido.v_contactos): siempre como texto ───── */
// Ajusta solo la presentación; conserva intactos los datos publicados y los teléfonos.
function contactoVisible(c) {
  const etiqueta = String(c.etiqueta ?? '')
    .replace(/^(?:teléfono\s+)?fijo\s*[—–]\s*/i, 'Teléfono de ')
    .replace(/^celular\s*[—–]\s*/i, 'Celular de ')
    .replace(/\s+[—–]\s+/g, ': ');
  const valor = String(c.valor ?? '').replace(/\s+[—–]\s+/g, /horario/i.test(etiqueta) ? ' a ' : ', ');
  return { ...c, etiqueta, valor };
}

function tarjetasContacto(contactos) {
  if (!contactos.length) {
    return '<p class="contacto-vacio">Pronto publicaremos nuestros datos de contacto.</p>';
  }
  return contactos.map(contactoVisible).map(c => `
          <div class="contacto-card">
            <h3 class="contacto-card__title">${esc(c.etiqueta)}</h3>
            <p class="contacto-card__info">${esc(c.valor)}</p>
          </div>`).join('');
}

function listaContactoPie(contactos) {
  return contactos.map(contactoVisible).map(c => `
            <li class="footer__contact-item"><span><strong>${esc(c.etiqueta)}:</strong> ${esc(c.valor)}</span></li>`).join('');
}

/* ── Enlaces a redes (contenido.v_enlaces) ───────────────────── */
const anfitrion = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };

/** De los enlaces se deducen los botones especiales de Facebook, YouTube y WhatsApp. */
function configRedes(enlaces, youtubeVideo = '') {
  const buscar = (re) => enlaces.find(e => re.test(anfitrion(e.direccion)))?.direccion || '';
  const wa = buscar(/^(wa\.me|api\.whatsapp\.com)$/);
  const numero = (wa.match(/wa\.me\/(\d{9,15})/) || [])[1] || '';
  return {
    facebook: buscar(/(^|\.)facebook\.com$/),
    youtube:  buscar(/(^|\.)youtube\.com$|^youtu\.be$/),
    whatsapp: numero,
    youtubeVideo: youtubeVideo || config.youtubeVideo,
  };
}

function botonesRedes(enlaces) {
  return enlaces.map(e => {
    const icono = imagenUrl(e.icono_clave);
    return `<a href="${esc(e.direccion)}" target="_blank" rel="noopener noreferrer" class="footer__fb-btn footer__red-btn">${icono
      ? `<img src="${esc(icono)}" alt="${esc(e.icono_texto_alternativo)}" width="18" height="18">`
      : ''}${esc(e.etiqueta)}</a>`;
  }).join('\n          ');
}

/* ── Datos oficiales (contenido.v_datos_institucionales) ─────── */
function lineaInstitucional(inst) {
  if (!inst) return '';
  const partes = [
    inst.codigo_modular && `Código modular ${inst.codigo_modular}`,
    inst.dre && `DRE ${inst.dre}`,
    inst.ugel && `UGEL ${inst.ugel}`,
    [inst.distrito, inst.provincia, inst.departamento].filter(Boolean).join(', '),
  ].filter(Boolean);
  return partes.map(esc).join(' · ');
}

/* ── Formulario de solicitud de información ──────────────────── */
function opcionesProgramas(programas) {
  const grupo = (tecnico, etiqueta) => {
    const items = programas.filter(p => p.tecnico === tecnico);
    if (!items.length) return '';
    return `<optgroup label="${etiqueta}">${items.map(p => `<option value="${esc(p.uid)}">${esc(p.nombre)}</option>`).join('')}</optgroup>`;
  };
  return grupo(false, 'Ciclo Auxiliar Técnico (1 año)') + grupo(true, 'Ciclo Técnico (2 años)');
}

const opcionesTurnos = (turnos) => turnos.map(t => `<option value="${esc(t.uid)}">${esc(t.nombre)}</option>`).join('');

/** Bloque JSON para main.js (no se ejecuta y respeta la CSP). */
function bloqueDatos(programas, enlaces, youtubeVideo = '') {
  const datos = {
    config: configRedes(enlaces, youtubeVideo),
    especialidades: Object.fromEntries(programas.map(p => [p.uid, {
      nombre: p.nombre,
      ciclo: p.tecnico ? 'Ciclo Técnico' : 'Ciclo Auxiliar Técnico',
      duracion: `${p.duracion_anios} ${Number(p.duracion_anios) === 1 ? 'año' : 'años'} de estudio`,
      color: p.color,
      colorSoft: suave(p.color),
      descripcion: p.descripcion || p.descripcion_corta,
      requisitos: p.requisitos,
      turnos: p.turnos.map(t => String(t).replace(/\s+[—–]\s+/g, ' a ')),
      imagen: p.imagen,
      imagenReferencial: p.imagenReferencial,
    }])),
    galeria: [],
  };
  const json = JSON.stringify(datos).replace(/</g, '\\u003c');
  return `<script id="datos-sitio" type="application/json">${json}</script>`;
}

const avisoDemo = (modo) => modo === 'demo'
  ? '<div class="aviso-demo" role="note"><strong>Modo demostración local:</strong> datos editables con SQLite desde el <a href="/admin">Panel de administración</a>. Configure la conexión PostgreSQL para usar el modo de producción del contrato.</div>'
  : '';

/** Variables comunes a todas las páginas. */
function varsComunes(d, modo) {
  return {
    anio: new Date().getFullYear(),
    institucion_nombre: d.institucion?.nombre || 'CETPRO Joaquín López Antay',
    linea_institucional: lineaInstitucional(d.institucion),
    contacto_pie: listaContactoPie(d.contactos),
    botones_redes: botonesRedes(d.enlaces),
    mapa_url: d.mapaUrl || config.mapaUrl,
    aviso_demo: avisoDemo(modo),
  };
}

/* ── Páginas completas ───────────────────────────────────────── */
function paginaInicio(d, modo) {
  const programas = prepararProgramas(d.programas, d.convocatorias, modo);
  const formularioActivo = Boolean(d.aviso && programas.length && d.turnos.length);
  return plantilla(leerPagina('index.html'), {
    ...varsComunes(d, modo),
    inicio_eyebrow: (d.inicio?.eyebrow || 'Educación técnica pública · Ayacucho').replace(/^\s*✦\s*/, '').replace(/\s*[·•]\s*/g, ' • '),
    hero_titulo: tituloHero(d.inicio),
    hero_carrusel: carruselProgramas(programas),
    hero_clase: programas.some(p => p.imagen) ? '' : 'hero--solo',
    inicio_titulo: d.inicio?.titulo || 'Aprende un oficio y',
    inicio_titulo_destacado: d.inicio?.titulo_destacado || 'construye tu futuro',
    inicio_lead: d.inicio?.lead || 'Formación técnico-productiva gratuita con la tradición del maestro Joaquín López Antay: arte, técnica y progreso para nuestra región.',
    inicio_boton: d.inicio?.boton || 'Ver carreras',
    total_carreras: programas.length,
    total_ciclos: new Set(programas.map(p => p.tecnico)).size,
    tarjetas: programas.map(tarjetaPrograma).join('\n'),
    carrusel: carruselInicio(d.imagenesInicio, modo),
    convocatorias: seccionConvocatorias(d.convocatorias),
    noticias: seccionNoticias(d.noticias, modo),
    contactos: tarjetasContacto(d.contactos),
    opciones_programas: opcionesProgramas(programas),
    opciones_turnos: opcionesTurnos(d.turnos),
    aviso_uid: d.aviso?.uid || '',
    aviso_version: d.aviso?.version || '',
    aviso_texto: d.aviso?.texto || '',
    formulario_estado: formularioActivo ? '' : 'disabled',
    formulario_no_disponible: formularioActivo ? '' :
      '<p class="consulta__no-disponible" role="status">El formulario no está disponible por ahora. Comunícate con Secretaría.</p>',
    datos_sitio: bloqueDatos(programas, d.enlaces, d.youtubeVideo),
  });
}

function paginaNoticia(d, modo, uid) {
  const n = d.noticias.find(x => x.uid === uid);
  if (!n) return null;
  const img = resolverImagen(n.imagen_clave, modo);
  const dia = fechaLima(n.publicada_en);
  return plantilla(leerPagina('noticia.html'), {
    ...varsComunes(d, modo),
    titulo: n.titulo,
    resumen: n.resumen,
    fecha_iso: dia,
    fecha: fechaCivil(dia),
    imagen: img ? `<figure class="noticia__foto"><img src="${esc(img)}" alt="${esc(n.imagen_texto_alternativo)}"></figure>` : '',
    contenido: sanearCuerpo(n.cuerpo_html),
  });
}

module.exports = { esc, plantilla, imagenUrl, sanearCuerpo, paginaInicio, paginaNoticia };
