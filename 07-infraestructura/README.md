# 07 — Infraestructura y Despliegue

## Construcción de la Imagen Docker (Arm64)
Ejecutar desde la **raíz del repositorio**:

```powershell
docker buildx build --platform linux/arm64 -f 07-infraestructura/Dockerfile -t cetpro-web:2.0.0 .
```

## Características del Contenedor
- **Imagen base:** `node:22-alpine`
- **Usuario:** `node` (sin privilegios de root)
- **Puerto expuesto:** `3000`
- **Chequeo de salud:** `GET http://127.0.0.1:3000/salud` cada 30 s
- **Protección de arranque:** Con `NODE_ENV=production`, el servidor se niega a iniciar si falta `CETPRO__Web__BaseDeDatos__Conexion` (evita salir a producción en modo demo por error).
