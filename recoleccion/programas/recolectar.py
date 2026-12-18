"""Descarga y lee los programas de SIASSyPP para la Facultad de Psicología.

Uso:
    python programas/recolectar.py                       corrida completa
    python programas/recolectar.py --ids 757863,757220   prueba con algunos programas
    python programas/recolectar.py --sin-descargar       relee lo guardado en crudo/
    python programas/recolectar.py --prueba              revisa la conexión y el número de cuenta
"""

import argparse
import json
import os
import re
import sys
import time
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit

import requests
from bs4 import BeautifulSoup, Comment, NavigableString, Tag

import limpiar

RAIZ = Path(__file__).resolve().parent.parent
CRUDO = RAIZ / "crudo"
SALIDA = RAIZ / "salida"
LISTADO = CRUDO / "listado.json"

URL_CONSULTA = "https://siassypp.unam.mx/consulta"
FILTROS = {"sistema_pertenece": "dgae", "facultad_id": "18", "carrera_id": "48"}
# Dirección del proyecto, para que SIASSyPP sepa quién consulta. En GitHub la pone el workflow.
DIRECCION = os.environ.get("SADA_DIRECCION", "").strip() or "https://aldriichflores-prog.github.io"
CABECERAS = {
    "User-Agent": f"SADA/1.0 (proyecto estudiantil, Facultad de Psicologia UNAM; +{DIRECCION})"
}

PAUSA = 1.0  # segundos, como mínimo, entre peticiones
TIEMPO_LIMITE = 20
ESPERAS = (2, 4, 8)  # segundos antes de cada reintento


class ErrorRecoleccion(Exception):
    """Problema explicable al usuario. Su mensaje nunca incluye direcciones con parámetros."""


# --- Número de cuenta ---------------------------------------------------------


def leer_cuenta():
    """Toma el número de cuenta de la variable de entorno o del archivo .env."""
    cuenta = os.environ.get("SIASSYPP_CUENTA", "")
    archivo = RAIZ / ".env"
    if not cuenta.strip() and archivo.exists():
        texto = archivo.read_text(encoding="utf-8-sig", errors="replace")
        for linea in texto.splitlines():
            clave, _, valor = linea.partition("=")
            if clave.strip() == "SIASSYPP_CUENTA":
                cuenta = valor
    cuenta = cuenta.strip().strip("\"'")
    if not cuenta and os.environ.get("GITHUB_ACTIONS"):
        raise ErrorRecoleccion(
            "Falta el secreto SIASSYPP_CUENTA en GitHub (Settings > Secrets and variables > Actions)."
        )
    if not cuenta and archivo.exists():
        raise ErrorRecoleccion(
            "El archivo .env existe, pero no tiene guardado tu número de cuenta. Escríbelo "
            "después de SIASSYPP_CUENTA= y en el Bloc de notas elige Archivo > Guardar."
        )
    if not cuenta:
        raise ErrorRecoleccion(
            "Falta tu número de cuenta. Copia .env.ejemplo como .env y escríbelo "
            "después de SIASSYPP_CUENTA= (lo explica el README)."
        )
    if not cuenta.isdigit():
        raise ErrorRecoleccion("SIASSYPP_CUENTA debe tener solo números, sin guiones ni espacios.")
    return cuenta


# --- Descarga -----------------------------------------------------------------


def pedir(sesion, url, parametros=None):
    """Descarga una página con reintentos.

    Los errores de requests incluyen la URL con el número de cuenta, por eso
    aquí solo se conserva una descripción propia del problema.
    """
    problema = ""
    for espera in (0, *ESPERAS):
        time.sleep(espera + PAUSA)
        try:
            respuesta = sesion.get(
                url, params=parametros, headers=CABECERAS, timeout=TIEMPO_LIMITE
            )
        except requests.Timeout:
            problema = "la página tardó demasiado en responder"
            continue
        except requests.RequestException:
            problema = "no hubo conexión con la página"
            continue
        if respuesta.status_code == 200:
            return respuesta
        problema = f"la página respondió con el código {respuesta.status_code}"
        if respuesta.status_code != 429 and respuesta.status_code < 500:
            break  # un 404, por ejemplo, no se arregla reintentando
    raise ErrorRecoleccion(problema)


def explicar_vacio(respuesta, html, cuenta, tipo):
    """Guarda la página sin programas, con la cuenta oculta, y explica qué pasó."""
    CRUDO.mkdir(exist_ok=True)
    copia = CRUDO / "listado_vacio.html"
    copia.write_text(html.replace(cuenta, "[cuenta oculta]"), encoding="utf-8")
    if urlsplit(respuesta.url).path.rstrip("/") != urlsplit(URL_CONSULTA).path:
        motivo = (
            "SIASSyPP no aceptó la consulta y regresó a otra página. "
            "Lo más común es que el número de cuenta esté mal escrito o no lo reconozca."
        )
    else:
        motivo = "SIASSyPP aceptó la consulta, pero no se encontraron programas en la página."
    return f"El listado de tipo {tipo} llegó vacío. {motivo}\nLa respuesta quedó en {copia}"


def leer_pagina_listado(sesion, cuenta, tipo, pagina):
    """Devuelve (respuesta, html, ids) de una página del listado."""
    parametros = {**FILTROS, "numero_cuenta": cuenta, "tipo": tipo, "page": pagina}
    try:
        respuesta = pedir(sesion, URL_CONSULTA, parametros)
    except ErrorRecoleccion as error:
        raise ErrorRecoleccion(
            f"No se pudo leer la página {pagina} del listado ({tipo}): {error}."
        ) from None
    html = respuesta.content.decode("utf-8", errors="replace")
    # Busca la dirección en toda la página, esté en un enlace o en un botón.
    return respuesta, html, set(re.findall(r"consulta\\?/([0-9]+)", html))


def probar_conexion(cuenta):
    """Lee la primera página del listado sin guardar nada."""
    with requests.Session() as sesion:
        respuesta, html, ids = leer_pagina_listado(sesion, cuenta, "ss", 1)
    if not ids:
        raise ErrorRecoleccion(explicar_vacio(respuesta, html, cuenta, "ss"))
    print(f"La conexión con SIASSyPP funciona: la primera página tiene {len(ids)} programas.")


def descargar_listado(cuenta):
    """Devuelve {id: tipo} con todos los programas publicados."""
    encontrados = {}
    with requests.Session() as sesion:
        for tipo in ("ss", "pp"):
            pagina = 1
            while True:
                respuesta, html, ids = leer_pagina_listado(sesion, cuenta, tipo, pagina)
                nuevos = ids - encontrados.keys()
                if not nuevos:
                    break
                encontrados.update(dict.fromkeys(nuevos, tipo))
                print(f"Listado {tipo}, página {pagina}: {len(nuevos)} programas", flush=True)
                pagina += 1
            if tipo not in encontrados.values():
                raise ErrorRecoleccion(explicar_vacio(respuesta, html, cuenta, tipo))
    return encontrados


def descargar_programa(sesion, id_programa):
    """Guarda en crudo/ la página de un programa. No envía el número de cuenta."""
    html = pedir(sesion, f"{URL_CONSULTA}/{id_programa}").content
    if "<h4" not in html.decode("utf-8", errors="replace"):
        raise ErrorRecoleccion("la página no contiene los datos del programa")
    CRUDO.mkdir(exist_ok=True)
    (CRUDO / f"{id_programa}.html").write_bytes(html)


# --- Lectura ------------------------------------------------------------------


class Seccion:
    """Lo que hay entre un h4 y el siguiente, sin tocar las demás secciones."""

    def __init__(self, h4, raiz):
        self.titulo = limpiar.normalizar(h4.get_text())
        self.etiquetas = []
        self.textos = []
        propios = {id(nodo) for nodo in h4.descendants}
        for nodo in h4.next_elements:
            if id(nodo) in propios:
                continue
            if isinstance(nodo, Tag) and nodo.name == "h4":
                break
            if not any(padre is raiz for padre in nodo.parents):
                break
            if isinstance(nodo, Tag):
                self.etiquetas.append(nodo)
            elif isinstance(nodo, NavigableString) and not isinstance(nodo, Comment):
                self.textos.append(nodo)

    def filas(self):
        """Tabla como {encabezado: [valores]}; cada viñeta queda aparte."""
        datos = {}
        for fila in self.etiquetas:
            if fila.name == "tr":
                th, td = fila.find("th"), fila.find("td")
                if th and td:
                    datos[limpiar.normalizar(th.get_text())] = leer_celda(td)
        return datos

    def elegidas(self):
        """Opciones marcadas.

        La palomita actual la dibuja el CSS sobre la clase `input-seleccionado`,
        la misma de junio. También se acepta una palomita escrita en el HTML.
        """
        opciones = []
        for etiqueta in self.etiquetas:
            clases = etiqueta.get("class", [])
            if not any(clase.startswith("input-") for clase in clases):
                continue
            texto = etiqueta.get_text()
            palomita = re.search("[✓✔☑✅]", texto) or etiqueta.select_one(
                ".fa-check, .fa-circle-check, .fa-square-check"
            )
            if "input-seleccionado" in clases or palomita:
                opciones.append(re.sub("[✓✔☑✅]", "", texto))
        return opciones

    def texto_suelto(self):
        """Texto que está fuera de las tablas."""
        return " ".join(t for t in self.textos if t.find_parent("tr") is None)


def leer_celda(td):
    """Separa los elementos de una celda: uno por bloque o, si no hay, por renglón."""
    nombres = ["div", "li", "p"]
    bloques = [b for b in td.find_all(nombres) if not b.find(nombres)]
    if bloques:
        return [b.get_text() for b in bloques]
    if "texto-largo" in td.get("class", []):
        return [td.get_text(" ")]
    return "".join(
        "\n" if getattr(n, "name", None) == "br" else n
        for n in td.descendants
        if isinstance(n, NavigableString) or n.name == "br"
    ).splitlines()


def leer_apoyos(seccion):
    """Lista los apoyos. Algunos traen detalle (Económico) y otros solo el nombre (Asesoría)."""
    partes = seccion.elegidas()
    if not partes:
        for fila in seccion.etiquetas:
            if fila.name == "tr":
                for salto in fila.find_all("br"):
                    salto.replace_with(", ")
                celdas = [limpiar.limpiar_texto(c.get_text()) for c in fila.find_all(["th", "td"])]
                partes.append(": ".join(c for c in celdas if c))
        partes.append(seccion.texto_suelto())
    return partes


def leer_programa(html):
    """Extrae los datos de una página. Omite a propósito responsable y coordinador."""
    sopa = BeautifulSoup(html, "html.parser")
    raiz = sopa.select_one("#printable-area") or sopa
    secciones = [Seccion(h4, raiz) for h4 in raiz.select("h4")]

    def buscar(inicio, contiene=""):
        for seccion in secciones:
            if seccion.titulo.startswith(inicio) and contiene in seccion.titulo:
                return seccion
        return None

    def filas(*titulo):
        seccion = buscar(*titulo)
        return seccion.filas() if seccion else {}

    def elegidas(titulo):
        seccion = buscar(titulo)
        return seccion.elegidas() if seccion else []

    ubicacion = buscar("ubicacion geografica")
    apoyos = buscar("apoyos")
    return {
        "encabezado": " ".join(h3.get_text() for h3 in sopa.select("h3.titulo-secundario")),
        "dependencia": filas("informacion de la dependencia"),
        "general": filas("informacion general"),
        "psicologia": filas("informacion para", "psicolog"),
        "ubicacion": filas("ubicacion geografica"),
        "aviso_ubicacion": ubicacion.texto_suelto() if ubicacion else "",
        "poblacion": filas("poblacion beneficiada"),
        "modalidad": elegidas("modalidad"),
        "turno": elegidas("turno"),
        "dias": elegidas("asistencia"),
        "competencias": elegidas("competencias"),
        "apoyos": leer_apoyos(apoyos) if apoyos else [],
    }


# --- Corrida ------------------------------------------------------------------


def leer_opciones():
    opciones = argparse.ArgumentParser(description="Recolecta los programas de SIASSyPP.")
    opciones.add_argument("--ids", help="lee solo estos programas, separados por comas")
    opciones.add_argument(
        "--sin-descargar", action="store_true", help="reutiliza las páginas guardadas en crudo/"
    )
    opciones.add_argument(
        "--prueba", action="store_true", help="revisa la conexión y el número de cuenta"
    )
    elegidas = opciones.parse_args()
    if elegidas.ids is not None:
        elegidas.ids = list(dict.fromkeys(i.strip() for i in elegidas.ids.split(",") if i.strip()))
        if not elegidas.ids or not all(re.fullmatch(r"[0-9]+", i) for i in elegidas.ids):
            opciones.error("--ids espera números separados por comas, por ejemplo 757863,757220")
    return elegidas


def obtener_listado(opciones):
    """Devuelve ({id: tipo}, fecha de consulta) según el modo de corrida."""
    hoy = date.today().isoformat()
    if opciones.ids:
        return dict.fromkeys(opciones.ids), hoy
    if opciones.sin_descargar:
        if not LISTADO.exists():
            raise ErrorRecoleccion(
                "Aún no hay una corrida completa guardada en crudo/. "
                "Haz primero una corrida completa o usa --ids."
            )
        guardado = json.loads(LISTADO.read_text(encoding="utf-8"))
        return guardado["programas"], guardado["fecha"]
    return descargar_listado(leer_cuenta()), hoy


def recolectar(opciones):
    listado, fecha = obtener_listado(opciones)
    programas, fallidos = [], []

    # Sesión aparte de la del listado: tampoco comparte sus cookies.
    with requests.Session() as sesion:
        for numero, (id_programa, tipo) in enumerate(listado.items(), start=1):
            archivo = CRUDO / f"{id_programa}.html"
            try:
                if not opciones.sin_descargar:
                    descargar_programa(sesion, id_programa)
                elif not archivo.exists():
                    raise ErrorRecoleccion("no está guardado en crudo/")
                datos = leer_programa(archivo.read_text(encoding="utf-8", errors="replace"))
                programas.append(
                    limpiar.convertir(id_programa, datos, tipo, f"{URL_CONSULTA}/{id_programa}")
                )
            except ErrorRecoleccion as error:
                fallidos.append(id_programa)
                print(f"Programa {id_programa}: {error}", flush=True)
                if not opciones.ids:
                    archivo.unlink(missing_ok=True)  # no reutilizar una copia vieja
            if numero % 25 == 0 or numero == len(listado):
                print(f"Programas leídos: {numero} de {len(listado)}", flush=True)

    # Se guarda al final para que una corrida interrumpida no cuente como completa.
    if not opciones.ids and not opciones.sin_descargar:
        CRUDO.mkdir(exist_ok=True)
        limpiar.guardar_json(LISTADO, {"fecha": fecha, "programas": listado})

    programas.sort(key=lambda p: int(p["id"]))
    limpiar.imprimir_resumen(programas, fallidos)

    if opciones.ids:
        destino = SALIDA / "prueba.json"
        limpiar.guardar_json(destino, programas)
        print(f"\nPrueba guardada en {destino}. El resultado completo no cambió.")
        return 1 if fallidos else 0

    errores = limpiar.validar(programas, fallidos, SALIDA / "programas.json")
    if errores:
        print("\nERROR: no se reemplazó el resultado anterior porque:")
        for error in errores:
            print(f"  - {error}")
        return 1
    limpiar.guardar_resultado(SALIDA, programas, fecha, URL_CONSULTA)
    print(f"\nListo: {SALIDA / 'programas.json'} y meta.json")
    return 0


def principal():
    try:
        opciones = leer_opciones()
        if opciones.prueba:
            probar_conexion(leer_cuenta())
            return 0
        return recolectar(opciones)
    except ErrorRecoleccion as error:
        print(f"\nERROR: {error}")
    except KeyboardInterrupt:
        print("\nCorrida cancelada. El resultado anterior no cambió.")
    return 1


if __name__ == "__main__":
    sys.exit(principal())
