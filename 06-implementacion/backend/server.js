/**
 * ================================================================
 * CETPRO JOAQUÍN LÓPEZ ANTAY — Servidor de la web institucional
 * Solo sirve la página pública. El contenido lo administra el
 * Sistema de Gestión Académica (panel del administrador de contenidos)
 * y la web lo LEE de las vistas contenido.v_* con el rol rol_web.
 * Arranque: npm start  →  http://localhost:3000
 * ================================================================
 */
'use strict';

const path    = require('path');
const express = require('express');

const config = require('./utils/config');
const datos  = require('./datos');
const render = require('./utils/render');
const youtube = require('./utils/youtube');

const app = express();
const RUTA = (...p) => path.join(config.raiz, ...p);

app.disable('x-powered-by');
if (config.detrasDeProxy) app.set('trust proxy', 1);

/* ── Cabeceras de seguridad ──────────────────────────────────── */
const origenImagenes = config.imagenesUrlBase ? new URL(config.imagenesUrlBase).origin : '';
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  `img-src 'self' data: https://i.ytimg.com${config.modoDemo ? ' blob:' : ''}${origenImagenes ? ' ' + origenImagenes : ''}`,
  'frame-src https://www.facebook.com https://www.youtube-nocookie.com',
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

app.use((req, res, next) => {
  res.setHeader('Content-Security-Policy', CSP);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (config.https) res.setHeader('Strict-Transport-Security', 'max-age=15552000');
  next();
});

/* ── Salud (para el chequeo del contenedor; no expone detalles) ── */
app.get('/salud', async (req, res) => {
  try { await datos.salud(); res.set('Cache-Control', 'no-store').json({ ok: true }); }
  catch { res.status(503).set('Cache-Control', 'no-store').json({ ok: false }); }
});

/* ── Panel administrador (solo en modo demostración local / SQLite) ── */
if (config.modoDemo) {
  const auth = require('./utils/auth');
  const asegurarDatos = (req, res, next) => datos.iniciar().then(() => next(), next);
  const sinCache = (req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); };

  app.use('/api/auth',  express.json({ limit: '100kb' }), sinCache, asegurarDatos, require('./api/auth'));
  app.use('/api/admin', express.json({ limit: '100kb' }), sinCache, asegurarDatos, require('./api/admin'));

  app.get(['/admin', '/admin/', '/admin/index.html'], (req, res) => {
    if (!auth.sesionActual(req)) return res.redirect('/admin/login.html');
    res.set('Cache-Control', 'no-store').sendFile(path.join(config.rutaFrontend, 'admin', 'index.html'));
  });
  app.get('/admin/login.html', (req, res) => {
    if (auth.sesionActual(req)) return res.redirect('/admin/');
    res.set('Cache-Control', 'no-store').sendFile(path.join(config.rutaFrontend, 'admin', 'login.html'));
  });
}

app.use(express.json({ limit: '10kb' }));

/* ── API pública ─────────────────────────────────────────────── */
app.get('/api/youtube/ultimo', async (req, res) => {
  try {
    const sitio = await datos.datos();
    const enlace = sitio.enlaces.find(e => /^https:\/\/(?:www\.)?youtube\.com\/channel\/UC[A-Za-z0-9_-]{22}\/?(?:\?.*)?$/.test(e.direccion));
    const canal = process.env.YOUTUBE_CHANNEL_ID || enlace?.direccion.match(/\/channel\/(UC[A-Za-z0-9_-]{22})/)?.[1] || youtube.CANAL_PREDETERMINADO;
    const video = await youtube.ultimoVideo(canal);
    res.set('Cache-Control', 'public, max-age=300').json({ video });
  } catch {
    res.status(503).set('Cache-Control', 'no-store').json({ video: null });
  }
});
app.use('/api', require('./api/publico'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta no encontrada.' }));

/* ── Páginas públicas (armadas con las vistas) ───────────────── */
const enviarHTML = (res, html) => res.type('html').set('Cache-Control', 'no-cache').send(html);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

app.get(['/', '/index.html'], async (req, res, next) => {
  try { enviarHTML(res, render.paginaInicio(await datos.datos(), datos.modo)); }
  catch (err) { next(err); }
});

app.get('/noticias/:uid', async (req, res, next) => {
  if (!UUID.test(req.params.uid)) return next();
  try {
    const html = render.paginaNoticia(await datos.datos(), datos.modo, req.params.uid.toLowerCase());
    return html ? enviarHTML(res, html) : next();
  } catch (err) { next(err); }
});

// La antigua ficha de matrícula (con DNI) ya no existe: la preinscripción en línea
// está fuera del sistema. Los enlaces viejos llevan al formulario de información.
app.get('/matricula.html', (req, res) => res.redirect(301, '/#consulta'));

/* ── Archivos estáticos ──────────────────────────────────────── */
const estatico = (carpeta) => express.static(carpeta, { index: false, maxAge: '1h' });
if (config.modoDemo) {
  app.use('/admin',   estatico(path.join(config.rutaFrontend, 'admin')));
  app.use('/uploads', estatico(config.rutaUploads));
}
app.use('/components', estatico(path.join(config.rutaFrontend, 'components')));
app.use('/styles',     estatico(path.join(config.rutaFrontend, 'styles')));
app.use('/img',        estatico(path.join(config.rutaImagen, 'img')));

/* ── 404 y errores ───────────────────────────────────────────── */
const paginaSimple = (titulo, texto) =>
  `<!doctype html><meta charset="utf-8"><title>${titulo}</title>` +
  `<p style="font-family:system-ui;padding:2rem">${texto} <a href="/">Volver al inicio</a></p>`;

app.use((req, res) => res.status(404).type('html').send(paginaSimple('Página no encontrada', 'Página no encontrada.')));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.name === 'MulterError') {
    const mensaje = err.code === 'LIMIT_FILE_SIZE'
      ? `Cada imagen debe pesar menos de ${config.maxImagenMB} MB.`
      : err.code === 'LIMIT_FILE_COUNT' ? 'Puedes subir hasta 10 imágenes a la vez.' : 'No se pudo recibir el archivo.';
    return res.status(400).json({ error: mensaje });
  }
  if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
    return res.status(400).json({ error: 'Datos no válidos.' });
  }
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }
  console.error('[web] error:', err.code || err.message);
  if (req.path.startsWith('/api')) return res.status(500).json({ error: 'Ocurrió un error en el servidor.' });
  res.status(503).type('html').send(paginaSimple('Sitio no disponible',
    'La web no puede mostrar su contenido en este momento. Inténtalo en unos minutos.'));
});

/* ── Arranque ────────────────────────────────────────────────── */
async function iniciar() {
  if (config.modoDemo && config.exigirBase) {
    console.error('Falta CETPRO__Web__BaseDeDatos__Conexion: en producción no se arranca en modo demostración.');
    process.exit(1);
  }
  await datos.iniciar();
  const servidor = app.listen(config.puerto, () => {
    console.log(`\n  ✔ Web pública: http://localhost:${config.puerto}`);
    if (config.modoDemo) {
      console.log(`  ✔ Panel admin: http://localhost:${config.puerto}/admin`);
      console.log('  ⚠ Modo demostración local (SQLite): sin conexión a PostgreSQL.\n');
    } else {
      console.log('  ✔ Datos: vistas contenido.v_* con el rol rol_web.\n');
    }
  });
  const apagar = () => servidor.close(() => datos.cerrar().finally(() => process.exit(0)));
  process.on('SIGTERM', apagar);
  process.on('SIGINT', apagar);
}

if (require.main === module) {
  iniciar().catch(err => { console.error('No se pudo iniciar el servidor:', err); process.exit(1); });
}

module.exports = { app, iniciar };
