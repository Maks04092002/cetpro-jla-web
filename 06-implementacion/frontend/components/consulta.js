/**
 * ================================================================
 * FORMULARIO «SOLICITA INFORMACIÓN» (web pública)
 * Envía la solicitud por POST al servidor de la web, que la deposita
 * en el Sistema de Gestión Académica con contenido.depositar_solicitud.
 *
 * Reglas del contrato:
 *  - La casilla de consentimiento nunca viene marcada.
 *  - Se envía el uid del aviso que REALMENTE se mostró; si el aviso
 *    cambió, se muestra el nuevo y se pide aceptar otra vez,
 *    conservando lo escrito.
 *  - Los datos no se guardan en el navegador ni viajan por la URL.
 * ================================================================
 */
'use strict';

(() => {
  const form = document.getElementById('form-consulta');
  if (!form) return;
  const grupo = form.querySelector('fieldset');
  if (grupo && grupo.disabled) return;   // sin aviso vigente, programas o turnos

  const boton  = form.querySelector('button[type="submit"]');
  const estado = document.getElementById('consulta-estado');
  boton.disabled = false;

  const avisar = (texto, tipo) => {
    estado.textContent = texto;
    estado.dataset.tipo = tipo;
  };

  const validar = (d) => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.correo) || d.correo.length > 254) return 'Escribe un correo válido.';
    if (!/^9\d{8}$/.test(d.celular)) return 'El celular debe tener 9 dígitos y empezar con 9.';
    if (!d.programa) return 'Elige el programa que te interesa.';
    if (!d.turno) return 'Elige un turno.';
    if (d.nombre.length > 80) return 'El nombre admite hasta 80 caracteres.';
    if (d.mensaje.length > 500) return 'El mensaje admite hasta 500 caracteres.';
    if (!d.consentimiento) return 'Marca la casilla para aceptar el aviso de privacidad.';
    return '';
  };

  form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const f = form.elements;
    const datos = {
      correo: f.correo.value.trim(),
      celular: f.celular.value.replace(/\s/g, ''),
      programa: f.programa.value,
      turno: f.turno.value,
      nombre: f.nombre.value.trim(),
      mensaje: f.mensaje.value.trim(),
      aviso: f.aviso.value,
      consentimiento: f.consentimiento.checked,
      sitio_web: f.sitio_web.value,
    };
    const error = validar(datos);
    if (error) return avisar(error, 'error');

    boton.disabled = true;
    avisar('Enviando…', 'info');
    try {
      const resp = await fetch('/api/solicitudes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos),
      });
      const json = await resp.json().catch(() => ({}));

      if (resp.ok) {
        form.reset();
        avisar('¡Gracias! Recibimos tu solicitud. Secretaría se comunicará contigo.', 'ok');
      } else if (json.codigo === 'AVISO_CAMBIADO' && json.aviso) {
        // El aviso cambió entre la visita y el envío: mostrar el nuevo y pedir el consentimiento otra vez
        document.getElementById('aviso-texto').textContent = json.aviso.texto;
        document.getElementById('aviso-version').textContent = json.aviso.version;
        f.aviso.value = json.aviso.uid;
        f.consentimiento.checked = false;
        document.getElementById('consulta-aviso').scrollIntoView({ behavior: 'smooth', block: 'center' });
        avisar('El aviso de privacidad se actualizó. Léelo y vuelve a marcar la casilla para enviar.', 'error');
      } else {
        avisar(json.error || 'No se pudo enviar. Inténtalo más tarde.', 'error');
      }
    } catch {
      avisar('Sin conexión. Inténtalo de nuevo.', 'error');
    } finally {
      boton.disabled = false;
    }
  });
})();
