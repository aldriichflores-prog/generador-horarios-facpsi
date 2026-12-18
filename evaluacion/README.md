# Evaluar la búsqueda de programas

Mide qué tan útiles son los 5 primeros programas que muestra el buscador. Compara cinco versiones: solo palabras, y significado con peso de palabras 0, 1.5, 3 (la actual) y 6. Se usa en tu computadora y no forma parte de la página publicada.

## Pasos

1. **Edita las búsquedas** en `busquedas.txt`, una por línea, como las escribiría un estudiante.
2. **Prepara la hoja.** Necesita internet la primera vez:
   ```powershell
   npm run evaluar:preparar
   ```
3. **Califica.** Abre `evaluacion/calificar.html` con doble clic, escribe tus iniciales y responde con las teclas **1** (Sí) y **2** (No). Para que alguien más califique, mándale ese archivo.
4. **Descarga tus respuestas** al terminar y muévelas aquí:
   ```powershell
   Move-Item $HOME\Downloads\respuestas-*.json evaluacion\
   ```
5. **Calcula los resultados** y abre `evaluacion/resultados.md`:
   ```powershell
   npm run evaluar:resultados
   ```

## Para tomar en cuenta

- Conviene que califiquen al menos dos personas, cada una por su cuenta.
- La hoja no dice qué versión encontró cada programa, para no influir en las respuestas.
- Los programas con el mismo nombre y dependencia se califican una sola vez. La respuesta cuenta para todos.
- Si cambias `busquedas.txt` o los programas, repite el paso 2. Si abres la nueva hoja en el mismo lugar y con el mismo nombre, solo pregunta lo que falte.
- Si falta alguna calificación, esa búsqueda no se calcula y el reporte lo dice.
- Los vectores de las búsquedas se guardan en `vectores-busquedas.json`. Bórralo si cambias el modelo.
- Los resultados solo se reportan: el peso de la página se cambia a mano, en `src/logica/programas/puntajes.ts`.
- `respuestas-*.json` lleva nombres: no lo publiques.
