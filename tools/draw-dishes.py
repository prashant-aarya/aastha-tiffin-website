"""Draws the dishes that have no photo yet, as lit height maps. Usage: draw-dishes.py <out folder> [sheet.png] [name ...]"""
import sys
import cv2
import numpy as np

S = 960
yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
CX = CY = S / 2


def noise(rng, scale, octaves=3):
    out, amp = np.zeros((S, S), np.float32), 1.0
    for _ in range(octaves):
        n = max(3, int(S / scale))
        out += amp * cv2.resize(rng.random((n, n)).astype(np.float32) - .5, (S, S), interpolation=cv2.INTER_CUBIC)
        scale, amp = max(scale / 2, 1.5), amp * .5
    return out


class Dish:
    def __init__(self, seed, base, rough=2.0, gloss=.5, bowl=True, radius=372):
        self.r = np.random.default_rng(seed)
        self.R = radius
        self.H = noise(self.r, 90) * 10 + noise(self.r, 14) * rough * 2
        n = noise(self.r, 40)[..., None]
        self.C = np.clip(np.array(base, np.float32) * (1 + n * .45), 0, 255) * np.ones((S, S, 1), np.float32)
        self.G = np.full((S, S), gloss, np.float32)
        self.A = np.zeros((S, S), np.float32)
        self.bowl = bowl
        if bowl:
            self.A[(xx - CX) ** 2 + (yy - CY) ** 2 < 462 ** 2] = 1

    def spot(self, spread=1.0):
        a, d = self.r.random() * 6.283, np.sqrt(self.r.random()) * self.R * spread
        return CX + np.cos(a) * d, CY + np.sin(a) * d

    def blob(self, x, y, rx, ry, rot, h, colour, z=0, power=2.0, gloss=.5, rough=0.0, vary=.1, wave=0, solid=False):
        m = int(max(rx, ry) * 1.25) + 2
        x0, x1, y0, y1 = max(0, int(x - m)), min(S, int(x + m)), max(0, int(y - m)), min(S, int(y + m))
        if x0 >= x1 or y0 >= y1:
            return
        X, Y = xx[y0:y1, x0:x1] - x, yy[y0:y1, x0:x1] - y
        c, s = np.cos(rot), np.sin(rot)
        u, v = (X * c + Y * s) / rx, (-X * s + Y * c) / ry
        if wave:
            k = 1 + .09 * np.cos(np.arctan2(v, u) * wave)
            u, v = u / k, v / k
        d = np.abs(u) ** power + np.abs(v) ** power
        ground = cv2.GaussianBlur(self.H, (0, 0), 1)[int(np.clip(y, 0, S - 1)), int(np.clip(x, 0, S - 1))] * .35
        top = ground + z + h * np.sqrt(np.clip(1 - d, 0, 1))
        if rough:
            top = top + noise_tile[y0:y1, x0:x1] * rough
        w = (d < 1) & ((top > self.H[y0:y1, x0:x1]) | solid)
        self.H[y0:y1, x0:x1][w] = top[w]
        tint = np.array(colour, np.float32) * (1 + (self.r.random() - .5) * 2 * vary)
        self.C[y0:y1, x0:x1][w] = tint * (1 + mottle[y0:y1, x0:x1][w][:, None] * .3)
        self.G[y0:y1, x0:x1][w] = gloss

    def many(self, n, size, colour, h, spread=1.0, ratio=.75, **k):
        for _ in range(n):
            x, y = self.spot(spread)
            s = size * (.82 + .36 * self.r.random())
            col = colour[self.r.integers(len(colour))] if isinstance(colour, list) else colour
            self.blob(x, y, s, s * ratio, self.r.random() * 3.14, h, col, **k)

    def coriander(self, n, spread=.62, size=30):
        for _ in range(n):
            x, y = self.spot(spread)
            a0, s = self.r.random() * 6.283, size * (.7 + .6 * self.r.random())
            z = 26
            for a, l in [(0, 1), (.95, .85), (-.95, .85), (1.9, .55), (-1.9, .55)]:
                a += a0
                px, py = x + np.cos(a) * s * .62 * l, y + np.sin(a) * s * .62 * l
                self.blob(px, py, s * .6 * l, s * .42 * l, a, 9, (62, 128, 38), z=z, gloss=.16, vary=.2, wave=5, solid=True)
                self.blob(px, py, s * .6 * l, 1.6, a, 2, (120, 175, 80), z=z + 8, gloss=.1, solid=True)

    def chilli(self, n, spread=.6):
        for _ in range(n):
            x, y = self.spot(spread)
            a, bend = self.r.random() * 6.283, (self.r.random() - .5) * .9
            for i in range(26):
                t = i / 25
                self.blob(x, y, 17 * np.sin(.35 + t * 2.6) + 3, 15 * np.sin(.35 + t * 2.6) + 3, a, 20, (150, 18, 14), z=20, gloss=1, vary=.03, solid=True)
                a += bend / 25
                x, y = x + np.cos(a) * 5, y + np.sin(a) * 5

    def render(self):
        rr = np.sqrt((xx - CX) ** 2 + (yy - CY) ** 2)
        H, C, G = self.H.copy(), self.C.copy(), self.G.copy()
        if self.bowl:  # glazed bowl: cream wall, fired clay rim
            wall = rr > 386 + noise(self.r, 60, 2) * 9
            up = np.clip((rr - 386) / 50, 0, 1)
            H[wall] = (up * 74 - 14)[wall]
            C[wall] = (232, 222, 200)
            G[wall] = .55
            lip = np.clip(1 - ((rr - 446) / 17) ** 2, 0, 1)
            H = np.where(rr > 429, 58 + 17 * np.sqrt(lip), H)
            C[rr > 429] = (176, 122, 84)
            C[rr > 454] = (150, 98, 64)
        H = cv2.GaussianBlur(H, (0, 0), 1.1)
        gx, gy = cv2.Sobel(H, cv2.CV_32F, 1, 0, scale=.125), cv2.Sobel(H, cv2.CV_32F, 0, 1, scale=.125)
        n = np.dstack([-gx, -gy, np.ones_like(H)])
        n /= np.linalg.norm(n, axis=2, keepdims=True)
        L = np.array([-.5, -.62, .72], np.float32)
        L /= np.linalg.norm(L)
        half = L + np.array([0, 0, 1])
        half /= np.linalg.norm(half)
        sun = np.clip(n @ L, 0, 1)
        shade = np.zeros((S, S), np.float32)  # shadows walk toward the light
        for i in range(1, 15):
            d = i * 5
            M = np.float32([[1, 0, d * .63], [0, 1, d * .78]])
            shade = np.maximum(shade, cv2.warpAffine(H, M, (S, S), borderMode=cv2.BORDER_REPLICATE) - H - d * .95)
        shade = cv2.GaussianBlur(np.clip(shade / 12, 0, 1), (0, 0), 3)
        ao = np.exp(-np.clip(cv2.GaussianBlur(H, (0, 0), 9) - H, 0, None) / 13) * np.exp(-np.clip(cv2.GaussianBlur(H, (0, 0), 28) - H, 0, None) / 45)
        light = (.34 + .92 * sun * (1 - .68 * shade)) * ao
        img = (C / 255) ** 2.1 * light[..., None] * np.array([1.12, 1.03, .9]) * 1.18
        spec = np.clip(n @ half, 0, 1)
        img += ((spec ** 90 * .75 + spec ** 18 * .1) * G * (1 - .8 * shade) * ao)[..., None] * np.array([1, .97, .9])
        img = np.clip(img, 0, None)
        img = img / (1 + img * .22)
        out = np.clip(img, 0, 1) ** (1 / 2.1) * 255
        a = cv2.GaussianBlur(self.A, (0, 0), 1.2) * 255
        return cv2.resize(np.dstack([out[..., ::-1], a]).astype(np.uint8), (480, 480), interpolation=cv2.INTER_AREA)


_n = np.random.default_rng(5)
noise_tile, mottle = noise(_n, 16, 3), noise(_n, 26, 3)


def masoor():
    d = Dish(1, (128, 62, 24), gloss=.75)
    d.many(1500, 13, [(134, 74, 34), (112, 56, 26), (152, 88, 42)], 9, ratio=.86, gloss=.5)
    d.many(26, 26, (190, 92, 26), 2, z=9, gloss=1)
    d.many(60, 9, (88, 48, 20), 6, z=14, spread=.6, ratio=.3)
    d.chilli(2); d.coriander(9)
    return d


def urad_kali():
    d = Dish(2, (70, 42, 28), gloss=.8)
    d.many(1300, 15, [(46, 32, 28), (62, 42, 33), (34, 25, 24), (96, 66, 46)], 11, ratio=.72, gloss=.8)
    d.many(22, 24, (128, 66, 28), 2, z=10, gloss=1)
    for _ in range(11):
        x, y = d.spot(.35)
        d.blob(x, y, 42, 5, d.r.random() * 3.14, 8, (226, 190, 110), z=22, gloss=.3)
    d.coriander(8)
    return d


def urad():
    d = Dish(3, (212, 168, 72), gloss=.6)
    d.many(1700, 12, [(236, 208, 136), (226, 190, 108), (242, 222, 164)], 7, ratio=.68, gloss=.4)
    d.many(24, 28, (214, 138, 30), 2, z=8, spread=.7, gloss=1)
    d.many(150, 10, (92, 52, 20), 6, z=13, spread=.55, ratio=.3)
    d.chilli(3, .5); d.coriander(7)
    return d


def aloo_tamatar(seed=4):
    d = Dish(seed, (176, 48, 14), rough=5, gloss=.9)
    d.many(260, 12, [(196, 66, 20), (158, 38, 12), (206, 90, 28)], 5, gloss=.8)
    d.many(24, 42, [(208, 58, 26), (190, 40, 18)], 16, ratio=.6, z=4, power=2.6, gloss=.9)
    d.many(26, 60, [(232, 172, 62), (222, 154, 48), (238, 186, 84)], 38, ratio=.8, z=8, power=3.4, gloss=.45, spread=.92)
    d.many(90, 8, (96, 40, 12), 4, z=16, ratio=.5); d.coriander(13, .8)
    return d


def soyabean():
    d = Dish(5, (134, 60, 20), rough=5, gloss=.85)
    d.many(260, 12, [(158, 76, 26), (116, 48, 16)], 5, gloss=.8)
    d.many(62, 46, [(176, 110, 54), (156, 92, 42), (188, 126, 68)], 34, ratio=.82, z=6, power=2.5, gloss=.25, rough=26)
    d.many(12, 30, (196, 52, 24), 12, z=20, ratio=.55, power=2.6); d.coriander(12, .8)
    return d


def karela():
    d = Dish(6, (104, 62, 26), rough=9, gloss=.35)
    d.many(420, 12, [(126, 76, 32), (90, 52, 22), (150, 98, 40)], 8, gloss=.3)
    for _ in range(54):
        x, y = d.spot(.94)
        a, s = d.r.random() * 3.14, 50 * (.8 + .35 * d.r.random())
        g = [(74, 98, 34), (92, 112, 42), (62, 82, 30)][d.r.integers(3)]
        ratio = .72 + .25 * d.r.random()
        d.blob(x, y, s, s * ratio, a, 20, g, z=12, wave=9, gloss=.45, rough=8)
        d.blob(x, y, s * .72, s * ratio * .7, a, 7, (186, 172, 98), z=26, gloss=.3, rough=8, solid=True)
        for k in range(3):
            q = a + k * 2.1
            d.blob(x + np.cos(q) * s * .3, y + np.sin(q) * s * .24, s * .2, s * .13, q, 8, (168, 116, 60), z=31, gloss=.4, solid=True)
    d.many(40, 46, (196, 128, 84), 8, z=24, ratio=.12, gloss=.5); d.many(14, 24, (190, 46, 22), 10, z=26, ratio=.6)
    return d


def chane():
    d = Dish(7, (122, 58, 20), rough=6, gloss=.7)
    d.many(200, 12, [(150, 78, 28), (104, 46, 16)], 6)
    d.many(330, 27, [(184, 124, 58), (164, 102, 44), (200, 142, 74), (142, 84, 36)], 25, ratio=.88, z=2, gloss=.6)
    d.many(16, 30, (196, 48, 22), 12, z=26, ratio=.55, power=2.6)
    for _ in range(8):
        x, y = d.spot(.6)
        d.blob(x, y, 44, 5, d.r.random() * 3.14, 8, (232, 200, 120), z=34, gloss=.3)
    d.coriander(12, .75)
    return d


def khichdi():
    d = Dish(8, (222, 172, 62), rough=5, gloss=.5)
    d.many(1500, 19, [(246, 222, 142), (240, 206, 112), (250, 234, 176)], 10, ratio=.36, gloss=.35)
    d.many(420, 12, [(226, 164, 44), (212, 146, 36)], 9, ratio=.85, z=2)
    d.many(26, 17, (104, 150, 44), 15, z=6, ratio=1, gloss=.7)
    d.many(110, 10, (92, 54, 22), 6, z=15, spread=.7, ratio=.3)
    d.blob(CX - 10, CY - 20, 92, 74, .3, 26, (252, 226, 130), z=12, gloss=1, power=2.4)
    d.chilli(1, .7); d.coriander(8, .8)
    return d


def dahi():
    d = Dish(9, (244, 240, 230), rough=.6, gloss=.55)
    d.C[:] = (246, 242, 232)
    r, a = np.hypot(xx - CX, yy - CY), np.arctan2(yy - CY, xx - CX)
    d.H = 9 * np.sin(r / 21 - a) * np.exp(-r / 300) + noise(d.r, 120, 2) * 10
    d.many(110, 6, (122, 74, 34), 3, z=5, spread=.45, ratio=.7, gloss=.1); d.many(60, 6, (176, 40, 20), 3, z=5, spread=.4, gloss=.1)
    d.coriander(3, .25, 38)
    return d


def bread(d, x, y, R, colour, burn, z, flaky=False):
    r, a = np.hypot(xx - x, yy - y), np.arctan2(yy - y, xx - x)
    edge = R * (1 + .012 * np.sin(a * 5 + z) + .008 * np.sin(a * 11))
    m = r < edge
    puff = noise(d.r, 120, 2) * 15 + noise(d.r, 22, 3) * 5
    top = z + 13 * np.clip((edge - r) / 13, 0, 1) ** .5 + puff
    if flaky:
        top += 3.2 * np.sin(r / 9 + a * 1 + noise(d.r, 90, 2) * 4)
    d.H[m] = top[m]
    toast = np.clip((noise(d.r, 58, 3) + .02) * 3.6, 0, 1) ** 1.3 * (.35 + .65 * np.clip(puff / 7 + .5, 0, 1))
    speck = np.clip((noise(d.r, 13, 2) - .22) * 5, 0, 1) * .5
    t = np.clip(toast + speck, 0, 1)[..., None] * (.85 if flaky else .62)
    d.C[m] = (np.array(colour, np.float32) * (1 - t) + np.array(burn, np.float32) * t)[m]
    d.G[m] = .55 if flaky else .08
    d.A[m] = 1


def roti():
    d = Dish(10, (0, 0, 0), bowl=False)
    d.H[:] = 0
    bread(d, CX + 34, CY + 30, 398, (222, 184, 128), (120, 70, 30), 8)
    bread(d, CX - 4, CY - 2, 402, (228, 192, 138), (128, 76, 34), 30)
    bread(d, CX - 40, CY - 34, 400, (234, 200, 148), (122, 70, 30), 52)
    return d


def plain_paratha():
    d = Dish(11, (0, 0, 0), bowl=False)
    d.H[:] = 0
    bread(d, CX - 14, CY + 40, 404, (226, 174, 92), (126, 62, 18), 8, True)
    bread(d, CX - 40, CY + 6, 402, (232, 184, 104), (120, 58, 16), 34, True)
    out = d.render()
    side = cv2.resize(aloo_tamatar(14).render(), (212, 212), interpolation=cv2.INTER_AREA)
    a = cv2.GaussianBlur(np.pad(side[..., 3], ((0, 268), (268, 0))), (0, 0), 7).astype(np.float32) / 255
    out[..., :3] = (out[..., :3] * (1 - .6 * np.roll(a, (9, 6), (0, 1)))[..., None]).astype(np.uint8)
    s = side[..., 3:] / 255.
    p = out[:212, 268:].astype(np.float32)
    p[..., :3] = p[..., :3] * (1 - s) + side[..., :3] * s
    p[..., 3:] = np.maximum(p[..., 3:], side[..., 3:])
    out[:212, 268:] = p.astype(np.uint8)
    return out


ALL = dict(masoor=masoor, urad_kali=urad_kali, urad=urad, aloo_tamatar=aloo_tamatar, soyabean=soyabean, karela=karela, chane=chane, khichdi=khichdi, dahi=dahi, roti=roti, plain_paratha=plain_paratha)
tiles = []
for name in sys.argv[3:] or ALL:
    o = ALL[name]()
    o = o if isinstance(o, np.ndarray) else o.render()
    cv2.imwrite(f'{sys.argv[1]}/dish_{name}.webp', o, [cv2.IMWRITE_WEBP_QUALITY, 84])
    A = o[..., 3:] / 255.
    tiles.append((o[..., :3] * A + np.array([40, 60, 30]) * (1 - A)).astype(np.uint8)[::1])
if len(sys.argv) > 2:
    while len(tiles) % 4:
        tiles.append(np.zeros_like(tiles[0]))
    cv2.imwrite(sys.argv[2], cv2.resize(np.vstack([np.hstack(tiles[i:i + 4]) for i in range(0, len(tiles), 4)]), None, fx=.85, fy=.85, interpolation=cv2.INTER_AREA))
