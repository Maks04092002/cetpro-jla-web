/**
 * Punto único de acceso a los datos del sitio.
 * Elige la fuente (PostgreSQL con rol_web o demostración) y guarda una
 * caché corta de las vistas: el sistema no avisa a la web de los cambios
 * y el contrato recomienda una vigencia de 1 a 5 minutos.
 */
'use strict';

const config = require('../utils/config');

const fuente = config.modoDemo
  ? require('./sqlite').crear()
  : require('./postgres').crear(config);

let cache = null;          // { datos, hasta }
let enCurso = null;        // evita lecturas paralelas cuando vence la caché

function invalidarCache() {
  cache = null;
}

async function datos() {
  if (cache && Date.now() < cache.hasta) return cache.datos;
  if (!enCurso) {
    enCurso = fuente.leerTodo()
      .then(d => {
        cache = { datos: d, hasta: Date.now() + config.cacheSegundos * 1000 };
        return d;
      })
      .catch(err => {
        // Si la base no responde, se sigue mostrando lo último leído (si existe)
        console.error('[datos] no se pudieron leer las vistas:', err.code || err.message);
        if (cache) return cache.datos;
        throw err;
      })
      .finally(() => { enCurso = null; });
  }
  return enCurso;
}

module.exports = {
  modo: fuente.nombre,
  iniciar: () => (fuente.iniciar ? fuente.iniciar() : Promise.resolve()),
  invalidarCache,
  datos,
  avisoVigente: () => fuente.avisoVigente(),
  depositar: (s) => fuente.depositar(s),
  salud: () => fuente.salud(),
  cerrar: () => fuente.cerrar(),
};
