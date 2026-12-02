# 01 — Análisis del Sistema

## Objetivo del Sistema
Proveer el portal web institucional público del **CETPRO «Joaquín López Antay»** (Ayacucho), permitiendo difundir los programas de estudio (Ciclo Auxiliar Técnico y Ciclo Técnico), convocatorias vigentes, noticias institucionales, canales oficiales de contacto y un formulario de solicitud de información alineado con la Ley N.° 29733 (Protección de Datos Personales).

## Actores
| Actor | Rol en el sistema |
| :--- | :--- |
| **Visitante / Interesado** | Consulta carreras, requisitos, convocatorias, noticias y envía solicitudes de información (desde los 14 años con consentimiento previo). |
| **Administrador de Contenidos (Producción)** | Publica programas, convocatorias, noticias, imágenes y aviso de privacidad desde el Sistema de Gestión Académica (`ServicioSocial_WebCETPRO`). |
| **Administrador Local (Modo Demostración)** | Gestiona contenidos de prueba mediante el panel `/admin` respaldado por SQLite cuando no existe conexión a PostgreSQL. |

## Casos de Uso Principales
1. **CU-01 Consultar oferta formativa:** Filtrado por ciclo (`Todos`, `Auxiliar Técnico`, `Ciclo Técnico`) y visualización de detalle en ventana modal.
2. **CU-02 Consultar convocatorias vigentes:** Fechas de inicio/fin, periodo, turno, requisitos y cupo referencial.
3. **CU-03 Leer noticias y actividades:** Listado en portada y lectura individual saneada por UUID (`/noticias/:uid`).
4. **CU-04 Enviar solicitud de información:** Validación de correo, celular peruano (`9XXXXXXXX`), programa, turno y aceptación expresa del aviso de privacidad vigente (`POST /api/solicitudes`).
5. **CU-05 Administrar contenidos en entorno local (`/admin`):** Gestión local de especialidades, convocatorias, noticias, galería, consultas y configuración cuando se ejecuta en modo demostración.
