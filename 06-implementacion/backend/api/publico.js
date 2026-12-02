/**
 * API pública de la web: lo único que un visitante puede enviar es una
 * solicitud de información. La web NO la guarda: la deposita en el
 * Sistema de Gestión Académica con contenido.depositar_solicitud
 * (contrato, sección 5) y no copia los datos a registros propios.
 */
'use strict';

const express = require('express');
const config  = require('../utils/config');
const datos   = require('../datos');

const router = express.Router();

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const texto = (v, max) => (typeof v === 'string' ? v.replace(/\u0000/g, '').trim() : '').slice(0, max + 1);

/* ── Antiabuso propio de la web: límite por IP (en memoria) ──── */
const intentos = new Map();   // ip -> [instantes]
function limitePorIp(req, res, next) {
  const ahora = Date.now();
  const hora = 60 * 60 * 1000;
  const lista = (intentos.get(req.ip) || []).filter(t => ahora - t < hora);
  if (lista.length >= config.solicitudesPorIpHora) {
    return res.status(429).json({ error: 'Ya recibimos varias solicitudes desde tu conexión. Inténtalo más tarde o llámanos.' });
  }
  lista.push(ahora);
  intentos.set(req.ip, lista);
  if (intentos.size > 10_000) intentos.clear();   // tope de memoria
  next();
}

router.post('/solicitudes', limitePorIp, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const b = req.body || {};
  // Campo trampa: los robots lo llenan, las personas no lo ven
  if (b.sitio_web) return res.status(201).json({ ok: true });

  const solicitud = {
    correo: texto(b.correo, 254).toLowerCase(),
    celular: texto(b.celular, 9).replace(/\s/g, ''),
    uidPrograma: texto(b.programa, 36),
    uidTurno: texto(b.turno, 36),
    consentimiento: b.consentimiento === true,
    uidAviso: texto(b.aviso, 36),
    nombre: texto(b.nombre, 80),
    mensaje: texto(b.mensaje, 500),
  };
  // Los uid deben tener forma de UUID antes de llegar a la base (si no, sería un error de tipo)
  if (![solicitud.uidPrograma, solicitud.uidTurno, solicitud.uidAviso].every(u => UUID.test(u))) {
    return res.status(400).json({ codigo: 'INVALIDA', error: 'Revisa los datos del formulario.' });
  }

  let codigo;
  try {
    codigo = await datos.depositar(solicitud);
  } catch (err) {
    // Sin datos del interesado en el registro: solo el código técnico
    console.error('[solicitud] error al depositar:', err.code || 'desconocido');
    return res.status(503).json({ error: 'No pudimos enviar tu solicitud. Inténtalo más tarde.' });
  }

  if (codigo === 'ACEPTADA') return res.status(201).json({ ok: true });

  if (codigo === 'INVALIDA') {
    // ¿Cambió el aviso entre la visita y el envío? Entonces se muestra el nuevo.
    try {
      const vigente = await datos.avisoVigente();
      if (vigente && vigente.uid !== solicitud.uidAviso) {
        return res.status(409).json({
          codigo: 'AVISO_CAMBIADO',
          aviso: { uid: vigente.uid, version: vigente.version, texto: vigente.texto },
        });
      }
    } catch { /* se responde con el mensaje genérico */ }
    return res.status(400).json({ codigo: 'INVALIDA', error: 'Revisa los datos: correo, celular (9 dígitos), programa, turno y la casilla del aviso.' });
  }

  // TOPE o cualquier otro código: «inténtelo más tarde» (contrato, sección 5)
  return res.status(429).json({ error: 'Hoy recibimos muchas solicitudes. Inténtalo más tarde o llámanos.' });
});

module.exports = router;
