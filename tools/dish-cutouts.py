"""Cuts each dish out of its photo for the turning menu. Usage: dish-cutouts.py <source images folder> <out folder> [sheet.png]"""
import sys
import cv2
import numpy as np

src, out = sys.argv[1], sys.argv[2]
SIZE = 760
# name: photo, dish ellipse (cx, cy, rx, ry), rotation, spoon strip to keep (x1, y1, x2, y2, half width). Fractions of the photo.
JOBS = {
    'aloo_matar': ('public/photos/aloo-matar.webp', (.511, .486, .473, .468), 0, (.80, .28, .96, .92, .05)),
    'chole': ('public/photos/chole.webp', (.511, .488, .466, .462), 0, (.86, .45, .89, .99, .045)),
    'dal_chawal': ('public/photos/dal.webp', (.492, .487, .452, .449), 0, None),
    'kadhi': ('public/photos/kadhi.webp', (.499, .484, .457, .462), 0, None),
    'paneer': ('public/photos/paneer.webp', (.501, .487, .457, .462), 0, (.79, .25, .97, .90, .05)),
    'rajma': ('public/photos/rajma.webp', (.505, .485, .462, .458), 0, None),
    'arhar_dal': (f'{src}/gallery_dal_chawal.png', (.386, .618, .347, .285), 0, (.64, .60, .885, .73, .04)),
    'aloo_paratha': (f'{src}/aloo_paratha.png', (.497, .555, .44, .272), 0, (.25, .37, .51, .31, .105)),
}
ROOM = {'arhar_dal': 1.46, 'chole': 1.2}  # space kept around the dish, so a long spoon fits
tiles = []
for name, (file, (cx, cy, rx, ry), rot, spoon) in JOBS.items():
    im = cv2.imread(file)
    f = 1000 / im.shape[1]
    im = cv2.resize(im, (1000, round(im.shape[0] * f)), interpolation=cv2.INTER_CUBIC)
    if f > 1.5:  # small originals: calm the compression noise, then restore the edges
        im = cv2.bilateralFilter(im, 7, 14, 5)
        im = cv2.addWeighted(im, 1.7, cv2.GaussianBlur(im, (0, 0), 2.6), -.7, 0)
    h, w = im.shape[:2]
    P = lambda x, y: (round(x * w), round(y * h))
    sure = np.zeros((h, w), np.uint8)
    cv2.ellipse(sure, P(cx, cy), (round(rx * w * .955), round(ry * h * .955)), rot, 0, 360, 255, -1)
    may = np.zeros((h, w), np.uint8)
    cv2.ellipse(may, P(cx, cy), (round(rx * w * 1.03), round(ry * h * 1.03)), rot, 0, 360, 255, -1)
    if spoon:
        x1, y1, x2, y2, t = spoon
        cv2.line(may, P(x1, y1), P(x2, y2), 255, round(t * 2 * w))
        cv2.line(sure, P(x1, y1), P(x2, y2), 255, round(t * .3 * w))
    gc = np.full((h, w), cv2.GC_BGD, np.uint8)
    gc[may > 0] = cv2.GC_PR_FGD
    gc[sure > 0] = cv2.GC_FGD
    cv2.grabCut(im, gc, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK)
    m = np.where((gc == 1) | (gc == 3), 255, 0).astype(np.uint8)
    k = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
    m = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_CLOSE, k(15)), cv2.MORPH_OPEN, k(13))
    m = cv2.erode(m, k(5))
    m = np.where(cv2.GaussianBlur(m, (0, 0), 3) > 127, 255, 0).astype(np.uint8)
    a = cv2.GaussianBlur(m, (0, 0), 1.2)
    # Square canvas centred on the dish itself, so it turns about its own middle.
    r = max(rx * w, ry * h) * ROOM.get(name, 1.12)
    M = np.float32([[SIZE / 2 / r, 0, SIZE / 2 - cx * w * SIZE / 2 / r], [0, SIZE / 2 / r, SIZE / 2 - cy * h * SIZE / 2 / r]])
    o = cv2.warpAffine(np.dstack([im, a]), M, (SIZE, SIZE), flags=cv2.INTER_AREA)
    cv2.imwrite(f'{out}/dish_{name}.webp', o, [cv2.IMWRITE_WEBP_QUALITY, 86])
    A = o[..., 3:] / 255.
    tiles.append(cv2.resize((o[..., :3] * A + np.array([40, 60, 110]) * (1 - A)).astype(np.uint8), (420, 420), interpolation=cv2.INTER_AREA))
if len(sys.argv) > 3:
    cv2.imwrite(sys.argv[3], np.vstack([np.hstack(tiles[:4]), np.hstack(tiles[4:])]))
