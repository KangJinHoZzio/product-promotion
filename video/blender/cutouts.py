"""Hello Clear 제품을 투명 배경 PNG로 뽑는다. 모형은 hello_clear.py의 것을 그대로 쓴다.
사용: blender -b --factory-startup -P blender/cutouts.py -- <left|right|case> <시작> <끝> <간격> <샘플수> <해상도%> <출력 폴더>
left, right는 120프레임, case는 150프레임(뚜껑이 열리고 이어버드가 떠오름).
"""
import os, sys
i = sys.argv.index("--") + 1
KIND = sys.argv[i]
sys.argv[i] = {"left": "2", "right": "2", "case": "4"}[KIND]
here = os.path.dirname(os.path.abspath(__file__))
__file__ = os.path.join(here, "hello_clear.py")
src = open(__file__, encoding="utf-8").read()
src = src.replace("BRIGHT = shot in (3, 4, 5, 7)", "BRIGHT = False").split("os.makedirs(out, exist_ok=True)")[0]
exec(compile(src, __file__, "exec"))

N = 150 if KIND == "case" else 120
scene.render.film_transparent = True
scene.cycles.film_transparent_glass = True
r.image_settings.color_mode = "RGBA"
r.resolution_x, r.resolution_y = (1600, 1300) if KIND == "case" else (1200, 1300)

def animate(f):
    t = f / (N - 1); sec = f / 30
    pulse.outputs[0].default_value = 1.4 - 5.6 * smooth(((sec % 2.4) - 0.15) / 1.7)
    glow.outputs[0].default_value = 2.0
    if KIND == "case":
        op = smooth((sec - 0.2) / 1.2); up = smooth((sec - 0.9) / 1.7)
        lid.rotation_euler = (math.radians(-104 * op), 0, 0)
        for o, x, s in ((L, -WELL, 1), (R, WELL, -1)):
            pose(o, (x * (1 + 0.45 * up), 0, 0.35 + 2.65 * up + 0.09 * up * math.sin(sec * 1.8 + (0 if s > 0 else 1.3))), (0, -s * 12 * up, -s * 24 * up), 0.62)
        look(mixv((-3.0, -21.0, 6.6), (-1.0, -21.5, 5.2), smooth(t)), (0, 0, 0.75), (0, -1, 0.8), 0.5)
    else:
        a, b = (L, R) if KIND == "left" else (R, L)
        s = 1 if KIND == "left" else -1
        pose(a, (0, 0, 0), (0, -s * 12, -s * (46 - 40 * smooth(t)))); pose(b, FAR, (0, 0, 0))
        look((0, -13.4, 0.1), (s * 0.32, 0.2, -1.0), (0, -0.3, -0.6), 0.3)

os.makedirs(out, exist_ok=True)
for f in range(f0, f1 + 1, step):
    animate(f); r.filepath = os.path.abspath(os.path.join(out, f"{f:03d}.png"))
    t0 = time.time(); bpy.ops.render.render(write_still=True)
    print(f"{KIND} {f}: {time.time() - t0:.1f}초", flush=True)
