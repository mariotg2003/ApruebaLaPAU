# Exámenes reales

Coloca los PDF oficiales de enunciados en `matematicas/` o `fisica/`, con nombres como `2025-ordinaria-enunciado.pdf`. Las soluciones oficiales pueden guardarse en `soluciones/matematicas/` y `soluciones/fisica/`.

Ejecuta `npm run import:exams`. Los borradores y las imágenes de las páginas se guardan en `borradores/` y `recortes/`. El informe indica los documentos que necesitan OCR; el importador no inventa texto.

Revisa cada enunciado, fórmula, figura, unidades y puntuación contra el PDF y su imagen. Añade la fuente oficial, bloque, tema, pista, solución paso a paso, respuesta final, errores y tiempo. Especifica la fuente de la solución y marca `needsReview` como `false` solo después de comprobarlo. Copia los ejercicios revisados como un array JSON a `validados/` y ejecuta `npm run validate:exams` para comprobarlos y publicarlos en la aplicación. Los borradores nunca se publican. El recorte generado es la página completa; comprueba ejercicios que continúen en otra página y corrige el borrador manualmente.

Al volver a importar un PDF, el importador conserva los borradores existentes; si el PDF cambió, avisa para que se revise manualmente en lugar de sobrescribir el trabajo. No se envían archivos a servicios externos.

## Formato de examen completo

Los ejercicios validados se pueden practicar por tema o mezclados. Para habilitar una convocatoria en el modo de examen completo, describe en `validados/formatos.json` sus grupos de elección, tras contrastarlos con el examen oficial:

```json
[
  {
    "subject": "matematicas",
    "year": 2025,
    "session": "ordinaria",
    "groups": [
      {
        "label": "Grupo revisado",
        "choose": 1,
        "exerciseIds": ["mates-2025-ordinaria-e1", "mates-2025-ordinaria-e2"]
      }
    ]
  }
]
```

El ejemplo muestra la estructura, no las reglas reales de 2025. Incluye cada ejercicio validado de la convocatoria una sola vez, comprueba los números de elección y vuelve a ejecutar `npm run validate:exams`. Los enunciados admiten texto y MathML; comprueba visualmente las fórmulas antes de publicar.
