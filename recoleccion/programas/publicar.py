"""Une la recolección con la página: la usa el workflow de GitHub, y también se puede correr a mano.

Uso:
    python programas/publicar.py preparar       copia los datos publicados a salida/
    python programas/publicar.py revisar        valida salida/ y, si cambió, la copia a public/programas/
    python programas/publicar.py motivo ARCHIVO explica una falla a partir de un registro, sin datos privados

`preparar` sirve para que recolectar.py compare con lo publicado y vectores.py reutilice los
vectores de los programas que no cambiaron.
"""

import json
import os
import re
import shutil
import sys
from collections import Counter
from pathlib import Path

import numpy as np

import limpiar
import vectores

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "salida"
PUBLICADOS = RAIZ.parent / "public" / "programas"
ARCHIVOS = (
    "programas.json",
    "meta.json",
    "vectores.json",
    "vectores_programas.bin",
    "vectores_actividades.bin",
)
SECRETOS = ("SIASSYPP_CUENTA", "CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN")

CORREO = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
# Números de 8 a 13 cifras, con o sin espacios, guiones, puntos o paréntesis.
POSIBLE_TELEFONO = re.compile(r"(?<![\w/])\+?\(?\d[\d ().-]{6,}\d(?![\w/])")
# No son teléfonos: periodos como 2025-2026 ni fechas como 2026-12-17.
NO_TELEFONO = re.compile(r"(19|20)\d\d\s*-\s*(19|20)\d\d|(19|20)\d\d-\d\d-\d\d")


class ErrorPublicar(Exception):
    """Problema explicable. Nunca incluye los datos que lo causaron."""


def leer_json(archivo):
    try:
        return json.loads(archivo.read_text(encoding="utf-8"))
    except FileNotFoundError:
        raise ErrorPublicar(f"Falta {archivo.name} en {archivo.parent.name}/.") from None
    except ValueError:
        raise ErrorPublicar(f"{archivo.name} está dañado.") from None


# --- preparar -----------------------------------------------------------------


def preparar():
    SALIDA.mkdir(exist_ok=True)
    copiados = []
    for nombre in ARCHIVOS:
        if nombre != "meta.json" and (PUBLICADOS / nombre).exists():
            shutil.copyfile(PUBLICADOS / nombre, SALIDA / nombre)
            copiados.append(nombre)
    print(f"Datos publicados copiados a salida/: {', '.join(copiados) or 'ninguno'}")


# --- revisar ------------------------------------------------------------------


def textos(valor, campo=""):
    """Todos los textos de un JSON, con el nombre de su campo."""
    if isinstance(valor, str):
        yield campo, valor
    elif isinstance(valor, dict):
        for clave, dentro in valor.items():
            yield from textos(dentro, clave)
    elif isinstance(valor, list):
        for dentro in valor:
            yield from textos(dentro, campo)


def es_telefono(coincidencia):
    texto = coincidencia.group()
    return 8 <= len(re.sub(r"\D", "", texto)) <= 13 and not NO_TELEFONO.fullmatch(texto)


def buscar_privados(archivos):
    """Cuenta correos, teléfonos y el número de cuenta. Solo dice en qué campos, nunca cuáles."""
    cuenta = os.environ.get("SIASSYPP_CUENTA", "").strip()
    hallados = Counter()
    campos = {}
    for nombre, datos in archivos.items():
        for campo, texto in textos(datos):
            if campo == "url":
                continue
            tipos = []
            if CORREO.search(texto):
                tipos.append("correos")
            if any(es_telefono(m) for m in POSIBLE_TELEFONO.finditer(texto)):
                tipos.append("teléfonos")
            if cuenta and cuenta in texto:
                tipos.append("el número de cuenta")
            for tipo in tipos:
                hallados[tipo] += 1
                campos.setdefault(tipo, set()).add(f"{nombre}: {campo or 'lista'}")
    return [
        f"Se encontraron {veces} {'texto' if veces == 1 else 'textos'} con {tipo} (en {', '.join(sorted(campos[tipo]))})."
        for tipo, veces in hallados.items()
    ]


def revisar_programas(programas, meta, publicados):
    errores = []
    total = len(programas)
    if total < limpiar.MINIMO_PROGRAMAS:
        errores.append(f"Hay {total} programas; se esperaban al menos {limpiar.MINIMO_PROGRAMAS}.")
    if publicados and total * 100 <= len(publicados) * 80:
        errores.append(f"Hay {total} programas, 20 % o más menos que los publicados ({len(publicados)}).")
    incompletos = sum(bool(limpiar.faltantes(p, limpiar.CAMPOS_OBLIGATORIOS)) for p in programas)
    if incompletos * 100 > total * 5:
        errores.append(
            f"{incompletos} programas (más del 5 %) no tienen nombre, objetivo, modalidad o turno."
        )
    if len({p["id"] for p in programas}) != total:
        errores.append("Hay ids de programa repetidos.")
    if meta.get("total") != total:
        errores.append("meta.json no corresponde a programas.json.")
    return errores


def revisar_vectores(programas, indice):
    """Que cada vector sea del programa y del número de actividades que le tocan."""
    if indice.get("modelo") != vectores.MODELO or indice.get("dimensiones") != vectores.DIMENSIONES:
        return ["vectores.json no es del modelo esperado."]
    errores = []
    if indice.get("programas") != [[p["id"], len(p["actividades"])] for p in programas]:
        errores.append("vectores.json no tiene los mismos programas, o las mismas actividades, que programas.json.")
    if indice.get("huellas") != [vectores.huella(p) for p in programas]:
        errores.append("Hay vectores calculados con un texto distinto al de programas.json.")
    de_programas = (SALIDA / "vectores_programas.bin").read_bytes()
    de_actividades = (SALIDA / "vectores_actividades.bin").read_bytes()
    actividades = sum(len(p["actividades"]) for p in programas)
    if len(de_programas) != len(programas) * vectores.DIMENSIONES:
        errores.append("vectores_programas.bin no tiene un vector por programa.")
    elif not np.frombuffer(de_programas, np.int8).reshape(-1, vectores.DIMENSIONES).any(axis=1).all():
        errores.append("vectores_programas.bin tiene vectores en cero.")
    if len(de_actividades) != actividades * vectores.BYTES_BITS:
        errores.append("vectores_actividades.bin no tiene un vector por actividad.")
    return errores


def sin_cambios(programas, indice):
    """True si lo publicado ya es igual. La fecha de consulta sola no cuenta como cambio."""
    try:
        anterior = json.loads((PUBLICADOS / "vectores.json").read_text(encoding="utf-8"))
        return (
            json.loads((PUBLICADOS / "programas.json").read_text(encoding="utf-8")) == programas
            and {**anterior, "fecha": ""} == {**indice, "fecha": ""}
            and all(
                (PUBLICADOS / n).read_bytes() == (SALIDA / n).read_bytes()
                for n in ("vectores_programas.bin", "vectores_actividades.bin")
            )
        )
    except (OSError, ValueError):
        return False


def copiar_a_la_pagina():
    """Copia los cinco archivos. Primero todos a temporales, para no dejar una mezcla."""
    PUBLICADOS.mkdir(parents=True, exist_ok=True)
    temporales = [(PUBLICADOS / f"{n}.tmp", PUBLICADOS / n, SALIDA / n) for n in ARCHIVOS]
    try:
        for temporal, _, origen in temporales:
            shutil.copyfile(origen, temporal)
        for temporal, destino, _ in temporales:
            os.replace(temporal, destino)
    finally:
        for temporal, _, _ in temporales:
            temporal.unlink(missing_ok=True)


def avisar_a_github(**valores):
    """Deja los resultados para los siguientes pasos del workflow."""
    archivo = os.environ.get("GITHUB_OUTPUT")
    if archivo:
        with open(archivo, "a", encoding="utf-8") as salida:
            for clave, valor in valores.items():
                salida.write(f"{clave}={valor}\n")


def revisar():
    programas = leer_json(SALIDA / "programas.json")
    meta = leer_json(SALIDA / "meta.json")
    indice = leer_json(SALIDA / "vectores.json")
    archivo_publicado = PUBLICADOS / "programas.json"
    publicados = leer_json(archivo_publicado) if archivo_publicado.exists() else []

    errores = revisar_programas(programas, meta, publicados)
    if not errores:  # con programas mal formados, revisar los vectores no tiene sentido
        errores += revisar_vectores(programas, indice)
    errores += buscar_privados({"programas.json": programas, "meta.json": meta, "vectores.json": indice})
    if errores:
        raise ErrorPublicar("Los datos nuevos no pasaron la revisión:\n" + "\n".join(f"  - {e}" for e in errores))

    if sin_cambios(programas, indice):
        print("Los datos son iguales a los publicados: no hay nada que copiar.")
        avisar_a_github(cambio="no")
        return

    antes = {p["id"] for p in publicados}
    ahora = {p["id"] for p in programas}
    mensaje = (
        f"Programas de SIASSyPP al {meta['fechaConsulta']} "
        f"(+{len(ahora - antes)} nuevos, \u2212{len(antes - ahora)} retirados)"
    )
    copiar_a_la_pagina()
    print(f"Datos copiados a public/programas/. {mensaje}")
    avisar_a_github(cambio="si", mensaje=mensaje)


# --- motivo -------------------------------------------------------------------


def motivo(archivo):
    """Las líneas de ERROR de un registro, con los secretos, correos y teléfonos tapados."""
    try:
        lineas = Path(archivo).read_text(encoding="utf-8", errors="replace").splitlines()
    except OSError:
        lineas = []
    inicio = next((i for i, linea in enumerate(lineas) if linea.startswith("ERROR")), None)
    if inicio is not None:
        elegidas = lineas[inicio : inicio + 20]
    elif any(linea.startswith("Traceback") for linea in lineas):
        # Solo el tipo de error: el resto del mensaje podría traer datos.
        ultima = [linea for linea in lineas if linea.strip()][-1]
        tipo = ultima.split(":")[0].strip()[:80]
        elegidas = [
            f"El programa se detuvo con un error inesperado ({tipo}). "
            "Puede que SIASSyPP haya cambiado su diseño."
        ]
    else:
        elegidas = ["El registro no explica el motivo. Ábrelo desde el enlace de la corrida."]

    texto = "\n".join(elegidas)[:3000]
    for nombre in SECRETOS:
        valor = os.environ.get(nombre, "").strip()
        if valor:
            texto = texto.replace(valor, "[oculto]")
    texto = CORREO.sub("[correo oculto]", texto)
    texto = POSIBLE_TELEFONO.sub(
        lambda m: "[número oculto]" if es_telefono(m) else m.group(), texto
    )
    print(texto)


def principal():
    ordenes = {"preparar": preparar, "revisar": revisar}
    if len(sys.argv) == 3 and sys.argv[1] == "motivo":
        motivo(sys.argv[2])
        return 0
    if len(sys.argv) != 2 or sys.argv[1] not in ordenes:
        print(__doc__)
        return 2
    try:
        ordenes[sys.argv[1]]()
        return 0
    except ErrorPublicar as error:
        print(f"\nERROR: {error}")
        print("Los datos publicados no cambiaron.")
    except vectores.ErrorVectores as error:
        print(f"\nERROR: {error}")
    return 1


if __name__ == "__main__":
    sys.exit(principal())
