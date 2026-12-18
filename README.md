# SADA: generador de horarios

Ayuda a los alumnos de la Facultad de Psicología de la UNAM a armar su horario, paso a paso o con todas las combinaciones posibles. Hecho con React, TypeScript y Vite. No está afiliado a la Facultad.

## Cómo abrirlo

En Windows, doble clic en `iniciar.bat`. O desde una terminal:

```
npm install
npm run dev      # abrir en el navegador; usa la dirección que aparezca en la terminal
npm run tipos    # revisa los tipos sin abrir la página
npm run build    # revisa los tipos y genera la versión para publicar, en dist/
npm test         # compara con el código original
```

`npm run dev` no se detiene por errores de tipos; `npm run build` sí.

## Dónde está cada cosa

```
.github/workflows/       Actualización semanal de los programas
public/                  Oferta de horarios (JSON)
  programas/             Programas de servicio social y prácticas (JSON) y sus vectores
recoleccion/             Descarga los programas de SIASSyPP y calcula sus vectores (Python)
pruebas/                 Pruebas automáticas
  original/              Código anterior, solo para comparar. No se publica
src/
  main.tsx               Arranque: carga los estilos y la aplicación
  App.tsx                Decide qué pantalla se ve: portada, espacio de trabajo o programas
  tipos.ts               Forma de los datos. Buen lugar para empezar a leer
  tiposProgramas.ts      Forma de los datos de servicio social y prácticas
  pantallas/
    portada/             Donde se eligen semestre y modo
    espacio/             Donde se arma el horario. Empieza por Espacio.tsx
      seleccion/         Materias, profesores y actividades extra (los dos modos)
      automatico/        Selecciones, opciones generadas y filtros
      comunes/           Barra, ayuda, semana, lista y descargas
      Manual.tsx         Horario del modo manual
      Listo.tsx          Horario final
    programas/           Servicio social y prácticas. Empieza por Explorador.tsx
  componentes/           Lo que se usa en varias pantallas
    desarrollo/          Panel de envíos simulados. Solo se ve al agregar ?envios a la dirección local
  estilos/               Un archivo por pantalla, más base.css con lo común
  logica/                Choques, créditos, generador, filtros y nombres. No toca la pantalla
    programas/           Búsqueda, filtros, temas y textos de servicio social y prácticas
  datos/                 Oferta, guardado, consentimiento, analíticas y configuración
  ganchos/               Conectan logica/ y datos/ con las pantallas
```

## Quiero cambiar…

| Qué | Dónde |
|---|---|
| Textos y botones de la portada | `src/pantallas/portada/Portada.tsx` |
| Colores de los dos modos (portada, cortina y barra superior) | `src/estilos/base.css` |
| Cortina entre la portada y los modos | `src/componentes/Cortina.tsx` y `src/estilos/cortina.css` |
| Bloques, colores y materias del dibujo | `src/pantallas/portada/portadaDatos.ts` |
| Aspecto de la portada | `src/estilos/portada.css` |
| Aspecto y colores de las pantallas de trabajo | `src/estilos/espacio.css` (los colores están al inicio) |
| Colores de los bloques de la semana | `src/logica/colores.ts` |
| Lista de semestres | `src/datos/semestres.ts` |
| Nombres completos de las materias | `src/logica/nombres.ts` (faltan los de 5.º a 8.º) |
| Reglas de créditos | `src/logica/creditos.ts` |
| Ventana de normativa | `src/componentes/Normativa.tsx` y `src/estilos/normativa.css` |
| Aviso de privacidad (igual en todas las pantallas) | `src/componentes/AvisoPrivacidad.tsx` y `src/estilos/privacidad.css` |
| Botón de la portada hacia servicio social y prácticas | `src/pantallas/portada/EntradaProgramas.tsx` |
| Aspecto de servicio social y prácticas | `src/estilos/programas.css` |
| Cómo se ordenan los resultados de una búsqueda | `src/logica/programas/puntajes.ts` (significado y palabras) y `busqueda.ts` (solo palabras) |
| Dirección del buscador por significado | `URL_BUSCADOR` en `src/datos/config.ts` |
| Palabras sin acento de SIASSyPP | `src/logica/programas/acentos.ts` |
| Nombres y colores de los temas | `src/logica/programas/temas.ts` |
| Periodo y conexión a Supabase | `src/datos/config.ts` |

Si cambias el texto del aviso de privacidad, sube `VERSION_AVISO` en `src/datos/consentimiento.ts` para volver a preguntar.

## Al cambiar de semestre

Actualiza `public/Horarios_Todos_UNAM.json` y `PERIODO` en `src/datos/config.ts`. Con un periodo nuevo, los horarios guardados del anterior se descartan con un aviso.

## Servicio social y prácticas

Es un buscador de los programas de SIASSyPP. Su dirección es `#/programas`, y la de un programa es `#/programas/` más su id. No necesita semestre ni horarios, y no registra analíticas.

La búsqueda funciona por significado: el Worker de `sada-buscador` convierte en vector lo que se escribe, y el navegador lo compara con los vectores de los programas. Si `URL_BUSCADOR` está vacía, faltan archivos o el Worker no responde, busca por palabras y lo dice bajo el número de resultados. "Programas parecidos" usa solo los archivos, sin el Worker.

En tu computadora, el Worker solo acepta la página en el puerto 5173.

Los datos se actualizan solos cada semana (ver "Actualización automática"). Son cinco archivos de la misma corrida: `programas.json`, `meta.json`, `vectores.json`, `vectores_programas.bin` y `vectores_actividades.bin`. No hay que cambiar código: la fecha que se muestra sale de `meta.json`.

## Actualización automática

Cada lunes a las 7:17 (hora de la Ciudad de México), GitHub Actions corre `.github/workflows/actualizar-programas.yml`:

1. Descarga los programas de SIASSyPP con `recoleccion/programas/recolectar.py`, con una pausa de al menos 1 segundo entre páginas.
2. Calcula con `vectores.py` solo los vectores de los programas cuyo texto cambió. Los demás se reutilizan.
3. Revisa los datos con `publicar.py revisar`: al menos 500 programas, no 20 % menos que los publicados, no más de 5 % sin datos obligatorios, vectores que correspondan a cada programa y a sus actividades, y ningún correo, teléfono ni número de cuenta.
4. Si todo está bien y algo cambió, copia los cinco archivos a `public/programas/` y hace un commit en `main`, por ejemplo: "Programas de SIASSyPP al 2027-01-04 (+3 nuevos, −1 retirados)". Si nada cambió, no hace commit.

Cuando hace ese commit, llama a `.github/workflows/publicar-pagina.yml`, que construye la página con `npm run build` y la publica en GitHub Pages. Ese mismo workflow publica la página con cada push a `main`. Para que funcione, en **Settings > Pages**, en **Source**, debe estar elegido **GitHub Actions**.

Si algo falla, no toca los datos publicados y abre un issue llamado "Falló la actualización de programas", con el paso y el motivo. Si el issue ya está abierto, le agrega un comentario. Cuando vuelve a funcionar, lo cierra solo. Las páginas descargadas, que traen contactos de los responsables, se borran al terminar y nunca se suben.

### Poner los secretos (una sola vez)

1. En GitHub, abre el repositorio y entra a **Settings**.
2. En el menú de la izquierda, elige **Secrets and variables > Actions**.
3. Presiona **New repository secret**. En **Name** escribe `SIASSYPP_CUENTA`, en **Secret** tu número de cuenta y presiona **Add secret**.
4. Repite con `CLOUDFLARE_ACCOUNT_ID` y `CLOUDFLARE_API_TOKEN`. Se obtienen en [dash.cloudflare.com](https://dash.cloudflare.com), en **Workers AI > Use REST API**.

GitHub no vuelve a mostrar un secreto: para cambiarlo, ábrelo con el lápiz y escribe el nuevo. Nunca los escribas en un archivo del repositorio ni en un issue.

### Correrlo a mano y saber si falló

1. Entra a la pestaña **Actions** y elige **Actualizar programas**.
2. Presiona **Run workflow**. Marca **Solo probar conexión** para revisar el número de cuenta y Cloudflare sin cambiar los datos. Déjala sin marcar para una actualización completa.
3. Una palomita verde significa que funcionó; una X roja, que falló. Al abrir la corrida ves cada paso.

Si falla, aparece un issue en la pestaña **Issues** y GitHub te avisa por correo. Vuelve a correrlo a mano cuando lo arregles.

### Si SIASSyPP cambia o rechaza a GitHub

- **"No hubo conexión", "tardó demasiado" o códigos 403 o 429 en Recolectar programas:** puede ser una falla pasajera o que SIASSyPP bloquee las conexiones de GitHub. Si se repite dos semanas, corre la actualización desde tu computadora (abajo) y sube los cinco archivos con un commit. No intentes saltarte el bloqueo.
- **"Más del 5 % sin datos", "llegó vacío" o un error inesperado:** probablemente SIASSyPP cambió su diseño. Hay que ajustar la lectura en `recoleccion/programas/recolectar.py`. El README de `recoleccion/` explica cómo probar el cambio.
- **Menos de 500 o 20 % menos programas:** revisa en la página oficial si de verdad hay menos. Si es así, actualiza a mano desde tu computadora.
- **Error en Calcular vectores:** revisa el token de Cloudflare o si se acabó el uso gratuito del día.

Para actualizar desde tu computadora, en `recoleccion/` (necesita tu `.env`):

```
python programas/publicar.py preparar
python programas/recolectar.py
python programas/vectores.py
python programas/publicar.py revisar
```

### Si alguien más hereda el proyecto

Necesita su propio número de cuenta de la UNAM y su propia cuenta de Cloudflare, con sus propios secretos en GitHub. No compartas los tuyos. GitHub apaga los workflows programados después de 60 días sin actividad en un repositorio público. Por eso, si pasan 45 días sin commits, el workflow abre un issue para recordarlo.

Los programas guardados viven en el navegador de cada alumno, aparte de sus horarios.

## Analíticas
- No se envía nada hasta que el alumno acepta. Fuera de `aldriichflores-prog.github.io` los envíos son simulados. Para verlos, agrega `?envios` a la dirección (`http://localhost:5173/?envios`) y entra a un modo.
- Cada sesión registra el evento `app_start` con `version: "react-2"`, para separar estos datos de los anteriores.
- Diferencias con los datos anteriores: solo hay quienes aceptaron; el tiempo de generación está corregido; las actividades extra van sin nombre; las copias automáticas y de salida solo se guardan si el alumno movió algo en esa visita.

- `remove_course` ahora también cuenta las materias eliminadas desde la ventana de detalle.
- Las actividades extra ya no se cuentan como materias. Antes, al confirmar o transferir desde el modo automático, su nombre se enviaba dentro de la lista de materias y en las estadísticas de profesores.
- `export_schedule` ahora incluye las descargas del modo automático (`mode: "auto"`); antes no se registraban.
- `change_mode` con `resultados` ahora también se registra en celular.
- Cada copia del horario incluye las actividades extra, que ahora son compartidas.
- Ya no existe el evento `use_tool` con `recolor`.

## Diferencias con la versión anterior

- La portada es nueva e incluye la elección de modo, que antes era otra página.
- Las actividades extra son las mismas en los dos modos. "Vaciar mi horario" también las quita, y se puede deshacer.
- Pasar una opción a manual ya no pide confirmación: se puede deshacer.
- Los colores ya no incluyen rojo, que solo significa traslape. Los horarios guardados con la paleta anterior se recolorean solos.
- En semestre adicional la meta es de 31 a 41 créditos, como dice su aviso (antes la barra usaba 37 a 41).
- PDF y PNG salen de una hoja aparte, igual en celular y computadora.
- La encuesta está en la pantalla final y se responde una vez por horario.
- Se quitaron: reasignar colores, elegir qué mostrar en cada bloque y ordenar la lista (va por día y hora).
