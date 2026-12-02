# CETPRO Joaquín López Antay — Web Institucional

Portal web público del **CETPRO «Joaquín López Antay»** (Ayacucho), integrado por contrato con el Sistema de Gestión Académica (`ServicioSocial_WebCETPRO`) mediante las vistas `contenido.v_*` y equipado con modo de demostración local (SQLite + panel `/admin`).

## Estructura del Repositorio

```text
├── .github/workflows/                 # Integración continua (ejecución automática de pruebas)
├── 01-analisis-de-sistema/            # Alcance, actores y casos de uso
├── 02-arquitectura-de-software/       # Arquitectura dual (PostgreSQL / SQLite) y CONTRASTE.md
├── 03-diseño-de-software/             # Diseño modular de backend y frontend
├── 04-modelo-c4/                      # Diagramas C1, C2 y C3 en Mermaid
├── 05-especificaciones-sdd/           # Reglas del contrato con el Sistema de Gestión Académica
├── 06-implementacion/
│   ├── backend/                       # Servidor Express, APIs, adaptadores de BD y SQLite
│   │   ├── api/                       # publico.js · admin.js · auth.js
│   │   ├── database/                  # schema.sql · seed.sql · db.js · crear-admin.js
│   │   ├── datos/                     # index.js · postgres.js · sqlite.js · demo.js
│   │   ├── utils/                     # config.js · render.js · auth.js · subidas.js · validar.js
│   │   └── server.js                  # Punto de entrada del servidor
│   └── frontend/                      # Vistas, componentes, estilos y panel administrador
│       ├── admin/                     # SPA del panel local (/admin y sus 8 módulos)
│       ├── components/                # main.js · consulta.js · api.js · ui.js · iconos.js
│       ├── pages/                     # index.html · noticia.html
│       └── styles/                    # styles.css · sitio-dinamico.css · admin.css
├── 07-infraestructura/                # Dockerfile Arm64 y guía de despliegue
├── 08-pruebas/                        # Suite de 10 pruebas automáticas (web.test.js)
├── 09-validacion-atributos-calidad/   # Seguridad, rendimiento, disponibilidad y privacidad
├── imagen/                            # Recursos gráficos institucionales (img/) y subidas locales (uploads/)
├── ESTADO-SPRINT-2.md                 # Estado actual de entregables
└── GUIA-DEMO-SPRINT-2.md              # Pasos para ejecutar la demostración
```

## Ejecución Rápida (Modo Local / Demo)

```powershell
npm install
npm start
```

- **Web pública:** <http://localhost:3000>
- **Panel de administración (solo en modo demo local):** <http://localhost:3000/admin>
- **Crear o actualizar usuario administrador local:**
  ```powershell
  npm run crear-admin -- admin MiClaveSegura2026 "Administrador"
  ```
- **Ejecutar pruebas automáticas:**
  ```powershell
  npm test
  ```

## Conexión a Producción (PostgreSQL — Contrato SGA)

Copia `.env.example` a `.env` (en desarrollo) o define las variables de entorno en el servidor:

| Variable | Propósito |
| :--- | :--- |
| `CETPRO__Web__BaseDeDatos__Conexion` | Cadena `postgres://rol_web:...@host:5432/base?sslmode=verify-full&sslrootcert=/ruta/ca.crt` |
| `CETPRO__Web__ImagenesUrlBase` | URL pública base de imágenes en R2 (`base + "/" + clave`) |
| `CETPRO__Web__CacheSegundos` | Vigencia de caché de las vistas (por defecto `120`) |
| `CETPRO__Web__MapaUrl`, `CETPRO__Web__YoutubeVideo` | Enlace de ubicación y video institucional |
| `DETRAS_DE_PROXY`, `CETPRO__Web__Https` | Configuración detrás de proxy inverso / HTTPS |

> Cuando `CETPRO__Web__BaseDeDatos__Conexion` está definida, el panel `/admin` **no se monta** y la web opera exclusivamente leyendo `contenido.v_*` y ejecutando `contenido.depositar_solicitud`.

## Imagen Docker (Arm64)

```powershell
docker buildx build --platform linux/arm64 -f 07-infraestructura/Dockerfile -t cetpro-web:2.0.0 .
```
