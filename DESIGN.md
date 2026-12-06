# Diseño de la web institucional

## Dirección

La página principal es una guía editorial para conocer la formación técnica pública del CETPRO Joaquín López Antay y consultar a Secretaría. Debe permitir encontrar un programa, revisar su convocatoria y pedir información con calma, tanto en un teléfono como en escritorio.

Se aplica la skill local `diseno-institucional`. La identidad toma el azul marino y el marfil de la interfaz académica aportada por el usuario. El retablo y las imágenes de los programas aportan identidad ayacuchana; la estructura se apoya en tipografía, espacio en blanco y líneas finas.

## Sistema visual

- Azul marino `#213D63`: títulos, identidad y pie. Azul `#345F99`: acciones. Marfil `#FAF8F3`: fondo. Blanco: campos y superficies. Dorado oscuro `#866316`: acento puntual. Texto secundario `#536479`; divisores `#D7E0EB`.
- Playfair Display para títulos editoriales; Inter para lectura, navegación y controles. Un solo h1; h2 de sección claramente mayores que los títulos de programa.
- Retícula de 1200 px con márgenes adaptables. Espaciado en múltiplos de 4 px. En escritorio, título y presentación pueden compartir una fila; en móvil se apilan en orden de lectura.
- Botones de 44 px como mínimo, esquinas de 4 px, sin sombras ni cambios de escala. Foco visible, enlaces subrayados en el contenido y filtros con selección indicada mediante línea y peso.
- Catálogo de programas con fotografía, ciclo, duración y acción. Sin marcos decorativos, sombras, brillos ni imágenes repetidas en el detalle. Por preferencia expresa del usuario, las imágenes de los programas no llevan el rótulo «Imagen referencial». Su origen generado se conserva en los datos internos y las imágenes publicadas por la institución tienen prioridad al reemplazarlas.
- Requisitos y contacto como filas y columnas con divisores. El formulario conserva sus campos, validación, aviso de privacidad y consentimiento.

## Comportamiento y mantenimiento

La cabecera permanece visible y estable. No hay contadores animados, entradas decorativas ni movimiento permanente. El menú móvil, los filtros, los detalles y las preguntas frecuentes deben funcionar con teclado. Respetar movimiento reducido y contraste AA. El texto breve de portada editable en el panel se muestra debajo de las acciones, sin su antigua estrella decorativa; el texto del botón también conserva su origen administrable.

El rediseño de inicio se limita mediante `.pagina-inicio` y `inicio-institucional.css`; las páginas de noticias y administración conservan sus estilos. No alterar el contrato con el sistema académico, las rutas ni los datos para lograr una composición visual. Las fechas, requisitos y textos publicados provienen del contenido existente: su apariencia no equivale a validación institucional.
