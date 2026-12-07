/**
 * Pruebas de la web contra las reglas del contrato (modo demostración).
 * Ejecutar: npm test
 */
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const bdTemporal = path.join(os.tmpdir(), `cetpro-web-test-${process.pid}-${Date.now()}.sqlite`);
process.env.CETPRO__Web__BaseDeDatos__Conexion = '';
process.env.CETPRO__Web__ImagenesUrlBase = 'https://imagenes.example.test';
process.env.CETPRO__Web__SolicitudesPorIpHora = '100';
process.env.DB_PATH = bdTemporal;

const test = require('node:test');
const assert = require('node:assert/strict');
const { app } = require('../06-implementacion/backend/server');
const render = require('../06-implementacion/backend/utils/render');
const datosFuente = require('../06-implementacion/backend/datos');
const youtube = require('../06-implementacion/backend/utils/youtube');

const PROG = '00000000-0000-4000-8000-000000000008'; // Soporte Técnico (demo)
const TURNO = '00000000-0000-4000-9000-000000000001';
const AVISO = '00000000-0000-4000-a000-000000000001';

let base, servidor;
test.before(async () => {
  await new Promise(ok => { servidor = app.listen(0, () => { base = `http://127.0.0.1:${servidor.address().port}`; ok(); }); });
});
test.after(() => {
  servidor.close();
  fs.rmSync(bdTemporal, { force: true });
});

const enviar = (datos) => fetch(`${base}/api/solicitudes`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos),
});
const valida = (extra = {}) => ({
  correo: 'sintetico.prueba@example.test', celular: '900000001', programa: PROG, turno: TURNO,
  aviso: AVISO, consentimiento: true, ...extra,
});

test('cuerpo de noticia: solo pasa la lista blanca', () => {
  const html = '<p>Hola <strong>x</strong></p><script>alert(1)</script><a href="javascript:x">y</a>' +
    '<a href="https://minedu.gob.pe" rel="noopener noreferrer">ok</a><img src=x onerror=alert(1)><p style="x">z</p>';
  const s = render.sanearCuerpo(html);
  assert.ok(!s.includes('<script'));
  assert.ok(!s.includes('<img'));
  assert.ok(!s.includes('<a href="javascript'));
  assert.ok(!s.includes('<p style'));
  assert.ok(s.includes('<p>Hola <strong>x</strong></p>'));
  assert.ok(s.includes('<a href="https://minedu.gob.pe" rel="noopener noreferrer" target="_blank">ok</a>'));
});

test('imagen: base + clave, y rechaza claves peligrosas', () => {
  assert.equal(render.imagenUrl('noticias/abc.webp'), 'https://imagenes.example.test/noticias/abc.webp');
  assert.equal(render.imagenUrl('../secreto'), '');
  assert.equal(render.imagenUrl('/abs.png'), '');
  assert.equal(render.imagenUrl('a b.png'), '');
});

test('YouTube extrae el último video del feed y trata su título como texto', () => {
  const xml = '<feed><entry><yt:videoId>A_8IDCrNbBA</yt:videoId><title>Taller &amp; formación &#xE1;</title><published>2026-12-07T03:34:13+00:00</published></entry><entry><yt:videoId>AAAAAAAAAAA</yt:videoId><title>Anterior</title><published>2026-01-01T00:00:00Z</published></entry></feed>';
  const video = youtube.extraerVideo(xml);
  assert.equal(video.titulo, 'Taller & formación á');
  assert.equal(video.url, 'https://www.youtube.com/watch?v=A_8IDCrNbBA');
  assert.equal(video.miniatura, 'https://i.ytimg.com/vi/A_8IDCrNbBA/hqdefault.jpg');
  assert.equal(youtube.extraerVideo('<feed></feed>'), null);
  assert.equal(youtube.extraerVideo(xml.replace('A_8IDCrNbBA', 'invalid')), null);
});

test('YouTube comparte consultas simultáneas y conserva caché de una hora', async () => {
  const canal = 'UCabcdefghijklmnopqrstuv';
  let consultas = 0;
  const obtener = async () => {
    consultas++;
    return new Response('<feed><entry><yt:videoId>A_8IDCrNbBA</yt:videoId><title>Video</title><published>2026-12-07T03:34:13Z</published></entry></feed>');
  };
  const [primero, segundo] = await Promise.all([youtube.ultimoVideo(canal, obtener), youtube.ultimoVideo(canal, obtener)]);
  assert.deepEqual(primero, segundo);
  await youtube.ultimoVideo(canal, obtener);
  assert.equal(consultas, 1);
  await assert.rejects(youtube.ultimoVideo('../no-valido', obtener));
});

test('la portada muestra programas, convocatorias y el aviso vigente', async () => {
  const html = await (await fetch(`${base}/`)).text();
  assert.match(html, /Soporte Técnico/);
  assert.match(html, /Cupo referencial: 30/);
  assert.doesNotMatch(html, /\d+ vacantes/);
  assert.match(html, new RegExp(`value="${AVISO}"`));
  assert.match(html, /Modo demostración/);
  assert.doesNotMatch(html, /\{\{/);           // ninguna variable sin reemplazar
  assert.doesNotMatch(html, /href="tel:/);      // los contactos son texto
  assert.match(html, /name="consentimiento" type="checkbox" required>/); // sin «checked»
});

test('los nueve programas tienen sus imágenes y las fotografías publicadas tienen prioridad', async () => {
  const html = await (await fetch(`${base}/`)).text();
  const bloque = html.match(/<script id="datos-sitio" type="application\/json">([^<]+)<\/script>/);
  assert.ok(bloque);
  const programas = Object.values(JSON.parse(bloque[1]).especialidades);
  assert.equal(programas.length, 9);
  assert.equal(new Set(programas.map(p => p.imagen)).size, 9);
  assert.ok(programas.every(p => p.imagenReferencial && p.imagen.startsWith('/img/programas/')));
  for (const programa of programas) {
    const respuesta = await fetch(`${base}${programa.imagen}`, { method: 'HEAD' });
    assert.equal(respuesta.status, 200, programa.imagen);
    assert.match(respuesta.headers.get('content-type'), /^image\/webp/);
  }

  const datos = structuredClone(await datosFuente.datos());
  datos.programas[0].imagen_clave = 'programas/oficial.webp';
  datos.programas[1].nombre = 'Programa nuevo sin imagen';
  const pagina = render.paginaInicio(datos, 'postgres');
  const json = pagina.match(/<script id="datos-sitio" type="application\/json">([^<]+)<\/script>/);
  const modificados = JSON.parse(json[1]).especialidades;
  assert.equal(modificados[datos.programas[0].uid].imagen, 'https://imagenes.example.test/programas/oficial.webp');
  assert.equal(modificados[datos.programas[0].uid].imagenReferencial, false);
  assert.equal(modificados[datos.programas[1].uid].imagen, '');
});

test('el carrusel reutiliza las nueve imágenes y abre el detalle del programa correspondiente', async () => {
  const html = await (await fetch(`${base}/`)).text();
  const bloque = html.match(/<script id="datos-sitio" type="application\/json">([^<]+)<\/script>/);
  const programas = JSON.parse(bloque[1]).especialidades;
  const slides = [...html.matchAll(/<figure\b([^>]*data-hero-slide[^>]*)>([\s\S]*?)<\/figure>/g)];
  assert.equal(slides.length, 9);
  const uidMostrados = [];
  slides.forEach(([, atributos, contenido], i) => {
    const uid = atributos.match(/data-programa="([^"]+)"/)[1];
    uidMostrados.push(uid);
    const programa = programas[uid];
    assert.ok(programa, uid);
    assert.equal(contenido.match(/<img\b[^>]*src="([^"]+)"/)[1], programa.imagen);
    assert.equal(contenido.match(/<button\b(?=[^>]*\bdata-hero-detalle\b)[^>]*data-carrera="([^"]+)"/)[1], uid);
    assert.equal(/\bhidden\b/.test(atributos), i > 0);
    assert.match(contenido, i ? /loading="lazy"/ : /loading="eager" fetchpriority="high"/);
  });
  assert.deepEqual(uidMostrados.sort(), Object.keys(programas).sort());
  assert.equal([...html.matchAll(/data-hero-ir="\d+"/g)].length, 9);
  assert.match(html, /data-hero-anterior/);
  assert.match(html, /data-hero-siguiente/);
});

test('la portada escapa el contenido administrable y resuelve carruseles de uno o ningún programa', async () => {
  const datos = structuredClone(await datosFuente.datos());
  datos.inicio = {
    ...datos.inicio,
    titulo: '<script>alert(1)</script> Aprende un oficio y',
    titulo_destacado: 'construye tu futuro <img src=x onerror=alert(1)>',
  };
  datos.programas = [datos.programas[0]];
  datos.programas[0].imagen_clave = 'programas/oficial.webp';
  datos.programas[0].descripcion_corta = '<img src=x onerror=alert(1)> Formación técnica';
  const pagina = render.paginaInicio(datos, 'postgres');
  const titulo = pagina.match(/id="hero-title"[^>]*>([\s\S]*?)<\/h1>/)[1];
  assert.match(titulo, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(titulo, /<span class="hero__title-highlight">oficio y construye tu<\/span>/);
  assert.doesNotMatch(titulo, /<script|<img/);
  assert.equal([...pagina.matchAll(/data-hero-slide\b/g)].length, 1);
  assert.match(pagina, /class="hero-carrusel__imagen" src="https:\/\/imagenes\.example\.test\/programas\/oficial\.webp"/);
  assert.match(pagina, /&lt;img src=x onerror=alert\(1\)&gt; Formación técnica/);
  assert.doesNotMatch(pagina, /data-hero-anterior|data-hero-siguiente|data-hero-ir=/);

  datos.programas[0].nombre = 'Programa sin imagen publicada';
  datos.programas[0].imagen_clave = '';
  const sinImagen = render.paginaInicio(datos, 'postgres');
  assert.doesNotMatch(sinImagen, /id="hero-carrusel"/);
  assert.match(sinImagen, /hero--solo/);
  assert.match(sinImagen, /Programa sin imagen publicada/);

  datos.programas = [];
  const vacia = render.paginaInicio(datos, 'postgres');
  assert.doesNotMatch(vacia, /id="hero-carrusel"/);
  assert.match(vacia, /hero--solo/);
});

test('solicitud válida → 201', async () => {
  const r = await enviar(valida());
  assert.equal(r.status, 201);
});

test('sin consentimiento o celular inválido → 400', async () => {
  assert.equal((await enviar(valida({ consentimiento: false }))).status, 400);
  assert.equal((await enviar(valida({ celular: '812345678' }))).status, 400);
  assert.equal((await enviar(valida({ programa: 'no-es-uuid' }))).status, 400);
});

test('aviso desactualizado → 409 con el aviso nuevo', async () => {
  const r = await enviar(valida({ aviso: '00000000-0000-4000-a000-000000000099', celular: '900000002' }));
  assert.equal(r.status, 409);
  const j = await r.json();
  assert.equal(j.codigo, 'AVISO_CAMBIADO');
  assert.equal(j.aviso.uid, AVISO);
});

test('tope por contacto: la cuarta del día con el mismo correo → 429', async () => {
  const d = valida({ correo: 'tope.prueba@example.test', celular: '900000003' });
  for (let i = 0; i < 3; i++) assert.equal((await enviar(d)).status, 201);
  assert.equal((await enviar(d)).status, 429);
});

test('la antigua ficha de matrícula redirige al formulario', async () => {
  const r = await fetch(`${base}/matricula.html`, { redirect: 'manual' });
  assert.equal(r.status, 301);
  assert.equal(r.headers.get('location'), '/#consulta');
});

test('noticia por uid y 404 para uid inexistente', async () => {
  assert.equal((await fetch(`${base}/noticias/00000000-0000-4000-c000-000000000001`)).status, 200);
  assert.equal((await fetch(`${base}/noticias/00000000-0000-4000-c000-000000000009`)).status, 404);
  assert.equal((await fetch(`${base}/noticias/1`)).status, 404);
});

test('el panel de administración en modo demo requiere sesión', async () => {
  const r = await fetch(`${base}/admin`, { redirect: 'manual' });
  assert.equal(r.status, 302);
  assert.equal(r.headers.get('location'), '/admin/login.html');
  assert.equal((await fetch(`${base}/api/admin/noticias`)).status, 401);
});
