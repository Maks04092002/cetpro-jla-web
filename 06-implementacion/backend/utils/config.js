/**
 * Configuración de la web institucional. Se lee de variables de entorno
 * (o de un archivo .env en la raíz, solo para desarrollo; ver .env.example).
 *
 * Los nombres con prefijo CETPRO__Web__ siguen la recomendación del
 * contrato con el Sistema de Gestión Académica (progress/contrato-con-la-web.md,
 * secciones 2 y 6).
 */
'use strict';

const fs   = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..', '..', '..');

// Lector mínimo de .env (CLAVE=valor), sin dependencias. Nunca se versiona.
const rutaEnv = path.join(RAIZ, '.env');
if (fs.existsSync(rutaEnv)) {
  for (const linea of fs.readFileSync(rutaEnv, 'utf8').split(/\r?\n/)) {
    const m = linea.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const env = (clave, porDefecto = '') => (process.env[clave] ?? porDefecto).toString().trim();
const entero = (valor, min, max, porDefecto) => {
  const n = Number(valor);
  return Number.isInteger(n) && n >= min && n <= max ? n : porDefecto;
};

/** Dirección base de las imágenes públicas (R2 o su copia), sin barra final. */
function urlBaseImagenes(valor) {
  if (!valor) return '';
  try {
    const u = new URL(valor);
    if (u.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(u.hostname)) return '';
    return u.toString().replace(/\/+$/, '');
  } catch { return ''; }
}

const conexion = env('CETPRO__Web__BaseDeDatos__Conexion');

module.exports = {
  raiz:         RAIZ,
  rutaBackend:  path.join(RAIZ, '06-implementacion', 'backend'),
  rutaFrontend: path.join(RAIZ, '06-implementacion', 'frontend'),
  rutaImagen:   path.join(RAIZ, 'imagen'),
  puerto: entero(env('PORT'), 1, 65535, 3000),

  /** Cadena de conexión de rol_web (servidor, base, usuario, contraseña, sslmode=verify-full). */
  conexion,
  /** Sin cadena de conexión la web arranca en modo demostración con datos sintéticos. */
  modoDemo: !conexion,
  /** En producción se exige la base: no se arranca en demostración por accidente. */
  exigirBase: env('NODE_ENV') === 'production' && env('CETPRO__Web__PermitirDemo') !== 'true',
  /** Conexiones máximas del pool (el contrato pide un pool pequeño). */
  maxConexiones: entero(env('CETPRO__Web__BaseDeDatos__MaxConexiones'), 1, 10, 3),

  imagenesUrlBase: urlBaseImagenes(env('CETPRO__Web__ImagenesUrlBase')),
  /** Vigencia de la caché de las vistas, en segundos (contrato: de 1 a 5 minutos). */
  cacheSegundos: entero(env('CETPRO__Web__CacheSegundos'), 0, 300, 120),

  // Datos propios de la web (no forman parte del contrato)
  mapaUrl:      env('CETPRO__Web__MapaUrl', 'https://maps.app.goo.gl/Ar9msovMqRNFHvnj9'),
  youtubeVideo: env('CETPRO__Web__YoutubeVideo').replace(/[^\w-]/g, '').slice(0, 20),

  // Antiabuso propio de la web (el contrato lo deja en manos de la web)
  solicitudesPorIpHora: entero(env('CETPRO__Web__SolicitudesPorIpHora'), 1, 100, 5),

  /** Detrás de un proxy (borde), para leer la IP real del visitante. */
  detrasDeProxy: env('DETRAS_DE_PROXY') === 'true',
  https:         env('CETPRO__Web__Https') === 'true',

  // Panel administrador en modo demostración local (SQLite)
  rutaBD:       env('DB_PATH') || path.join(RAIZ, '06-implementacion', 'backend', 'database', 'cetpro.sqlite'),
  rutaUploads:  path.join(RAIZ, 'imagen', 'uploads'),
  cookieSegura: env('COOKIE_SEGURA') === 'true' || env('CETPRO__Web__Https') === 'true',
  horasSesion:  entero(env('HORAS_SESION'), 1, 72, 8),
  maxImagenMB:  3,
};
