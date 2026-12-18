"""Convierte lo leído al formato final, lo valida y lo guarda.

No se ejecuta solo: lo usa recolectar.py.
"""

import json
import os
import re
import unicodedata
from collections import Counter

MINIMO_PROGRAMAS = 500
CAMPOS_OBLIGATORIOS = ("nombre", "objetivo", "modalidad", "turno")
CAMPOS_REVISADOS = CAMPOS_OBLIGATORIOS + (
    "tipo", "clave", "anio", "institucion", "dependencia", "eje",
    "actividades", "disponibles", "ocupados", "dias",
)

# Siglas que se conservan en mayúsculas. Si falta alguna, agrégala aquí.
SIGLAS = set(
    """
    UNAM IMSS ISSSTE DIF CDMX SEP INER DGOAE
    AC ABC BANCOMEXT CAPI CENACE CENDI CONAFE CONAPRED CTR DEC DEP DF DGENAM ENAH FES
    FMVZUNAM FONATUR FUNAET IAP ICAT INSUS IPM IPN PADF PAOT PEMEX PROCINECDMX SIPINNA XEIPN
    CENAGAS COVID CV FCA IA INBAL INEA INROADS RRHH SA SAS STUNAM SUAYED
    """.split()
)
MINUSCULAS = set(
    """
    a al ante como con contra de del desde e el en entre hacia hasta la las lo los o para por
    que sin sobre su sus te u un una y
    """.split()
)
VINETAS = "•·●▪◦‣*-–—"


# --- Textos -------------------------------------------------------------------


def normalizar(texto):
    """Minúsculas, sin acentos ni espacios de más, para comparar títulos."""
    sin_acentos = unicodedata.normalize("NFD", texto)
    sin_acentos = "".join(c for c in sin_acentos if not unicodedata.combining(c))
    return " ".join(sin_acentos.lower().split())


def limpiar_texto(texto):
    """Colapsa espacios y quita viñetas y comas sobrantes en los extremos."""
    texto = " ".join((texto or "").split())
    return texto.lstrip(VINETAS + ",; ").rstrip("•,; ")


def lista(valores):
    """Limpia cada elemento, separa los que traen varias viñetas y quita vacíos y repetidos."""
    partes = [limpiar_texto(p) for valor in valores for p in valor.split("•")]
    return list(dict.fromkeys(p for p in partes if p))


def mayuscula_inicial(texto):
    """Pasa a mayúscula inicial solo los textos escritos por completo en mayúsculas."""
    if not texto.isupper():
        return texto

    def cambiar(coincidencia):
        palabra = coincidencia.group()
        if "." in palabra or palabra in SIGLAS:  # A.C., S.A., UNAM
            return palabra
        if len(palabra) > 1 and re.fullmatch(r"X{0,3}(IX|IV|V?I{0,3})", palabra):  # siglo XXI
            return palabra
        antes = texto[: coincidencia.start()].rstrip()
        inicia = not antes or antes[-1] in ':"“'
        if palabra.lower() in MINUSCULAS and not inicia:
            return palabra.lower()
        return palabra[0] + palabra[1:].lower()

    return re.sub(r"(?:\b[^\W\d_]\.)+(?:[^\W\d_]\b)?|[^\W\d_][\w@]*", cambiar, texto)


def entero(texto):
    return int(texto) if re.fullmatch(r"[0-9]+", texto) else None


# --- Formato final ------------------------------------------------------------


def detectar_tipo(clave, encabezado, tipo_listado):
    """Lo dice la clave (SS-… o PP-…); si no, el encabezado o el listado."""
    inicio = clave[:3].upper()
    if inicio in ("SS-", "PP-"):
        return inicio[:2].lower()
    encabezado = normalizar(encabezado)
    if "servicio social" in encabezado:
        return "ss"
    if "practicas profesionales" in encabezado:
        return "pp"
    return tipo_listado


def convertir(id_programa, datos, tipo_listado, url):
    """Arma un programa con el formato final."""

    def valores(seccion, campo):
        return lista(datos[seccion].get(campo, []))

    def texto(seccion, campo):
        return limpiar_texto(" ".join(datos[seccion].get(campo, [])).replace("•", " "))

    vulnerable = normalizar(texto("poblacion", "¿atiende a poblacion vulnerada?"))
    aviso = normalizar(datos["aviso_ubicacion"])
    clave = texto("general", "clave")
    return {
        "id": id_programa,
        "tipo": detectar_tipo(clave, datos["encabezado"], tipo_listado),
        "clave": clave,
        "anio": entero(texto("general", "ano")),
        "nombre": mayuscula_inicial(texto("general", "programa")),
        "institucion": mayuscula_inicial(texto("dependencia", "institucion")),
        "dependencia": mayuscula_inicial(texto("dependencia", "dependencia")),
        "eje": texto("general", "eje de accion"),
        "area": texto("general", "area"),
        "objetivo": texto("general", "objetivo"),
        "actividades": valores("psicologia", "lista de actividades"),
        "disponibles": entero(texto("psicologia", "lugares disponibles")),
        "ocupados": entero(texto("psicologia", "lugares ocupados")),
        "modalidad": lista(datos["modalidad"]),
        "turno": lista(datos["turno"]),
        "dias": lista(datos["dias"]),
        "apoyos": "; ".join(lista(datos["apoyos"])),
        "poblacion": {
            "edades": valores("poblacion", "por edad"),
            "vulnerable": {"si": True, "no": False}.get(vulnerable),
        },
        "competencias": lista(datos["competencias"]),
        "lugar": {
            "entidad": texto("ubicacion", "entidad federativa"),
            "municipio": texto("ubicacion", "delegacion / municipio"),
            "colonia": texto("ubicacion", "colonia / localidad"),
            "tipo": valores("ubicacion", "ubicacion del prestador"),
            "enUNAM": "programa se realiza dentro de las instalaciones de la unam" in aviso,
        },
        "url": url,
    }


# --- Validación y resumen -----------------------------------------------------


def faltantes(programa, campos):
    """Campos sin dato. El cero sí es un dato."""
    return [campo for campo in campos if programa[campo] in (None, "", [])]


def validar(programas, fallidos, archivo_anterior):
    """Devuelve los motivos para no reemplazar el resultado anterior."""
    errores = []
    total = len(programas)

    if total < MINIMO_PROGRAMAS:
        errores.append(f"Se leyeron {total} programas; se esperaban al menos {MINIMO_PROGRAMAS}.")

    if archivo_anterior.exists():
        try:
            anterior = len(json.loads(archivo_anterior.read_text(encoding="utf-8")))
        except ValueError:
            errores.append("El programas.json anterior está dañado; muévelo a otra carpeta.")
        else:
            if total * 100 <= anterior * 80:
                errores.append(f"Hay {total} programas, al menos 20 % menos que antes ({anterior}).")

    # Los que no se pudieron leer cuentan como incompletos.
    incompletos = len(fallidos) + sum(bool(faltantes(p, CAMPOS_OBLIGATORIOS)) for p in programas)
    if incompletos * 100 > (total + len(fallidos)) * 5:
        errores.append(
            f"{incompletos} programas (más del 5 %) no se pudieron leer o no tienen "
            "nombre, objetivo, modalidad o turno."
        )

    repetidos = [i for i, veces in Counter(p["id"] for p in programas).items() if veces > 1]
    if repetidos:
        errores.append(f"Ids repetidos: {', '.join(repetidos)}.")
    return errores


def imprimir_resumen(programas, fallidos):
    tipos = Counter(p["tipo"] for p in programas)
    modalidades = Counter(m for p in programas for m in p["modalidad"] or ["Sin modalidad"])

    print("\nRESUMEN")
    print(f"Total: {len(programas)}")
    print(f"Servicio social (ss): {tipos['ss']}")
    print(f"Prácticas profesionales (pp): {tipos['pp']}")
    print("Modalidades:")
    for modalidad, cantidad in modalidades.most_common():
        print(f"  {modalidad}: {cantidad}")

    incompletos = [(p["id"], faltantes(p, CAMPOS_REVISADOS)) for p in programas]
    incompletos = [(i, campos) for i, campos in incompletos if campos]
    print(f"Con datos faltantes: {len(incompletos)}")
    for id_programa, campos in incompletos:
        print(f"  {id_programa}: {', '.join(campos)}")
    if fallidos:
        print(f"No se pudieron leer: {', '.join(fallidos)}")


# --- Guardado -----------------------------------------------------------------


def guardar_json(archivo, datos):
    """Escribe primero un temporal para no dejar archivos a medias."""
    archivo.parent.mkdir(exist_ok=True)
    temporal = archivo.with_suffix(".tmp")
    temporal.write_text(json.dumps(datos, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.replace(temporal, archivo)


def guardar_resultado(carpeta, programas, fecha, url_fuente):
    tipos = Counter(p["tipo"] for p in programas)
    anios = Counter(p["anio"] for p in programas if p["anio"])
    guardar_json(carpeta / "programas.json", programas)
    guardar_json(
        carpeta / "meta.json",
        {
            "fechaConsulta": fecha,
            "total": len(programas),
            "totalPorTipo": {"ss": tipos["ss"], "pp": tipos["pp"]},
            "anio": anios.most_common(1)[0][0] if anios else None,
            "fuente": {"nombre": "SIASSyPP, DGOAE, UNAM", "url": url_fuente},
        },
    )
