/**
 * ================================================================
 * CONEXIÓN A LA BASE DE DATOS — SQLite con sql.js
 * ----------------------------------------------------------------
 * sql.js es SQLite compilado a WebAssembly: funciona en Windows,
 * Linux o Mac sin instalar compiladores ni MySQL.
 * La base vive en un solo archivo: database/cetpro.sqlite
 * ================================================================
 */
'use strict';

const fs   = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');
const config = require('../src/utils/config');

const RUTA_BD     = config.rutaBD;
const RUTA_SCHEMA = path.join(__dirname, 'schema.sql');
const RUTA_SEED   = path.join(__dirname, 'seed.sql');

let db = null;

/** sql.js no acepta `undefined`: lo convertimos a NULL. */
const limpiar = (params = []) => params.map(p => (p === undefined ? null : p));

/** Escribe la base en disco de forma atómica (archivo temporal + rename). */
function guardar() {
  const datos = Buffer.from(db.export());
  // export() reabre la base y reinicia los PRAGMA: los reactivamos
  db.run('PRAGMA foreign_keys = ON');
  const tmp = `${RUTA_BD}.tmp`;
  try {
    fs.writeFileSync(tmp, datos);
    fs.renameSync(tmp, RUTA_BD);
  } catch {
    // En Windows un antivirus puede bloquear el rename: escritura directa
    fs.writeFileSync(RUTA_BD, datos);
    fs.rmSync(tmp, { force: true });
  }
}

/** Abre (o crea) la base, aplica el esquema y carga los datos iniciales. */
async function conectar() {
  const SQL = await initSqlJs();
  const existe = fs.existsSync(RUTA_BD);
  db = existe ? new SQL.Database(fs.readFileSync(RUTA_BD)) : new SQL.Database();
  db.run('PRAGMA foreign_keys = ON');
  db.exec(fs.readFileSync(RUTA_SCHEMA, 'utf8'));

  const vacia = uno('SELECT COUNT(*) AS n FROM configuracion').n === 0;
  if (vacia) db.exec(fs.readFileSync(RUTA_SEED, 'utf8'));

  guardar();
  return { nueva: !existe, sembrada: vacia };
}

/** SELECT que devuelve todas las filas como objetos. */
function todos(sql, params = []) {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(limpiar(params));
    const filas = [];
    while (stmt.step()) filas.push(stmt.getAsObject());
    return filas;
  } finally {
    stmt.free();
  }
}

/** SELECT que devuelve solo la primera fila (o null). */
function uno(sql, params = []) {
  return todos(sql, params)[0] ?? null;
}

/** INSERT / UPDATE / DELETE. Guarda en disco al terminar. */
function ejecutar(sql, params = []) {
  db.run(sql, limpiar(params));
  const cambios = db.getRowsModified();
  const id = uno('SELECT last_insert_rowid() AS id').id;
  guardar();
  return { id, cambios };
}

module.exports = { conectar, todos, uno, ejecutar, RUTA_BD };
