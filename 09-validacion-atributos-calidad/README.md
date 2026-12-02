# 09 — Validación de Atributos de Calidad

| Atributo | Mecanismo implementado | Ubicación |
| :--- | :--- | :--- |
| **Seguridad (XSS / Inyección)** | `Content-Security-Policy` estricta, escape HTML por defecto, saneamiento por lista blanca en noticias y consultas parametrizadas (`$1..$8` / `?`). | `backend/server.js`, `backend/utils/render.js`, `backend/datos/postgres.js` |
| **Seguridad (Autenticación y CSRF)** | Contraseñas con `scrypt` + sal aleatoria, comparación en tiempo constante (`timingSafeEqual`), cookies `HttpOnly; SameSite=Strict` y cabecera anti-CSRF `X-Requested-With`. | `backend/utils/auth.js`, `backend/api/auth.js` |
| **Disponibilidad y Resiliencia** | Caché en memoria con fallback al último snapshot válido si la BD falla temporalmente; endpoint `/salud` y apagado limpio (`SIGTERM`/`SIGINT`). | `backend/datos/index.js`, `backend/server.js` |
| **Rendimiento y Eficiencia** | Pool PostgreSQL acotado (`max=3`), lecturas paralelas (`Promise.all`), límite de payload JSON (`10kb` público) e imágenes `webp` con `loading="lazy"`. | `backend/datos/postgres.js`, `frontend/pages/index.html` |
| **Privacidad (Ley N.° 29733)** | Sin recolección de DNI, consentimiento previo explícito, versión trazable del aviso de privacidad y cero PII en logs de error. | `backend/api/publico.js`, `frontend/components/consulta.js` |
