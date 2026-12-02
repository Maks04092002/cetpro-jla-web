# 06 — Implementación

Código fuente dividido en dos capas claramente separadas:

- **`backend/`**: Servidor Node.js + Express (`server.js`), rutas REST (`api/`), adaptadores de datos PostgreSQL/SQLite (`datos/`), utilidades de renderizado/seguridad (`utils/`) y esquema local SQLite (`database/`).
- **`frontend/`**: Plantillas públicas (`pages/`), lógica de interfaz y formulario (`components/`), hojas de estilo (`styles/`) y panel de administración local (`admin/`).
