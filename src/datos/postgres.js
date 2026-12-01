/**
 * ================================================================
 * FUENTE DE DATOS REAL — PostgreSQL con el rol `rol_web`
 * ----------------------------------------------------------------
 * Según el contrato con el Sistema de Gestión Académica, la web solo:
 *   1. hace SELECT sobre las vistas contenido.v_*;
 *   2. ejecuta contenido.depositar_solicitud(...).
 * Se nombran las columnas (nunca SELECT *) para tolerar columnas nuevas,
 * y cada objeto lleva su esquema (no se depende del search_path).
 * ================================================================
 */
'use strict';

const { Pool } = require('pg');

const CONSULTAS = {
  programas: `SELECT uid, nombre, duracion_anios, descripcion_corta, imagen_clave
                FROM contenido.v_programas`,
  convocatorias: `SELECT uid, uid_programa, programa, periodo, turno,
                         to_char(fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio,
                         to_char(fecha_fin, 'YYYY-MM-DD')    AS fecha_fin,
                         requisitos, cupo_referencial
                    FROM contenido.v_convocatorias`,
  noticias: `SELECT uid, titulo, resumen, cuerpo_html, imagen_clave, imagen_texto_alternativo, publicada_en
               FROM contenido.v_noticias`,
  imagenesInicio: `SELECT uid, imagen_clave, texto_alternativo, orden FROM contenido.v_imagenes_inicio`,
  contactos: `SELECT uid, etiqueta, valor, orden FROM contenido.v_contactos`,
  enlaces: `SELECT uid, etiqueta, direccion, icono_clave, icono_texto_alternativo, orden
              FROM contenido.v_enlaces`,
  turnos: `SELECT uid, nombre FROM contenido.v_turnos`,
  institucion: `SELECT nombre, codigo_modular, dre, ugel, departamento, provincia, distrito
                  FROM contenido.v_datos_institucionales`,
  aviso: `SELECT uid, version, texto, vigente_desde FROM contenido.v_aviso_vigente`,
};

function crear({ conexion, maxConexiones }) {
  const pool = new Pool({
    connectionString: conexion,   // incluye sslmode=verify-full y sslrootcert (CA de la base)
    max: maxConexiones,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    statement_timeout: 5_000,
    application_name: 'cetpro-web',
  });
  // Un error de una conexión inactiva no debe tumbar el proceso
  pool.on('error', (err) => console.error('[bd] conexión perdida:', err.code || err.message));

  const filas = async (sql) => (await pool.query(sql)).rows;

  /** Lee todas las vistas en paralelo. */
  async function leerTodo() {
    const claves = Object.keys(CONSULTAS);
    const resultados = await Promise.all(claves.map(c => filas(CONSULTAS[c])));
    const d = Object.fromEntries(claves.map((c, i) => [c, resultados[i]]));
    d.institucion = d.institucion[0] || null;
    d.aviso = d.aviso[0] || null;
    d.noticias = d.noticias.map(n => ({ ...n, publicada_en: new Date(n.publicada_en).toISOString() }));
    return d;
  }

  /** El aviso vigente leído en el momento (sin caché), para el reintento por cambio de aviso. */
  async function avisoVigente() {
    return (await filas(CONSULTAS.aviso))[0] || null;
  }

  /**
   * Deposita una solicitud. Devuelve el código de la función: ACEPTADA, TOPE o INVALIDA.
   * Cualquier otro código o excepción la web lo trata como «inténtelo más tarde».
   */
  async function depositar(s) {
    const { rows } = await pool.query(
      'SELECT contenido.depositar_solicitud($1, $2, $3::uuid, $4::uuid, $5, $6::uuid, $7, $8) AS codigo',
      [s.correo, s.celular, s.uidPrograma, s.uidTurno, s.consentimiento, s.uidAviso, s.nombre || null, s.mensaje || null]);
    return rows[0]?.codigo || 'ERROR';
  }

  async function salud() {
    await pool.query('SELECT 1');
  }

  return { nombre: 'postgres', leerTodo, avisoVigente, depositar, salud, cerrar: () => pool.end() };
}

module.exports = { crear };
