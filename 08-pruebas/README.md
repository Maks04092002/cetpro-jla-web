# 08 — Pruebas Automatizadas

Suite de pruebas de integración y seguridad ubicada en [`web.test.js`](./web.test.js), ejecutada con el runner nativo `node:test`.

## Ejecución
```powershell
npm test
```

## Casos Verificados (10 pruebas)
1. Saneamiento con lista blanca del cuerpo HTML de noticias (bloqueo de `<script>`, `javascript:`, `onerror`, atributos `style`).
2. Construcción segura de URLs de imágenes y rechazo de rutas relativas peligrosas (`..`, barras iniciales, espacios).
3. Renderizado completo de portada: programas, cupo referencial (sin texto «vacantes»), aviso vigente, contactos sin `tel:` y casilla de consentimiento sin marcar.
4. Registro exitoso de solicitud válida (`201 Created`).
5. Rechazo de solicitudes sin consentimiento, celular inválido o UUID malformado (`400 Bad Request`).
6. Detección de cambio de versión del aviso de privacidad (`409 Conflict` + entrega del nuevo aviso).
7. Tope diario por contacto: bloqueo en la cuarta solicitud del mismo día (`429 Too Many Requests`).
8. Redirección `301` de `/matricula.html` hacia `/#consulta`.
9. Consulta de noticias por UUID válido (`200`) y rechazo de IDs numéricos o inexistentes (`404`).
10. Protección de sesión obligatoria en `/admin` (`302` a login) y `/api/admin/*` (`401 Unauthorized`) en modo demo.
