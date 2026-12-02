# 05 — Especificaciones SDD (Contrato con la Web)

Resumen verificable de las reglas del contrato con el Sistema de Gestión Académica (`progress/contrato-con-la-web.md`):

## 1. Superficie de Base de Datos (`rol_web`)
- **Solo lectura (9 vistas):**
  - `contenido.v_programas`
  - `contenido.v_convocatorias`
  - `contenido.v_noticias`
  - `contenido.v_imagenes_inicio`
  - `contenido.v_contactos`
  - `contenido.v_enlaces`
  - `contenido.v_turnos`
  - `contenido.v_datos_institucionales`
  - `contenido.v_aviso_vigente`
- **Única escritura:** `SELECT contenido.depositar_solicitud(...)` que retorna `ACEPTADA`, `TOPE` o `INVALIDA`.
- **Prohibido `SELECT *`:** Todas las consultas declaran columnas explícitas y califican el esquema `contenido.`.

## 2. Reglas de Negocio y Privacidad
- **Sin preinscripción ni DNI:** `/matricula.html` redirige permanentemente (`301`) a `/#consulta`.
- **Cupo referencial:** Nunca se ofrece «vacantes disponibles»; se etiqueta explícitamente como *Cupo referencial*.
- **Consentimiento previo:** Casilla desmarcada por defecto, envío del `uid` del aviso vigente y manejo de `409 AVISO_CAMBIADO` si el aviso cambió antes de enviar.
- **Contactos en texto plano:** Los valores de `v_contactos` jamás se convierten en enlaces `tel:` o `mailto:`.
- **Doble saneamiento en noticias:** Solo se permiten `<p>`, `<strong>`, `<em>`, `<ul>`, `<li>` y `<a href="https://...">`.
