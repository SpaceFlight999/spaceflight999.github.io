"""Render Violet's local wind and gesture cycles from the transparent blog sprite."""
from math import cos, exp, pi, sin
from pathlib import Path

from PIL import Image


images = Path(__file__).resolve().parents[1] / "assets" / "images"
source = Image.open(images / "violet-letter.webp").convert("RGBA")
# Transparent margins let the ribbons and skirt swing beyond the still silhouette.
sprite = Image.new("RGBA", (source.width + 28, source.height + 16))
sprite.paste(source, (14, 8))
width, height = sprite.size


def influence(x, y, cx, cy, rx, ry):
    return exp(-((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2)


def sample(px, py, phase, gesture):
    x, y = (px - 14) / source.width, (py - 8) / source.height
    t = 2 * pi * phase
    pulse = sin(pi * phase) ** 2
    wind = t if gesture == "idle" else 2 * t
    envelope = 1 if gesture == "idle" else pulse
    dx = dy = 0
    # Loose front locks, braided bun, ribbon tails, sleeves, and envelope.
    for cx, cy, rx, ry, swing, lift, lag in (
        (.205, .294, .075, .105, 7, 1.8, .3),
        (.452, .256, .095, .11, 5, 1.4, 1.0),
        (.707, .157, .095, .075, 2.5, 1, 1.5),
        (.784, .328, .092, .092, 9, 3, 1.9),
        (.323, .411, .095, .100, 2, 1.5, 1.1),
        (.696, .417, .092, .095, 2, 1.6, 2.2),
        (.515, .436, .140, .070, 1, 2, 1.2),
    ):
        weight = influence(x, y, cx, cy, rx, ry)
        dx += swing * sin(wind - lag) * weight * envelope
        dy += lift * cos(wind - lag) * weight * envelope
    # The waist is pinned; different pleats reach their extreme at different times.
    hem = influence(x, y, .50, .795, .75, .142)
    dx += 8.5 * hem * sin(wind - 4.2 * y + .9 * x) * envelope
    dy += 4.5 * hem * sin(wind - 6.5 * x) * envelope
    upper = influence(x, y, .50, .22, .85, .30)
    if gesture == "idle":
        dy += 1.3 * sin(t) * upper
    elif gesture == "look":
        dy -= 6.5 * pulse * upper
        dx += 4 * pulse * upper
    elif gesture == "tilt":
        head = influence(x, y, .48, .16, .72, .22)
        dx += 25 * (.32 - y) * pulse * head
        dy += 14 * (x - .48) * pulse * head
    elif gesture == "bow":
        dy += 15 * pulse * upper
        dx -= 7 * pulse * upper
        dy += 4 * pulse * influence(x, y, .51, .46, .32, .12)
    return px - dx, py - dy


def render(gesture, frames, duration):
    xs = [*range(0, width, 10), width]
    ys = [*range(0, height, 10), height]
    cycle = []
    for i in range(frames):
        points = {(x, y): sample(x, y, i / frames, gesture) for x in xs for y in ys}
        mesh = []
        for x, right in zip(xs, xs[1:]):
            for y, bottom in zip(ys, ys[1:]):
                corners = [(x, y), (x, bottom), (right, bottom), (right, y)]
                mesh.append(((x, y, right, bottom), tuple(v for c in corners for v in points[c])))
        cycle.append(sprite.transform(sprite.size, Image.Transform.MESH, mesh, Image.Resampling.BICUBIC))
    cycle[0].save(images / f"violet-{gesture}.webp", save_all=True, append_images=cycle[1:],
                  duration=duration, loop=0 if gesture == "idle" else 1, quality=81, method=5)


if __name__ == "__main__":
    render("idle", 42, 105)
    for name in ("look", "tilt", "bow"):
        render(name, 20, 65)
