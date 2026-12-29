"""Splits the kitchen photo for the moving About scene: the arm with the ladle, and the kitchen behind it."""
import sys
import cv2
import numpy as np

src, out = sys.argv[1], sys.argv[2]
im = cv2.resize(cv2.imread(src), (1000, 1000), interpolation=cv2.INTER_AREA)
poly = np.array([
    (361, 665), (363, 655), (367, 648), (374, 644), (382, 644), (388, 630), (395, 615), (401, 598), (404, 587),
    (400, 585), (399, 575), (398, 560), (397, 548), (401, 538), (407, 525), (415, 520), (425, 518), (445, 517),
    (462, 515), (478, 513), (487, 517), (500, 513), (512, 510), (525, 500), (540, 488), (550, 475), (560, 462),
    (575, 442), (600, 440), (600, 540), (580, 537), (565, 548), (545, 560), (530, 566), (520, 573), (505, 574),
    (490, 571), (478, 563), (465, 562), (458, 561), (447, 567), (437, 574), (428, 583), (421, 583), (419, 578),
    (417, 582), (416, 592), (411, 603), (405, 618), (396, 635), (390, 645), (394, 655), (398, 668), (399, 680),
    (390, 684), (380, 688), (372, 680), (364, 670)])
solid = np.zeros((1000, 1000), np.uint8)
cv2.fillPoly(solid, [poly], 255)
k = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
# Let GrabCut settle the last few pixels of the outline.
gc = np.full(solid.shape, cv2.GC_BGD, np.uint8)
gc[cv2.dilate(solid, k(7)) > 0] = cv2.GC_PR_BGD
gc[solid > 0] = cv2.GC_PR_FGD
gc[cv2.erode(solid, k(7)) > 0] = cv2.GC_FGD
cv2.grabCut(im, gc, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
cut = np.where((gc == cv2.GC_FGD) | (gc == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
cut = cv2.morphologyEx(cut, cv2.MORPH_OPEN, k(3))
alpha = cv2.GaussianBlur(cut, (0, 0), 0.9)

# The kitchen behind the arm. The pan behind the ladle is its own right side, mirrored.
hole = cv2.dilate(cut, k(9))
base = im.copy()
patch = im[634:694, 436:500][:, ::-1]
spot = im[634:694, 350:414]
soft = cv2.GaussianBlur(cv2.dilate(hole[634:694, 350:414], k(5)), (0, 0), 2)[..., None] / 255.0
base[634:694, 350:414] = (patch * soft + spot * (1 - soft)).astype(np.uint8)
top = hole.copy()
top[638:] = 0
base = cv2.inpaint(base, top, 7, cv2.INPAINT_TELEA)
# The shoulder never moves, so the real photo stays there.
stay = np.clip((np.arange(1000) - 568) / 16.0, 0, 1)[None, :, None]
base = (im * stay + base * (1 - stay)).astype(np.uint8)
cv2.imwrite(f'{out}/cook_room.webp', base, [cv2.IMWRITE_WEBP_QUALITY, 86])
# Colour bleeds outward past the edge so that soft pixels never pick up the old background.
fg = cv2.inpaint(im, cv2.dilate(cut, k(15)) - cv2.erode(cut, k(3)), 3, cv2.INPAINT_TELEA)
x0, y0, x1, y1 = 340, 430, 620, 710
cv2.imwrite(f'{out}/cook_arm.webp', np.dstack([fg, alpha])[y0:y1, x0:x1], [cv2.IMWRITE_WEBP_QUALITY, 92])
if len(sys.argv) > 3:
    a = alpha[..., None] / 255.0
    show = np.hstack([base[430:710, 320:620], (fg * a + np.array([200, 60, 200]) * (1 - a)).astype(np.uint8)[430:710, 320:620]])
    cv2.imwrite(sys.argv[3], cv2.resize(show, None, fx=2.4, fy=2.4))
