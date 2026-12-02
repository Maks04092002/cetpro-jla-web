# 03 — Diseño de Software

## Organización Modular (`06-implementacion/`)

### Backend (`06-implementacion/backend/`)
- **`server.js`:** Configuración de Express, cabeceras de seguridad (CSP, `X-Frame-Options`, `nosniff`, HSTS), endpoint `/salud`, rutas públicas y montaje condicional del panel `/admin` en modo demo.
- **`api/publico.js`:** Endpoint `POST /api/solicitudes` con honeypot anti-bots, limitador por IP/hora, validación de UUIDs y manejo de respuestas `ACEPTADA`, `INVALIDA`, `AVISO_CAMBIADO` (HTTP 409) y `TOPE` (HTTP 429).
- **`api/auth.js` y `api/admin.js`:** Autenticación por cookie `HttpOnly` + `SameSite=Strict`, protección anti-CSRF (`X-Requested-With: cetpro-admin`) y CRUD de módulos en modo local, invalidando la caché pública en cada escritura.
- **`datos/`:** Patrón adaptador con la misma interfaz (`leerTodo`, `avisoVigente`, `depositar`, `salud`, `cerrar`) implementada en `postgres.js` y `sqlite.js`, orquestada con caché TTL en `index.js`.
- **`utils/render.js`:** Motor de plantillas con escape HTML por defecto (`{{clave}}`), lista blanca estricta para cuerpo de noticias (`sanearCuerpo`) y construcción segura de URLs de imágenes (`imagenUrl`).

### Frontend (`06-implementacion/frontend/`)
- **`pages/`:** Plantillas HTML semánticas (`index.html`, `noticia.html`).
- **`components/`:** Interacción del portal público (`main.js`, `consulta.js`) y utilidades ESM del panel (`api.js`, `ui.js`, `iconos.js`).
- **`styles/`:** Sistema visual institucional inspirado en el retablo ayacuchano (`styles.css`, `sitio-dinamico.css`) y estilos del panel (`admin.css`).
- **`admin/`:** Aplicación SPA ligera por hash (`#/dashboard`, `#/inicio`, `#/especialidades`, `#/convocatorias`, `#/noticias`, `#/galeria`, `#/contactos`, `#/configuracion`).
