# 04 — Modelo C4

## Nivel 1: Diagrama de Contexto (C1)
```mermaid
flowchart TB
  Interesado["👤 Interesado / Estudiante\n(Consulta carreras y solicita información)"]
  Web["🌐 Web Institucional CETPRO JLA\n(Node.js / Express)"]
  SGA["🏛️ Sistema de Gestión Académica\n(ASP.NET 10 + PostgreSQL 18)"]
  R2["🖼️ Almacenamiento de Imágenes\n(Cloudflare R2 / Dominio público)"]

  Interesado -->|"HTTPS (GET /, /noticias/:uid, POST /api/solicitudes)"| Web
  Web -->|"SQL TLS verify-full (rol_web)\nSELECT contenido.v_* / depositar_solicitud"| SGA
  Interesado -->|"Carga imágenes públicas"| R2
```

## Nivel 2: Diagrama de Contenedores (C2)
```mermaid
flowchart LR
  subgraph Navegador["Navegador del Usuario"]
    UI["Frontend Público\n(HTML5, CSS3, JS Vanilla)"]
  end

  subgraph ContenedorWeb["Contenedor Docker Arm64 (cetpro-web:2.0.0)"]
    Express["Servidor Web Express\n(06-implementacion/backend/server.js)"]
    Cache["Caché de Vistas en Memoria\n(TTL 120s)"]
  end

  subgraph BaseSGA["Servidor de Base de Datos SGA"]
    PG[("PostgreSQL 18\nEsquema contenido")]
  end

  UI -->|"HTTP/HTTPS :3000"| Express
  Express --> Cache
  Cache -->|"Pool pg (máx. 3 conexiones)"| PG
```

## Nivel 3: Diagrama de Componentes del Backend (C3)
```mermaid
flowchart TD
  Server["server.js\n(Seguridad, Rutas, Estáticos)"]
  ApiPub["api/publico.js\n(POST /api/solicitudes + Antiabuso IP)"]
  Render["utils/render.js\n(SSR, Escape XSS, Saneamiento HTML)"]
  DatosIdx["datos/index.js\n(Selector de fuente + Caché)"]
  DatosPG["datos/postgres.js\n(Adaptador rol_web)"]
  DatosSQLite["datos/sqlite.js\n(Adaptador Demo Local)"]

  Server --> ApiPub
  Server --> Render
  Server --> DatosIdx
  ApiPub --> DatosIdx
  DatosIdx --> DatosPG
  DatosIdx --> DatosSQLite
```
