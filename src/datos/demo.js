/**
 * ================================================================
 * FUENTE DE DATOS DE DEMOSTRACIÓN (sin base de datos)
 * ----------------------------------------------------------------
 * Devuelve lo mismo que las vistas contenido.v_* (mismas columnas)
 * para poder desarrollar y revisar la web sin acceso a la base.
 *
 * Reglas del contrato que respeta:
 *  - Datos SOLO sintéticos (apellido «PRUEBA», nombres «SINTÉTICO»).
 *  - depositar() aplica las mismas validaciones y topes que la
 *    función de la base, pero NO guarda nada: solo cuenta.
 * ================================================================
 */
'use strict';

const PROGRAMAS = require('./_programas-demo.json')
  .slice().sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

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

const porNombre = (n) => PROGRAMAS.find(p => p.nombre === n);

const CONVOCATORIAS = [
  ['Soporte Técnico', 'Mañana'], ['Soporte Técnico', 'Tarde'], ['Panadería', 'Mañana'],
].map(([prog, turno], i) => ({
  uid: `00000000-0000-4000-b000-00000000000${i + 1}`,
  uid_programa: porNombre(prog).uid,
  programa: prog,
  periodo: '2027-1',
  turno,
  fecha_inicio: '2027-03-01',
  fecha_fin: '2027-04-15',
  requisitos: 'Requisitos de demostración: DNI y certificado de estudios (los reales los confirma la Dirección).',
  cupo_referencial: 30,
}));

const DATOS = {
  programas: PROGRAMAS,
  convocatorias: CONVOCATORIAS,
  noticias: [{
    uid: '00000000-0000-4000-c000-000000000001',
    titulo: 'Noticia de demostración',
    resumen: 'Este texto es de prueba: las noticias reales las publica el administrador de contenidos en el Sistema de Gestión Académica.',
    cuerpo_html:
      '<p>Esta es una <strong>noticia sintética</strong> para revisar el diseño.</p>' +
      '<ul><li>Solo admite párrafos, negritas, cursivas, listas y enlaces seguros.</li>' +
      '<li>Ejemplo de enlace: <a href="https://www.gob.pe/minedu" rel="noopener noreferrer">MINEDU</a>.</li></ul>',
    imagen_clave: null,
    imagen_texto_alternativo: null,
    publicada_en: '2026-11-25T15:00:00.000Z',
  }],
  imagenesInicio: [],
  contactos: [
    { uid: 'd1', etiqueta: 'Dirección', valor: 'Jr. Bellido N.° 771, Ayacucho', orden: 1 },
    { uid: 'd2', etiqueta: 'Teléfono fijo — Secretaría', valor: '(066) 402-682', orden: 2 },
    { uid: 'd3', etiqueta: 'Celular — Dirección', valor: '931 410 702', orden: 3 },
    { uid: 'd4', etiqueta: 'Horario de atención', valor: 'Lunes a viernes, 8:00 a.m. – 1:00 p.m. y 2:00 p.m. – 5:00 p.m.', orden: 4 },
  ],
  enlaces: [
    { uid: 'e1', etiqueta: 'Facebook', direccion: 'https://www.facebook.com/joaquin.lopezantay', icono_clave: null, icono_texto_alternativo: 'Facebook', orden: 1 },
    { uid: 'e2', etiqueta: 'YouTube', direccion: 'https://www.youtube.com/channel/UCECSHifrlczh9HVelccs7hQ', icono_clave: null, icono_texto_alternativo: 'YouTube', orden: 2 },
  ],
  turnos: TURNOS,
  institucion: {
    nombre: 'CETPRO «Joaquín López Antay»',
    codigo_modular: null,          // por definir: lo carga la Dirección en los parámetros
    dre: 'Ayacucho', ugel: 'Huamanga',
    departamento: 'Ayacucho', provincia: 'Huamanga', distrito: 'Ayacucho',
  },
  aviso: AVISO,
};

/* ── Depósito simulado: mismas reglas que contenido.depositar_solicitud ── */
const TOPE_DIARIO = 100;      // solicitudes_web_tope_diario
const POR_CONTACTO = 3;       // solicitudes_web_por_contacto_dia
const MAX_MENSAJE = 500;      // solicitud_mensaje_max_caracteres

let dia = '';
let recibidas = 0;
const porContacto = new Map();

const diaLima = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date());

function depositar(s) {
  const correo = (s.correo || '').trim().toLowerCase();
  const celular = (s.celular || '').trim();
  const valida =
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) && correo.length <= 254 &&
    /^9\d{8}$/.test(celular) &&
    PROGRAMAS.some(p => p.uid === s.uidPrograma) &&
    TURNOS.some(t => t.uid === s.uidTurno) &&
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
  return 'ACEPTADA';   // no se guarda ningún dato del interesado
}

function crear() {
  return {
    nombre: 'demo',
    leerTodo: async () => structuredClone(DATOS),
    avisoVigente: async () => ({ ...AVISO }),
    depositar: async (s) => depositar(s),
    salud: async () => {},
    cerrar: async () => {},
  };
}

module.exports = { crear };
