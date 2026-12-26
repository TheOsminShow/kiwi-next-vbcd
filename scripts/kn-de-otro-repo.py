#!/usr/bin/env python3
"""Baja archivos que Chromium trae de otro repositorio (BoringSSL, V8, Skia...).

Lo usa 06-probar-version.sh. Lee de la entrada las rutas que faltan, una por linea, busca en
el archivo DEPS de Chromium de que repositorio y de que version exacta vienen, y las guarda.

    kn-de-otro-repo.py DEPS carpeta-src < rutas.txt
"""
import ast
import base64
import concurrent.futures
import os
import sys
import time
import urllib.request


def leer_deps(texto):
    """Devuelve {ruta dentro de src: (direccion del repositorio, version)} sin ejecutar nada."""
    partes = {n.targets[0].id: n.value for n in ast.parse(texto).body
              if isinstance(n, ast.Assign) and isinstance(n.targets[0], ast.Name)}
    variables = {}

    def valor(n):
        if isinstance(n, ast.Constant):
            return n.value
        if isinstance(n, ast.BinOp) and isinstance(n.op, ast.Add):
            return valor(n.left) + valor(n.right)
        if isinstance(n, ast.Call) and getattr(n.func, "id", "") == "Var":
            return variables[valor(n.args[0])]
        if isinstance(n, ast.Dict):
            return next(valor(v) for k, v in zip(n.keys, n.values) if valor(k) == "url")
        raise ValueError("no se leer esta parte de DEPS")

    for k, v in zip(partes["vars"].keys, partes["vars"].values):
        try:
            variables[valor(k)] = valor(v)
        except (ValueError, KeyError, TypeError, StopIteration):
            pass
    repos = {}
    for k, v in zip(partes["deps"].keys, partes["deps"].values):
        try:
            direccion, _, version = valor(v).partition("@")
            if version and valor(k).startswith("src/"):
                repos[valor(k)[4:]] = (direccion.removesuffix(".git"), version)
        except (ValueError, KeyError, TypeError, StopIteration, AttributeError):
            pass
    return repos


def bajar(ruta, repos, destino):
    carpeta = max((r for r in repos if ruta.startswith(r + "/")), key=len, default=None)
    if carpeta is None:
        return False
    direccion, version = repos[carpeta]
    for intento in range(4):
        try:
            url = f"{direccion}/+/{version}/{ruta[len(carpeta) + 1:]}?format=TEXT"
            with urllib.request.urlopen(url, timeout=60) as r:
                datos = base64.b64decode(r.read())
            os.makedirs(os.path.dirname(f"{destino}/{ruta}"), exist_ok=True)
            with open(f"{destino}/{ruta}", "wb") as f:
                f.write(datos)
            return True
        except OSError as e:
            if getattr(e, "code", 0) == 404:
                return False
            time.sleep(2 ** intento)
    return False


def main():
    with open(sys.argv[1], encoding="utf-8") as f:
        repos = leer_deps(f.read())
    rutas = [r.strip() for r in sys.stdin if r.strip()]
    with concurrent.futures.ThreadPoolExecutor(6) as ex:
        bien = sum(ex.map(lambda r: bajar(r, repos, sys.argv[2]), rutas))
    if bien:
        print(f"   {bien} archivo(s) de otros repositorios que Chromium baja aparte")


if __name__ == "__main__":
    main()
