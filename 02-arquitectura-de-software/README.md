# 02 — Arquitectura de Software

## Estilo Arquitectónico
Aplicación web cliente-servidor modular en **Node.js + Express**, con renderizado dinámico en servidor (SSR ligero sin motores externos) e integración desacoplada por capa de datos (`06-implementacion/backend/datos/`).

Ver el detalle completo de decisiones frente a la versión previa en [`CONTRASTE.md`](./CONTRASTE.md).

## Modos de Operación de la Capa de Datos
```mermaid
flowchart LR
  V["Visitante (Navegador)"] --> S["Backend Express (server.js)"]
  S --> D["Fachada de Datos + Caché (datos/index.js)"]
  D -->|"Producción (CETPRO__Web__BaseDeDatos__Conexion)"| PG[("PostgreSQL 18 · rol_web\ncontenido.v_* + depositar_solicitud")]
  D -->|"Local / Demo (sin cadena PG)"| SQ[("SQLite (sql.js)\ncetpro.sqlite")]
  A["Administrador Local (/admin)"] -.->|"Solo en modo demo"| S
```

- **Modo Producción (Contrato PostgreSQL):** Se conecta exclusivamente con el rol de mínimos privilegios `rol_web` (`sslmode=verify-full`), lee únicamente las 9 vistas `contenido.v_*` con caché en memoria (120 s por defecto) y deposita solicitudes mediante `contenido.depositar_solicitud`. Las rutas `/admin` no se montan.
- **Modo Demostración Local (SQLite):** Cuando no se define `CETPRO__Web__BaseDeDatos__Conexion` en desarrollo, usa `sql.js` (`cetpro.sqlite`) y habilita `/admin` para pruebas y demostraciones completas sin requerir infraestructura externa.
