"""Prepara las imágenes de public/ para el juego (herramienta de desarrollo, el juego no la necesita).

Las imágenes originales no tienen transparencia (el fondo blanco o de cuadros está pintado),
así que este script:
  - quita el fondo claro de los iconos de mundo y de la hoja del HUD,
  - corta la hoja del HUD (3 x 2) en 6 iconos sueltos,
  - reduce el tamaño de todo para que el juego cargue rápido.
Los originales no se tocan; el resultado va a public/procesado/.

Uso (desde la carpeta del proyecto):  python tools/procesar_imagenes.py
Requiere Pillow (pip install pillow).
"""
import os
from collections import deque
from PIL import Image, ImageFilter

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
SALIDA = os.path.join(RAIZ, 'procesado')


def es_fondo(px):
    """Píxel claro y casi sin color: el blanco, el crema o los cuadros grises del fondo pintado."""
    r, g, b = px[:3]
    return min(r, g, b) > 195 and max(r, g, b) - min(r, g, b) < 40


def quitar_fondo(im, huecos=False):
    """Vuelve transparente el fondo claro conectado con los bordes (relleno por inundación)."""
    im = im.convert('RGBA')
    w, h = im.size
    px = im.load()
    visto = bytearray(w * h)
    cola = deque()
    for x in range(w):
        cola.append((x, 0)); cola.append((x, h - 1))
    for y in range(h):
        cola.append((0, y)); cola.append((w - 1, y))
    while cola:
        x, y = cola.popleft()
        i = y * w + x
        if visto[i] or not es_fondo(px[x, y]):
            continue
        visto[i] = 1
        if x > 0: cola.append((x - 1, y))
        if x < w - 1: cola.append((x + 1, y))
        if y > 0: cola.append((x, y - 1))
        if y < h - 1: cola.append((x, y + 1))
    # Huecos cerrados (como el interior de las asas del trofeo): zonas grandes del color EXACTO del
    # fondo que no tocan el borde. Se exige el color exacto para no borrar blancos del propio dibujo.
    if huecos:
        fondo = px[0, 0][:3]
        exacto = lambda c: all(abs(c[k] - fondo[k]) <= 6 for k in range(3))
        for y0 in range(h):
            for x0 in range(w):
                i0 = y0 * w + x0
                if visto[i0] or not exacto(px[x0, y0]):
                    continue
                zona, pila = [], [(x0, y0)]
                visto[i0] = 2
                while pila:
                    x, y = pila.pop()
                    zona.append(y * w + x)
                    for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                        if 0 <= nx < w and 0 <= ny < h:
                            j = ny * w + nx
                            if not visto[j] and exacto(px[nx, ny]):
                                visto[j] = 2
                                pila.append((nx, ny))
                ok = 1 if len(zona) >= 60 else 3   # 3 = visto pero se queda (zona pequeña)
                for j in zona:
                    visto[j] = ok
        for i in range(w * h):
            if visto[i] != 1:
                visto[i] = 0
    # Máscara: fondo = 0. Se encoge 1 px y se suaviza para no dejar un halo blanco.
    mascara = Image.new('L', (w, h), 255)
    m = mascara.load()
    for y in range(h):
        fila = y * w
        for x in range(w):
            if visto[fila + x]:
                m[x, y] = 0
    mascara = mascara.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    im.putalpha(mascara)
    return im


def recortar(im, margen=4):
    caja = im.getchannel('A').getbbox()
    if not caja:
        return im
    x0, y0, x1, y1 = caja
    return im.crop((max(0, x0 - margen), max(0, y0 - margen), min(im.width, x1 + margen), min(im.height, y1 + margen)))


def encajar(im, lado):
    """Reduce la imagen para que quepa en un cuadrado de `lado` px, sin deformarla."""
    im = im.copy()
    im.thumbnail((lado, lado), Image.LANCZOS)
    return im


def guardar(im, *ruta):
    destino = os.path.join(SALIDA, *ruta)
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    if destino.endswith('.jpg'):
        im.convert('RGB').save(destino, quality=85, optimize=True)
    else:
        im.save(destino, optimize=True)
    print('  ->', os.path.relpath(destino, RAIZ), im.size)


def abrir(*ruta):
    return Image.open(os.path.join(RAIZ, *ruta))


if __name__ == '__main__':
    print('Iconos de mundo')
    for origen, nombre in [('IconoNeon.png', 'neon.png'), ('IconoToxic.png', 'toxic.png'),
                           ('IconoLava.png', 'lava.png'), ('IconoEndless.jpg', 'endless.png')]:
        im = encajar(abrir('iconos', origen), 512)
        guardar(encajar(recortar(quitar_fondo(im)), 256), 'iconos', nombre)

    print('Iconos del HUD (hoja de 3 x 2)')
    hoja = abrir('HUD', 'HUDyPantallas.jpg')
    nombres = [['coin', 'star', 'medal'], ['map', 'trophy', 'broken_heart']]
    cw, ch = hoja.width // 3, hoja.height // 2
    for fila in range(2):
        for col in range(3):
            celda = hoja.crop((col * cw, fila * ch, (col + 1) * cw, (fila + 1) * ch))
            guardar(encajar(recortar(quitar_fondo(celda, huecos=True)), 128), 'hud', nombres[fila][col] + '.png')

    print('Arte de las cartas (se muestran como recuadro, con su fondo)')
    for origen, nombre in [('Agility.jpg', 'agility.jpg'), ('Perforacion.jpg', 'perforacion.jpg')]:
        guardar(encajar(abrir('MejorasDeNivel', origen), 256), 'cartas', nombre)

    print('Suelos (mosaicos)')
    for origen, nombre in [('neonCity.png', 'neon.jpg'), ('ToxicSewers.png', 'toxic.jpg'),
                           ('CrimsonCore.png', 'crimson.jpg'), ('Endless.png', 'endless.jpg')]:
        guardar(encajar(abrir('suelos', origen), 640), 'suelos', nombre)
