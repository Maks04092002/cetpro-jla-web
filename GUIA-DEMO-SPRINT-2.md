# Guía de Demostración — Sprint 2

Pasos rápidos para ejecutar y demostrar tanto la **web pública** como el **panel de administrador local** y las **pruebas automatizadas**.

## 1. Instalación y Arranque
```powershell
npm install
npm start
```
- **Web pública:** <http://localhost:3000>
- **Panel administrador (modo demo local):** <http://localhost:3000/admin>
  - Si es la primera vez que arranca, la consola muestra el usuario `admin` y su contraseña generada.
  - Para crear o cambiar la contraseña manualmente:
    ```powershell
    npm run crear-admin -- admin MiClaveSegura2026 "Administrador CETPRO"
    ```

## 2. Guion de Demostración Sugerido (5 min)
1. **Portada pública (`http://localhost:3000`):**
   - Mostrar el hero con el retablo ayacuchano, filtros por ciclo (*Auxiliar Técnico* / *Ciclo Técnico*) y el modal de detalle de cada programa.
   - Mostrar la sección de **Convocatorias vigentes** (resaltando el *cupo referencial*) y **Noticias**.
2. **Formulario «Solicita información»:**
   - Intentar enviar sin marcar el aviso de privacidad → verificar validación.
   - Enviar una solicitud válida (`correo`, `celular` de 9 dígitos que inicia en `9`, programa, turno y consentimiento).
3. **Panel de Administración (`http://localhost:3000/admin`):**
   - Ingresar con `admin`, revisar en **Contactos** la solicitud recién enviada desde la web pública.
   - Editar un texto en **Página de inicio** o publicar una **Noticia** y recargar `http://localhost:3000` para evidenciar la actualización inmediata en tiempo real.
4. **Verificación de Calidad (`npm test`):**
   - Ejecutar `npm test` en terminal y mostrar las 10 pruebas del contrato pasando en verde.
