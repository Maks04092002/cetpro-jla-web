# Estado del Proyecto — Sprint 2

**Proyecto:** Portal Web Institucional — CETPRO «Joaquín López Antay» (Ayacucho)  
**Estado general:** Completado y verificado (`10/10` pruebas automáticas en verde)

## Entregables Completados

| Área | Estado | Detalle |
| :--- | :---: | :--- |
| **Separación Frontend / Backend** | ✔ | Reorganizado bajo `06-implementacion/backend/` y `06-implementacion/frontend/`, recursos gráficos en `imagen/`. |
| **Integración por Contrato (PostgreSQL)** | ✔ | Lectura exclusiva de las 9 vistas `contenido.v_*` y escritura vía `contenido.depositar_solicitud` con `rol_web`. |
| **Modo Demostración Local + Panel `/admin`** | ✔ | Base SQLite (`sql.js`) + panel administrativo completo (8 módulos) activo únicamente cuando no hay cadena PostgreSQL. |
| **Cumplimiento de Privacidad y Seguridad** | ✔ | Sin DNI ni preinscripción, casilla de consentimiento desmarcada, validación de aviso vigente (`409`), CSP, anti-CSRF y lista blanca HTML. |
| **Infraestructura y Pruebas** | ✔ | `07-infraestructura/Dockerfile` (Node 22 Alpine Arm64, usuario `node`, `/salud`) y suite en `08-pruebas/web.test.js`. |
| **Documentación de Ingeniería (01 a 09)** | ✔ | Análisis, arquitectura, diseño, modelo C4, especificaciones SDD, infraestructura, pruebas y atributos de calidad. |

## Pendientes Externos (Operación / Despliegue)
1. Recepción de credenciales de producción (`CETPRO__Web__BaseDeDatos__Conexion` y certificado CA) por parte del equipo de operaciones.
2. Dominio público del bucket R2 (`CETPRO__Web__ImagenesUrlBase`) para servir imágenes en producción.
