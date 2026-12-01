# CETPRO Joaquín López Antay — Web institucional (versión integrada)

Web pública del CETPRO JLA (Ayacucho) adaptada al **contrato con el Sistema de Gestión Académica**
(repositorio `ServicioSocial_WebCETPRO`, `progress/contrato-con-la-web.md`). El contenido ya **no** se edita
aquí: lo publica el administrador de contenidos en el sistema y la web lo **lee**.

Qué cambió respecto de `cetpro-jla-web` y por qué: ver [`CONTRASTE.md`](CONTRASTE.md).

## Estructura

```
cetpro-web-integrada/
├── public/img/            # logo y retablo (propios de la web)
├── src/
│   ├── datos/             # postgres.js (rol_web) · demo.js (sintético) · index.js (caché)
│   ├── api/publico.js     # POST /api/solicitudes → contenido.depositar_solicitud
│   ├── pages/             # index.html · noticia.html (plantillas)
│   ├── components/        # main.js (interacción) · consulta.js (formulario)
│   ├── styles/            # styles.css · sitio-dinamico.css
│   ├── utils/             # config.js · render.js · iconos-programas.js
│   └── server.js
├── test/web.test.js       # npm test
├── Dockerfile             # imagen Arm64 para la VM-APP
└── .env.example
```

## Ejecutar en tu PC

```powershell
npm install
npm start
```

Abre <http://localhost:3000>. Sin `CETPRO__Web__BaseDeDatos__Conexion` arranca en **modo demostración local (SQLite)**:
una franja amarilla lo avisa y se habilita el **panel de administrador** en <http://localhost:3000/admin>
(en el primer arranque se crea `database/cetpro.sqlite` y se imprime en consola la contraseña del usuario `admin`;
también puedes crear o restablecer usuarios con `node database/crear-admin.js`).
Cuando se configura `CETPRO__Web__BaseDeDatos__Conexion` (PostgreSQL), el panel `/admin` **no se monta** y la web opera
estrictamente en modo solo lectura según el contrato.

Pruebas:

```powershell
npm test
```

## Conectar con la base real

Copia `.env.example` como `.env` (solo en desarrollo) o define las variables en el entorno:

| Variable | Para qué |
| :--- | :--- |
| `CETPRO__Web__BaseDeDatos__Conexion` | `postgres://rol_web:...@host:5432/base?sslmode=verify-full&sslrootcert=/ruta/ca.crt` (la entrega quien opera) |
| `CETPRO__Web__ImagenesUrlBase` | Dirección pública de las imágenes (R2); imagen = base + `/` + clave |
| `CETPRO__Web__CacheSegundos` | Vigencia de la caché de las vistas (por defecto 120) |
| `CETPRO__Web__MapaUrl`, `CETPRO__Web__YoutubeVideo` | Datos propios de la web |
| `DETRAS_DE_PROXY`, `CETPRO__Web__Https` | Detrás del borde y con HTTPS |

Con `NODE_ENV=production` la web **se niega a arrancar** sin cadena de conexión.

## Imagen para el despliegue

El contrato pide entregar **solo la imagen**, Arm64, con versión fija:

```powershell
docker buildx build --platform linux/arm64 -t cetpro-web:2.0.0 .
```

El contenedor expone el puerto 3000, corre como usuario `node` y tiene chequeo de salud en `/salud`.

## Reglas que esta web respeta

- Solo lee `contenido.v_*` y solo escribe con `contenido.depositar_solicitud`; no guarda ni registra datos de los interesados.
- Textos mostrados como texto; el cuerpo de las noticias se vuelve a sanear con lista blanca.
- Contactos sin enlaces automáticos; cupo de convocatoria solo **referencial**.
- Consentimiento previo (casilla sin marcar), aviso vigente mostrado y su `uid` enviado; formulario desde los 14 años.
- Sin preinscripción en línea ni pedido de DNI.
