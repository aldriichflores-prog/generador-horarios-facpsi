"""Calcula los vectores de los programas, para que SADA busque por significado.

Uso:
    python programas/vectores.py            calcula lo que cambió y lo guarda en salida/
    python programas/vectores.py --todo     vuelve a calcular todos los programas
    python programas/vectores.py --prueba   manda solo 2 textos para revisar la conexión

Para no gastar de más, reutiliza los vectores de la corrida anterior (los que ya están en
salida/) de cada programa cuyo texto no cambió. Lo sabe por la huella guardada en vectores.json.
"""

import argparse
import hashlib
import json
import os
import re
import sys
import time
from datetime import date
from pathlib import Path

import numpy as np
import requests

from limpiar import SIGLAS

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "salida"

MODELO = "@cf/baai/bge-m3"
URL_MODELO = "https://api.cloudflare.com/client/v4/accounts/{cuenta}/ai/run/" + MODELO
DIMENSIONES = 1024
BYTES_BITS = DIMENSIONES // 8  # una actividad en bits
LARGO_HUELLA = 16  # primeros caracteres del sha256: bastan para notar un cambio
LOTE_PROGRAMAS = 20
LOTE_ACTIVIDADES = 100
TIEMPO_LIMITE = 60
ESPERAS = (2, 5, 15, 30)  # segundos antes de cada reintento


class ErrorVectores(Exception):
    """Problema explicable al usuario. Su mensaje nunca incluye la cuenta ni el token."""


class LoteGrande(Exception):
    """Cloudflare no aceptó el lote: quizá quepa en partes."""


# --- Acceso -------------------------------------------------------------------


def leer_acceso():
    """Toma la cuenta y el token de Cloudflare de las variables de entorno o de .env."""
    nombres = ("CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN")
    valores = {nombre: os.environ.get(nombre, "").strip() for nombre in nombres}
    archivo = RAIZ / ".env"
    if not all(valores.values()) and archivo.exists():
        for linea in archivo.read_text(encoding="utf-8-sig", errors="replace").splitlines():
            clave, _, valor = linea.partition("=")
            clave = clave.strip()
            if clave in valores and not valores[clave]:
                valores[clave] = valor.strip().strip("\"'")
    faltan = [nombre for nombre in nombres if not valores[nombre]]
    if faltan and os.environ.get("GITHUB_ACTIONS"):
        raise ErrorVectores(
            f"Falta el secreto {' y '.join(faltan)} en GitHub "
            "(Settings > Secrets and variables > Actions)."
        )
    if faltan:
        raise ErrorVectores(
            f"Falta {' y '.join(faltan)}. Abre el archivo .env con el Bloc de notas, escribe "
            "cada dato después de su signo = y guarda. El README explica de dónde se sacan."
        )
    if not re.fullmatch(r"[0-9a-fA-F]{32}", valores["CLOUDFLARE_ACCOUNT_ID"]):
        raise ErrorVectores("CLOUDFLARE_ACCOUNT_ID debe tener 32 letras y números. Cópialo otra vez.")
    if not re.fullmatch(r"[\x21-\x7e]+", valores["CLOUDFLARE_API_TOKEN"]):
        raise ErrorVectores("CLOUDFLARE_API_TOKEN tiene espacios o acentos. Cópialo otra vez.")
    return valores["CLOUDFLARE_ACCOUNT_ID"], valores["CLOUDFLARE_API_TOKEN"]


# --- Cloudflare ---------------------------------------------------------------


def abrir_sesion(token):
    sesion = requests.Session()
    sesion.headers["Authorization"] = f"Bearer {token}"
    return sesion


def pedir(sesion, url, textos):
    """Manda un lote, con reintentos, y devuelve una matriz de textos × 1024.

    Los errores de requests incluyen la dirección con la cuenta, por eso aquí
    solo se conserva una descripción propia del problema.
    """
    problema = ""
    for espera in (0, *ESPERAS):
        time.sleep(espera)
        try:
            respuesta = sesion.post(url, json={"text": textos}, timeout=TIEMPO_LIMITE)
        except requests.Timeout:
            problema = "Cloudflare tardó demasiado en responder"
            continue
        except requests.RequestException:
            problema = "no hubo conexión con Cloudflare"
            continue
        codigo = respuesta.status_code
        if codigo == 200:
            return leer_respuesta(respuesta, len(textos))
        if codigo in (401, 403):
            raise ErrorVectores(
                "Cloudflare no aceptó el token. Revisa que esté completo y que tenga permiso "
                "de Workers AI."
            )
        if codigo == 404:
            raise ErrorVectores("Cloudflare no encontró la cuenta. Revisa CLOUDFLARE_ACCOUNT_ID.")
        if codigo in (400, 413):
            raise LoteGrande(f"Cloudflare no aceptó el texto (código {codigo})")
        problema = f"Cloudflare respondió con el código {codigo}"
        if codigo == 429:
            problema += "; quizá se acabó el uso gratuito de hoy, intenta mañana"
        elif codigo != 408 and codigo < 500:
            break  # no se arregla reintentando
    raise ErrorVectores(f"{problema[0].upper()}{problema[1:]}.")


def leer_respuesta(respuesta, esperados):
    try:
        matriz = np.array(respuesta.json()["result"]["data"], dtype=np.float32)
    except (ValueError, KeyError, TypeError):
        raise ErrorVectores("Cloudflare respondió con un formato inesperado.") from None
    if matriz.shape != (esperados, DIMENSIONES):
        raise ErrorVectores(
            f"Cloudflare devolvió {matriz.shape} y se esperaba {(esperados, DIMENSIONES)}."
        )
    return matriz


def pedir_por_partes(sesion, url, textos):
    """Si el lote es muy grande, lo parte a la mitad las veces que haga falta."""
    try:
        return pedir(sesion, url, textos)
    except LoteGrande as error:
        if len(textos) == 1:
            raise ErrorVectores(f"{error}. Empieza con: {textos[0][:60]!r}") from None
    mitad = len(textos) // 2
    return np.vstack(
        [
            pedir_por_partes(sesion, url, textos[:mitad]),
            pedir_por_partes(sesion, url, textos[mitad:]),
        ]
    )


def calcular(sesion, url, textos, tamano, nombre):
    partes = []
    for inicio in range(0, len(textos), tamano):
        partes.append(pedir_por_partes(sesion, url, textos[inicio : inicio + tamano]))
        print(f"{nombre}: {min(inicio + tamano, len(textos))} de {len(textos)}", flush=True)
    return np.vstack(partes)


# --- Textos -------------------------------------------------------------------


def oracion_normal(texto):
    """Un texto todo en mayúsculas pasa a oraciones. Conserva las siglas conocidas."""
    if not texto.isupper():
        return texto
    minusculas = re.sub(
        r"\w+", lambda m: m.group() if m.group() in SIGLAS else m.group().lower(), texto
    )
    return re.sub(
        r"(^[^\w]*|[.?!]\s+)(\w)", lambda m: m.group(1) + m.group(2).upper(), minusculas
    )


def texto_programa(programa):
    partes = [programa["nombre"], programa["objetivo"], *programa["actividades"]]
    return ". ".join(oracion_normal(p).strip().rstrip(".") for p in partes if p.strip())


def actividades_de(programa):
    return [oracion_normal(a) for a in programa["actividades"]]


def huella(programa):
    """Resumen (sha256) de los textos que se convierten en vectores. Si no cambia, el vector tampoco."""
    textos = json.dumps([texto_programa(programa), actividades_de(programa)], ensure_ascii=False)
    return hashlib.sha256(textos.encode("utf-8")).hexdigest()[:LARGO_HUELLA]


def leer_programas():
    archivo = SALIDA / "programas.json"
    if not archivo.exists():
        raise ErrorVectores("Falta salida/programas.json. Corre primero programas/recolectar.py.")
    programas = json.loads(archivo.read_text(encoding="utf-8"))
    if not programas:
        raise ErrorVectores("salida/programas.json está vacío.")
    return programas


# --- Validación y guardado ----------------------------------------------------


def validar(matriz, esperados, nombre):
    if matriz.shape != (esperados, DIMENSIONES):
        raise ErrorVectores(f"{nombre}: se obtuvo {matriz.shape}, se esperaba {(esperados, DIMENSIONES)}.")
    if not np.isfinite(matriz).all():
        raise ErrorVectores(f"{nombre}: hay vectores con valores inválidos.")
    if not matriz.any(axis=1).all():
        raise ErrorVectores(f"{nombre}: hay vectores en cero.")


def a_int8(matriz):
    """Cada vector se escala con su propio máximo: ocupa de -127 a 127."""
    return np.round(matriz / np.abs(matriz).max(axis=1, keepdims=True) * 127).astype(np.int8)


def a_bits(matriz):
    """1 si el número es mayor que 0. El primero queda en el bit más alto de cada byte."""
    return np.packbits(matriz > 0, axis=1)


def guardar(archivos):
    """Escribe todo en temporales y solo entonces reemplaza los anteriores."""
    temporales = [(SALIDA / f"{nombre}.tmp", SALIDA / nombre) for nombre in archivos]
    try:
        for (temporal, _), contenido in zip(temporales, archivos.values()):
            temporal.write_bytes(contenido)
        for temporal, definitivo in temporales:
            os.replace(temporal, definitivo)
    except OSError:
        raise ErrorVectores("No se pudieron guardar los archivos en salida/.") from None
    finally:
        for temporal, _ in temporales:
            temporal.unlink(missing_ok=True)


def leer_anteriores():
    """{id: (huella, vector int8, vectores de bits)} de la corrida anterior.

    Si falta algo o no corresponde, devuelve {} y todo se calcula de nuevo.
    """
    try:
        indice = json.loads((SALIDA / "vectores.json").read_text(encoding="utf-8"))
        de_programas = (SALIDA / "vectores_programas.bin").read_bytes()
        de_actividades = (SALIDA / "vectores_actividades.bin").read_bytes()
        lista, huellas = indice["programas"], indice["huellas"]
        if indice["modelo"] != MODELO or indice["dimensiones"] != DIMENSIONES:
            return {}
        if len(huellas) != len(lista) or len(de_programas) != len(lista) * DIMENSIONES:
            return {}
        if len(de_actividades) != sum(cuantas for _, cuantas in lista) * BYTES_BITS:
            return {}
        programas = np.frombuffer(de_programas, np.int8).reshape(-1, DIMENSIONES)
        bits = np.frombuffer(de_actividades, np.uint8).reshape(-1, BYTES_BITS)
        anteriores, inicio = {}, 0
        for fila, ((id_programa, cuantas), huella_anterior) in enumerate(zip(lista, huellas)):
            anteriores[id_programa] = (huella_anterior, programas[fila], bits[inicio : inicio + cuantas])
            inicio += cuantas
        return anteriores
    except (OSError, ValueError, KeyError, TypeError):
        return {}


# --- Corrida ------------------------------------------------------------------


def probar(sesion, url):
    matriz = pedir_por_partes(sesion, url, ["Apoyo a adultos mayores", "Análisis de datos"])
    validar(matriz, 2, "Prueba")
    print("La conexión funciona. Ya puedes correr: python programas/vectores.py")


def calcular_nuevos(sesion, url, programas):
    """Pide a Cloudflare los vectores de estos programas. Devuelve {id: (int8, bits)}."""
    if not programas:
        return {}
    de_programas = calcular(
        sesion, url, [texto_programa(p) for p in programas], LOTE_PROGRAMAS, "Programas"
    )
    validar(de_programas, len(programas), "Programas")
    actividades = [a for p in programas for a in actividades_de(p)]
    de_actividades = np.zeros((0, DIMENSIONES), np.float32)
    if actividades:
        de_actividades = calcular(sesion, url, actividades, LOTE_ACTIVIDADES, "Actividades")
    validar(de_actividades, len(actividades), "Actividades")

    enteros, bits = a_int8(de_programas), a_bits(de_actividades)
    nuevos, inicio = {}, 0
    for programa, fila in zip(programas, enteros):
        cuantas = len(programa["actividades"])
        nuevos[programa["id"]] = (fila, bits[inicio : inicio + cuantas])
        inicio += cuantas
    return nuevos


def generar(sesion, url, todo):
    programas = leer_programas()
    huellas = [huella(p) for p in programas]
    anteriores = {} if todo else leer_anteriores()
    cambiaron = [
        p for p, h in zip(programas, huellas) if anteriores.get(p["id"], ("",))[0] != h
    ]
    print(
        f"Programas sin cambios: {len(programas) - len(cambiaron)}. "
        f"Por calcular: {len(cambiaron)}.",
        flush=True,
    )
    nuevos = calcular_nuevos(sesion, url, cambiaron)
    vectores = [nuevos.get(p["id"]) or anteriores[p["id"]][1:] for p in programas]

    de_programas = np.vstack([fila for fila, _ in vectores])
    de_actividades = np.vstack([np.zeros((0, BYTES_BITS), np.uint8), *(b for _, b in vectores)])
    if not de_programas.any(axis=1).all():
        raise ErrorVectores("Programas: hay vectores en cero.")

    indice = {
        "modelo": MODELO,
        "dimensiones": DIMENSIONES,
        "fecha": date.today().isoformat(),
        "programas": [[p["id"], len(p["actividades"])] for p in programas],
        "huellas": huellas,
    }
    guardar(
        {
            "vectores_programas.bin": de_programas.astype(np.int8).tobytes(),
            "vectores_actividades.bin": de_actividades.astype(np.uint8).tobytes(),
            "vectores.json": json.dumps(indice, separators=(",", ":")).encode(),
        }
    )
    print(
        f"\nListo: vectores de {len(programas)} programas y {len(de_actividades)} actividades "
        f"en {SALIDA} ({len(cambiaron)} calculados, {len(programas) - len(cambiaron)} reutilizados)"
    )


def principal():
    opciones = argparse.ArgumentParser(description="Calcula los vectores de los programas.")
    opciones.add_argument(
        "--prueba", action="store_true", help="manda solo 2 textos y dice si la conexión funciona"
    )
    opciones.add_argument(
        "--todo", action="store_true", help="vuelve a calcular todos, aunque no hayan cambiado"
    )
    elegidas = opciones.parse_args()
    prueba = elegidas.prueba
    try:
        cuenta, token = leer_acceso()
        url = URL_MODELO.format(cuenta=cuenta)
        with abrir_sesion(token) as sesion:
            if prueba:
                probar(sesion, url)
            else:
                generar(sesion, url, elegidas.todo)
        return 0
    except ErrorVectores as error:
        print(f"\nERROR: {error}")
        if not prueba:
            print("Los archivos de vectores anteriores no cambiaron.")
    except KeyboardInterrupt:
        print("\nCancelado. Los archivos de vectores anteriores no cambiaron.")
    return 1


if __name__ == "__main__":
    sys.exit(principal())
