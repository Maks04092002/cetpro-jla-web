# Diseño de la web institucional

## Dirección

La página principal es una guía editorial para conocer la formación técnica pública del CETPRO Joaquín López Antay y consultar a Secretaría. Debe permitir encontrar un programa, revisar su convocatoria y pedir información con calma, tanto en un teléfono como en escritorio.

Se aplica la skill local `diseno-institucional` respetando las decisiones explícitas del usuario. La identidad conserva el azul institucional de la interfaz académica. Las imágenes de los programas presentan la oferta educativa; la estructura general se apoya en tipografía, espacio en blanco y líneas finas.

## Sistema visual

- Azul marino `#213D63`: títulos, identidad y pie. Azul `#345F99`: acciones. Marfil `#FAF8F3`: fondo. Blanco: campos y superficies. Dorado oscuro `#866316`: acento puntual. Texto secundario `#536479`; divisores `#D7E0EB`.
- Inter para el título de portada, la identidad de la cabecera, lectura, navegación y controles. Playfair Display para los títulos editoriales del resto de secciones. Un solo h1; h2 de sección claramente mayores que los títulos de programa.
- Retícula de 1200 px con márgenes adaptables. Espaciado en múltiplos de 4 px. En escritorio, título y presentación pueden compartir una fila; en móvil se apilan en orden de lectura.
- Acciones principales de 44 px de alto como mínimo; esquinas moderadas fuera de las excepciones de portada. Los puntos del carrusel combinan una marca pequeña con una superficie interactiva mayor. Foco visible, enlaces subrayados en el contenido y filtros con selección indicada mediante línea y peso.
- Catálogo de programas con fotografía, ciclo, duración y acción. Sin marcos decorativos, sombras, brillos ni imágenes repetidas en el detalle. Por preferencia expresa del usuario, las imágenes de los programas no llevan el rótulo «Imagen referencial». Su origen generado se conserva en los datos internos y las imágenes publicadas por la institución tienen prioridad al reemplazarlas.
- Requisitos y contacto como filas y columnas con divisores. El formulario conserva sus campos, validación, aviso de privacidad y consentimiento.

## Comportamiento y mantenimiento

La cabecera permanece visible y estable. No hay contadores animados, entradas decorativas ni movimiento permanente. El menú móvil, los filtros, los detalles y las preguntas frecuentes deben funcionar con teclado. Respetar movimiento reducido y contraste AA. Los textos de portada y del botón conservan su origen administrable.

## Portada interactiva solicitada

Esta superficie es una excepción expresa a las restricciones visuales generales de la skill: fondo en degradado suave de `#FFFFFF` a `#E6F0FA`, onda geométrica azul al pie, etiqueta institucional en pastilla blanca encima del título, acción de navbar completamente redondeada y panel oscuro semitransparente con desenfoque. El título sans-serif destaca «oficio y construye tu» en `#0B63CE`, sin duplicar palabras. Los indicadores son estáticos y usan tres iconos SVG coherentes.

El carrusel sustituye al retablo estático, usa las imágenes y UID publicados del catálogo, respeta la prioridad de fotografías oficiales y abre los detalles existentes mediante «Conocer especialidad». Ofrece flechas, puntos, teclado y gestos táctiles; no se reproduce automáticamente. Solo la diapositiva activa está disponible para lectura y foco. La imagen se difumina en el lado izquierdo y el panel conserva una base oscura legible cuando el navegador no admite desenfoque. Sin JavaScript permanece visible el primer programa.

WhatsApp se presenta como «¿Consultas?» en la esquina inferior derecha, con margen de seguridad para móviles. El usuario facilitó el número peruano `+51 987496495`; se guarda en la configuración local y en los datos iniciales. En producción se utilizan los enlaces publicados por el sistema académico.

El rediseño de inicio se limita mediante `.pagina-inicio` y `inicio-institucional.css`; las páginas de noticias y administración conservan sus estilos. No alterar el contrato con el sistema académico, las rutas ni los datos para lograr una composición visual. Las fechas, requisitos y textos publicados provienen del contenido existente: su apariencia no equivale a validación institucional.
