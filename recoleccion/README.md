# Recolector de programas de SADA

Descarga los programas de servicio social (ss) y prácticas profesionales (pp) de la Facultad
de Psicología publicados en [SIASSyPP](https://siassypp.unam.mx/consulta) y los guarda en un
archivo ordenado.

Vive dentro del repositorio de SADA. Cada semana lo corre GitHub Actions (ver "Actualización
automática" en el README principal). Esto explica cómo correrlo en tu computadora.

## Instalar (una sola vez)

Necesitas Python 3.10 o más nuevo. Abre PowerShell y entra a esta carpeta:

```powershell
cd C:\Users\aldri\Downloads\sada-rediseno\sada-automatico\recoleccion
```

Instala lo necesario:

```powershell
python -m pip install -r requirements.txt
```

Crea tu archivo `.env` y ábrelo:

```powershell
Copy-Item .env.ejemplo .env
```

```powershell
notepad .env
```

Escribe tu número de cuenta después de `SIASSYPP_CUENTA=`, sin espacios, y guarda. Ese archivo
es solo tuyo: no lo compartas ni lo subas a internet.

## Correr

Revisa la conexión y tu número de cuenta (lee solo la primera página del listado):

```powershell
python programas/recolectar.py --prueba
```

Prueba rápida con dos programas (no necesita número de cuenta):

```powershell
python programas/recolectar.py --ids 757863,757220
```

Corrida completa (tarda varios minutos; para cancelarla usa Ctrl + C):

```powershell
python programas/recolectar.py
```

Volver a leer las páginas de la última corrida completa, sin descargarlas:

```powershell
python programas/recolectar.py --sin-descargar
```

## Vectores para buscar por significado

`programas/vectores.py` convierte cada programa y cada actividad en números con el modelo
`@cf/baai/bge-m3` de Cloudflare Workers AI. Así SADA encuentra programas parecidos aunque no usen
las mismas palabras. Necesita dos datos de tu cuenta de Cloudflare:

1. Entra a [dash.cloudflare.com](https://dash.cloudflare.com), abre **Workers AI** y elige
   **Use REST API**.
2. Ahí copia el **Account ID** y crea un token con **Create a Workers AI API Token**.
3. Abre tu `.env` con `notepad .env` y escribe estos dos renglones, cada uno con su dato después
   del signo `=`. No borres lo que ya tengas.

```
CLOUDFLARE_ACCOUNT_ID=
CLOUDFLARE_API_TOKEN=
```

El token es como una contraseña: no lo compartas ni lo pegues en un chat.

Revisa la conexión (manda solo 2 textos):

```powershell
python programas/vectores.py --prueba
```

Calcula los vectores:

```powershell
python programas/vectores.py
```

Solo calcula los programas cuyo texto cambió desde la corrida anterior. Lo sabe por la huella
(los primeros 16 caracteres de un sha256 del texto) que guarda en `vectores.json`. Para calcular
todos de nuevo, agrega `--todo`.

## Pasar los datos a la página

```powershell
python programas/publicar.py preparar
python programas/recolectar.py
python programas/vectores.py
python programas/publicar.py revisar
```

`preparar` copia a `salida/` los datos publicados, para comparar con ellos y reutilizar sus
vectores. `revisar` valida todo y, si algo cambió, copia los cinco archivos a `public/programas/`.

## Qué genera

| Archivo | Contenido |
| --- | --- |
| `salida/programas.json` | Todos los programas. Solo lo cambia una corrida completa válida. |
| `salida/meta.json` | Fecha de consulta, totales, año y fuente. |
| `salida/prueba.json` | Resultado de la última prueba con `--ids`. |
| `salida/vectores_programas.bin` | Un vector por programa: 1024 números int8. |
| `salida/vectores_actividades.bin` | Un vector por actividad: 1024 bits, 128 bytes. |
| `salida/vectores.json` | Modelo, fecha, orden de los programas en los `.bin` y la huella de cada uno. |
| `crudo/` | Copia de las páginas. Trae datos de contacto de responsables: no la compartas. |

## Si algo falla

Si la corrida termina con `ERROR`, el resultado anterior se conserva.

- **Falta tu número de cuenta:** revisa que el archivo se llame `.env` (no `.env.txt`).
- **El listado llegó vacío:** el mensaje dice si SIASSyPP rechazó la consulta. Prueba el mismo
  número en la página oficial. La respuesta queda en `crudo/listado_vacio.html`.
- **No hubo conexión o tardó demasiado:** espera unos minutos y vuelve a correrlo.
- **Menos de 500 programas o 20 % menos que antes:** puede ser una falla de la página. Si
  confirmas que de verdad hay menos, mueve `salida/programas.json` a otra carpeta para quitar la
  comparación. El mínimo está en `MINIMO_PROGRAMAS`, en `programas/limpiar.py`.
- **Más del 5 % sin datos:** quizá SIASSyPP cambió su diseño y hay que ajustar la lectura en
  `programas/recolectar.py`. Con `--sin-descargar` puedes probar el ajuste.
- **Unas siglas salieron como palabra normal:** agrégalas a `SIGLAS`, en `programas/limpiar.py`.
- **`vectores.py` dice que Cloudflare no aceptó el token:** revisa que lo copiaste completo y que
  tiene permiso de Workers AI.
