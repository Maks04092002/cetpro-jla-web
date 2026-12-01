/**
 * ================================================================
 * FUENTE DE DATOS LOCAL (SQLite + Panel /admin)
 * ----------------------------------------------------------------
 * Se usa solo en modo demostración (sin conexión a PostgreSQL).
 * Expone la misma interfaz que demo.js y postgres.js (vistas
 * contenido.v_*), leyendo de database/cetpro.sqlite para que los
 * cambios del panel /admin se reflejen en la web pública.
 * ================================================================
 */
'use strict';

const crypto = require('crypto');
const db = require('../../database/db');
const auth = require('../utils/auth');

const TURNOS = [
  { uid: '00000000-0000-4000-9000-000000000001', nombre: 'Mañana' },
  { uid: '00000000-0000-4000-9000-000000000002', nombre: 'Tarde' },
];

const AVISO = {
  uid: '00000000-0000-4000-a000-000000000001',
  version: 'demo-1',
  texto:
    'AVISO DE DEMOSTRACIÓN (no es el aviso oficial). El texto vigente lo publica la Dirección ' +
    'del CETPRO en el Sistema de Gestión Académica. Tus datos (correo, celular, programa y turno ' +
    'de interés, y de forma opcional tu nombre y mensaje) se usan solo para responder tu solicitud ' +
    'de información y se borran a los 90 días de recibidos. Puedes enviar este formulario desde los 14 años.',
  vigente_desde: '2026-11-25T00:00:00.000Z',
};

const uuidDe = (grupo, id) =>
  `00000000-0000-4000-${grupo}-${String(id).padStart(12, '0')}`;

const escHtml = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function textoAHtml(texto) {
  const s = String(texto ?? '').trim();
  if (!s) return '';
  if (/<(p|ul|li|strong|em|a)\b/i.test(s)) return s;
  return s.split(/\r?\n\s*\r?\n/)
    .map(p => `<p>${escHtml(p.trim()).replace(/\r?\n/g, ' ')}</p>`)
    .join('');
}

function leerConfig() {
  const cfg = {};
  for (const f of db.todos('SELECT clave, valor FROM configuracion')) {
    cfg[f.clave] = f.valor;
  }
  return cfg;
}

function armarContactos(cfg) {
  const lista = [];
  let orden = 1;
  if (cfg.direccion) {
    const valor = cfg.distrito ? `${cfg.direccion}, ${cfg.distrito}` : cfg.direccion;
    lista.push({ uid: `c${orden}`, etiqueta: 'Dirección', valor, orden: orden++ });
  }
  if (cfg.telefono_fijo) {
    lista.push({
      uid: `c${orden}`,
      etiqueta: cfg.telefono_fijo_etiqueta || 'Teléfono fijo',
      valor: cfg.telefono_fijo,
      orden: orden++,
    });
  }
  if (cfg.celular) {
    lista.push({
      uid: `c${orden}`,
      etiqueta: cfg.celular_etiqueta || 'Celular',
      valor: cfg.celular,
      orden: orden++,
    });
  }
  if (cfg.correo) {
    lista.push({ uid: `c${orden}`, etiqueta: 'Correo electrónico', valor: cfg.correo, orden: orden++ });
  }
  const horario = [cfg.horario_dias, cfg.horario_manana, cfg.horario_tarde].filter(Boolean).join(' · ');
  if (horario) {
    lista.push({ uid: `c${orden}`, etiqueta: 'Horario de atención', valor: horario, orden: orden++ });
  }
  return lista;
}

function armarEnlaces(cfg) {
  const lista = [];
  let orden = 1;
  if (cfg.facebook) {
    lista.push({
      uid: `e${orden}`,
      etiqueta: 'Facebook',
      direccion: cfg.facebook,
      icono_clave: null,
      icono_texto_alternativo: 'Facebook',
      orden: orden++,
    });
  }
  if (cfg.youtube) {
    lista.push({
      uid: `e${orden}`,
      etiqueta: 'YouTube',
      direccion: cfg.youtube,
      icono_clave: null,
      icono_texto_alternativo: 'YouTube',
      orden: orden++,
    });
  }
  if (cfg.whatsapp && cfg.whatsapp !== '51900000000') {
    lista.push({
      uid: `e${orden}`,
      etiqueta: 'WhatsApp',
      direccion: `https://wa.me/${cfg.whatsapp}`,
      icono_clave: null,
      icono_texto_alternativo: 'WhatsApp',
      orden: orden++,
    });
  }
  return lista;
}

const jsonLista = (s) => {
  try {
    const arr = JSON.parse(s);
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
};

/* ── Topes diarios por contacto (mismas reglas que el contrato) ── */
const TOPE_DIARIO = 100;
const POR_CONTACTO = 3;
const MAX_MENSAJE = 500;

let dia = '';
let recibidas = 0;
const porContacto = new Map();

const diaLima = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date());

function crear() {
  let conectado = null;

  async function asegurarConexion() {
    if (!conectado) {
      conectado = db.conectar().then((estado) => {
        if (db.uno('SELECT COUNT(*) AS n FROM usuarios').n === 0) {
          const clave = process.env.ADMIN_CLAVE || crypto.randomBytes(9).toString('base64url');
          db.ejecutar(
            'INSERT INTO usuarios (usuario, nombre, clave_hash) VALUES (?, ?, ?)',
            ['admin', 'Administrador', auth.hashClave(clave)],
          );
          console.log('\n  ┌─ Usuario del panel creado ─────────────────');
          console.log('  │  Usuario:    admin');
          console.log(`  │  Contraseña: ${clave}`);
          console.log('  │  Anótala y cámbiala en el panel → Configuración.');
          console.log('  └────────────────────────────────────────────');
        }
        return estado;
      });
    }
    return conectado;
  }

  async function leerTodo() {
    await asegurarConexion();
    const cfg = leerConfig();

    const programas = db
      .todos(`SELECT * FROM especialidades WHERE estado = 'publicado' ORDER BY orden, id`)
      .map((e) => ({
        uid: uuidDe('8000', e.id),
        nombre: e.nombre,
        duracion_anios: e.ciclo === 'tecnico' ? 2 : 1,
        descripcion_corta: e.descripcion_corta,
        imagen_clave: e.imagen || null,
        color: e.color || null,
        descripcion: e.descripcion || e.descripcion_corta,
        requisitos_propios: jsonLista(e.requisitos),
        turnos_propios: jsonLista(e.turnos),
      }));

    const convocatorias = db
      .todos(`SELECT * FROM convocatorias WHERE estado = 'publicado' ORDER BY COALESCE(fecha_inicio, creado) DESC, id DESC`)
      .map((c) => {
        const reqs = jsonLista(c.requisitos);
        return {
          uid: uuidDe('b000', c.id),
          uid_programa: null,
          programa: c.titulo,
          periodo: c.fecha_inicio ? String(c.fecha_inicio).slice(0, 4) : 'Vigente',
          turno: 'Mañana / Tarde',
          fecha_inicio: c.fecha_inicio || '',
          fecha_fin: c.fecha_fin || '',
          requisitos: reqs.length ? reqs.join(' · ') : (c.descripcion || ''),
          cupo_referencial: c.vacantes,
        };
      });

    const noticias = db
      .todos(`SELECT * FROM noticias WHERE estado = 'publicado' ORDER BY fecha DESC, id DESC`)
      .map((n) => ({
        uid: uuidDe('c000', n.id),
        titulo: n.titulo,
        resumen: n.resumen,
        cuerpo_html: textoAHtml(n.contenido),
        imagen_clave: n.imagen || null,
        imagen_texto_alternativo: n.titulo,
        publicada_en: n.fecha ? `${n.fecha}T12:00:00.000Z` : new Date().toISOString(),
      }));

    const imagenesInicio = db
      .todos('SELECT * FROM galeria ORDER BY id DESC')
      .map((g, i) => ({
        uid: uuidDe('d000', g.id),
        imagen_clave: g.archivo,
        texto_alternativo: g.titulo || 'Talleres del CETPRO',
        orden: i + 1,
      }));

    return {
      programas,
      convocatorias,
      noticias,
      imagenesInicio,
      contactos: armarContactos(cfg),
      enlaces: armarEnlaces(cfg),
      turnos: TURNOS,
      institucion: {
        nombre: cfg.institucion_nombre || 'CETPRO «Joaquín López Antay»',
        codigo_modular: null,
        dre: 'Ayacucho',
        ugel: 'Huamanga',
        departamento: 'Ayacucho',
        provincia: 'Huamanga',
        distrito: 'Ayacucho',
      },
      inicio: {
        eyebrow: cfg.inicio_eyebrow || '',
        titulo: cfg.inicio_titulo || '',
        titulo_destacado: cfg.inicio_titulo_destacado || '',
        lead: cfg.inicio_lead || '',
        boton: cfg.inicio_boton || '',
      },
      mapaUrl: cfg.maps_url || '',
      youtubeVideo: cfg.youtube_video || '',
      aviso: AVISO,
    };
  }

  async function depositar(s) {
    await asegurarConexion();
    const correo = (s.correo || '').trim().toLowerCase();
    const celular = (s.celular || '').trim();
    const programas = db.todos(`SELECT id, nombre FROM especialidades WHERE estado = 'publicado'`);
    const prog = programas.find(p => uuidDe('8000', p.id) === s.uidPrograma);
    const turno = TURNOS.find(t => t.uid === s.uidTurno);

    const valida =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) && correo.length <= 254 &&
      /^9\d{8}$/.test(celular) &&
      Boolean(prog) &&
      Boolean(turno) &&
      s.consentimiento === true &&
      s.uidAviso === AVISO.uid &&
      (s.nombre || '').length <= 80 &&
      (s.mensaje || '').length <= MAX_MENSAJE;
    if (!valida) return 'INVALIDA';

    const hoy = diaLima();
    if (hoy !== dia) { dia = hoy; recibidas = 0; porContacto.clear(); }
    const usados = Math.max(porContacto.get(correo) || 0, porContacto.get(celular) || 0);
    if (recibidas >= TOPE_DIARIO || usados >= POR_CONTACTO) return 'TOPE';

    recibidas += 1;
    porContacto.set(correo, (porContacto.get(correo) || 0) + 1);
    porContacto.set(celular, (porContacto.get(celular) || 0) + 1);

    // En modo local/demo, guardamos la consulta en SQLite para verla en /admin → Contactos
    db.ejecutar(
      'INSERT INTO consultas (nombre, contacto, especialidad, mensaje) VALUES (?, ?, ?, ?)',
      [
        (s.nombre || '').trim() || 'Interesado(a)',
        `${celular} · ${correo}`,
        `${prog.nombre} (${turno.nombre})`,
        (s.mensaje || '').trim() || 'Solicitud de información desde la web.',
      ],
    );

    return 'ACEPTADA';
  }

  return {
    nombre: 'demo',
    iniciar: asegurarConexion,
    leerTodo,
    avisoVigente: async () => ({ ...AVISO }),
    depositar,
    salud: async () => { await asegurarConexion(); },
    cerrar: async () => {},
  };
}

module.exports = { crear };
