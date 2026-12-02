# Contraste: nuestra web (`cetpro-jla-web`) vs. el repositorio `ServicioSocial_WebCETPRO`

**Fecha:** 28-nov-2026 · **Repositorio clonado en:** `../repo-clonado` (rama `main`).

## Qué es cada cosa

| | `cetpro-jla-web` (nuestra) | `ServicioSocial_WebCETPRO` (clonado) |
| :--- | :--- | :--- |
| Qué es | Web institucional con **panel de administrador propio** | **Sistema de Gestión Académica** (matrícula) en ASP.NET 10 + PostgreSQL 18; **no** contiene la web pública |
| Datos | SQLite propio (`database/cetpro.sqlite`) | PostgreSQL; para la web expone el esquema `contenido` |
| Quién edita el contenido | Nuestro panel `/admin` | El **administrador de contenidos** desde el panel del sistema (spec `contenidos-web`) |

El repositorio dice expresamente que **la interfaz pública la hace otro equipo** (nosotros) y fija lo que la web puede hacer en
[`progress/contrato-con-la-web.md`](../repo-clonado/progress/contrato-con-la-web.md) (v0.4, 25-nov-2026). Ese contrato
manda sobre nuestro diseño anterior, así que esta carpeta adapta la web a él.

## El contrato en una línea

La web **solo lee 9 vistas** (`contenido.v_*`) y **solo escribe con una función** (`contenido.depositar_solicitud`), con el
rol `rol_web`, TLS `verify-full`, sin API HTTP entre ambos sistemas, y se entrega como **imagen Docker Arm64**.

## Qué se QUITÓ

| Quitado | Por qué (fuente en el repositorio clonado) |
| :--- | :--- |
| Panel `/admin` completo (login, dashboard, 8 módulos), `api/admin.js`, `api/auth.js`, `utils/auth.js` | El panel de contenidos vive en el sistema, con segundo factor y confirmación de un Directivo (AC-CWB-11, 26, 27). La web «no puede cambiar noticias, imágenes, contactos ni enlaces» (contrato §3, AC-CWB-48). |
| Base SQLite (`database/`), `sql.js`, `schema.sql`, `seed.sql`, `crear-admin.js` | Los datos salen de las vistas de PostgreSQL. |
| Subida de imágenes (`multer`, `utils/subidas.js`, `public/uploads/`) | Las imágenes las sube y valida el sistema; la web solo arma `URL base + clave` (contrato §6). |
| **Galería** de fotos (mural y galería del modal) | No existe en el contrato. Las fotos de un programa llegan como `imagen_clave` de `v_programas`. |
| Página **`matricula.html`** (ficha con DNI que se enviaba por WhatsApp) | «Inscripción o preinscripción en línea: fuera del sistema» (contrato §8; spec CWB §2). Además pedía DNI sin necesidad. Ahora `/matricula.html` redirige a `/#consulta`. |
| Tabla `consultas` y la bandeja «Contactos» de nuestro panel | Las solicitudes las guarda el sistema (90 días) y las atiende el administrador de contenidos; la web **no puede leerlas ni copiarlas** (contrato §3 y §5). |
| Configuración editable (textos de portada, WhatsApp, horarios en BD) | Lo dinámico llega por `v_contactos` y `v_enlaces`; los textos fijos de la portada quedan en el HTML (P-21: los define el administrador de contenidos con la Dirección). |
| Color, requisitos y turnos **por especialidad** guardados en la web | `v_programas` solo trae `uid`, nombre, duración, descripción corta e imagen (AC-CWB-24). Requisitos y turnos se muestran **desde las convocatorias vigentes**. |
| Campo «vacantes» de la convocatoria | El sistema no ofrece vacantes, solo **cupo referencial** (AC-CWB-49). |
| Enlaces `tel:` en teléfonos | «`v_contactos.valor` se muestra tal como viene y no se convierte en enlace» (contrato §4). |

## Qué se AGREGÓ

| Agregado | Dónde |
| :--- | :--- |
| Lectura de las 9 vistas con columnas nombradas (sin `SELECT *`), pool pequeño y caché de 2 min | `src/datos/postgres.js`, `src/datos/index.js` |
| **Modo demostración** con datos sintéticos y depósito simulado con las mismas reglas y topes (no guarda nada) | `src/datos/demo.js` (se activa si no hay cadena de conexión; en producción no arranca sin base) |
| Formulario **«Solicita información»** según el contrato: correo y celular obligatorios (9 dígitos, empieza con 9), programa y turno por `uid`, nombre y mensaje opcionales (≤ 80 / ≤ 500), casilla sin marcar, aviso «desde los 14 años», advertencia de datos sensibles | `src/pages/index.html`, `src/components/consulta.js` |
| **Aviso de privacidad vigente** junto al formulario y envío del `uid` mostrado; si cambió, se muestra el nuevo y se pide aceptar otra vez conservando lo escrito | `src/api/publico.js`, `consulta.js` |
| Manejo de los códigos `ACEPTADA` / `TOPE` / `INVALIDA` (y cualquier otro = «inténtelo más tarde») | `src/api/publico.js` |
| Lista de **convocatorias confirmadas** (programa, periodo, turno, fechas, requisitos, cupo referencial) | `render.js → seccionConvocatorias` |
| **Carrusel** de imágenes de inicio (`v_imagenes_inicio`, con texto alternativo) | `render.js → carruselInicio` |
| Contactos y redes dinámicos; botones de Facebook/YouTube/WhatsApp solo si existe el enlace | `render.js`, `main.js` (módulo Redes) |
| **Datos oficiales** (nombre, código modular, DRE, UGEL, ubicación) en el pie | `v_datos_institucionales` |
| Segundo saneamiento del cuerpo de las noticias con lista blanca (`p, strong, em, ul, li, a https`) | `render.js → sanearCuerpo` (DL-CWB-26) |
| Noticias por **UUID** (`/noticias/<uid>`), nunca por número interno | `server.js` |
| `Dockerfile` (Node 22 Alpine, usuario sin privilegios, `HEALTHCHECK` en `/salud`) para construir **Arm64** | `Dockerfile`, `.dockerignore` |
| Variables con prefijo `CETPRO__Web__` | `.env.example`, `src/utils/config.js` |
| 10 pruebas automáticas de las reglas del contrato | `test/web.test.js` (`npm test`) |

## Qué se CONSERVÓ

El diseño (`styles.css`, retablo, colores, tarjetas, modal, filtros por ciclo, preguntas frecuentes, sección de redes),
las cabeceras de seguridad (CSP, `nosniff`, `frame-ancestors`), el campo trampa contra robots y el límite por IP
(el contrato deja el antiabuso por origen en manos de la web).

## Pendientes (no los decide la web)

1. **Cadena de conexión, contraseña de `rol_web` y la CA** — las entrega quien opera, por el canal acordado (nunca por chat ni repositorio).
2. **Dirección base de las imágenes** (P-02, dominio propio de R2). Sin ella, la web no muestra fotos.
3. **Límites del contenedor** (128 MB previstos), registro de la imagen, reparto del puerto 443 (P-74).
4. Revisar con la Dirección los textos fijos de las **preguntas frecuentes** (edades, periodos, documentos): vienen del prototipo y pueden contradecir las convocatorias reales.
5. La identidad visual del repositorio (`docs/06-experiencia-de-usuario/11-identidad-visual.md`) es para el sistema de gestión, no obliga a la web; se dejó el diseño actual. Pide fuentes autoalojadas; la web aún usa Google Fonts.
6. No se probó contra una PostgreSQL real con las migraciones `0032`/`0033`: solo en modo demostración.
